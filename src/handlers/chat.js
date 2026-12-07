// @ts-nocheck
import { GATEWAY_CONFIG } from '../config/providers.js';
import {
  corsHeaders, jsonResponse, forbiddenResponse, arrayBufferToBase64,
} from '../utils/helpers.js';
import {
  getRuntimeCatalog, getApiKeyForProvider, ensureProject,
  loadLastMessages, saveMessageAndPrune, runPlugins, parseRetryAfter,
  extractReadableError, fetchWithTimeout, runWithTimeout,
  executeWithFallback,
} from '../services/db.js';
import {
  checkUserDailyQuota, incrementUserUsage,
} from '../services/auth.js';

export function detectTaskType(body, messages, hasAttachedImage, hasGithubContext, routingMap) {
  if (body.task_type && routingMap[body.task_type]) return body.task_type;
  if (hasAttachedImage) return 'vision';
  for (const m of messages) if (Array.isArray(m.content) && m.content.some((p) => p?.type === 'image_url' || p?.type === 'input_image')) return 'vision';
  if (hasGithubContext) return 'code';
  const lastUser = [...messages].reverse().find((m) => m.role === 'user');
  const text = extractPlainText(lastUser?.content || '');
  const codePattern = /```|(?:\b(?:function|const|let|var|class|import|export|async|await|SELECT|INSERT|UPDATE|CREATE TABLE|def |print\(|console\.log|flutter|dart|python|javascript|typescript|sql|docker|wrangler|cloudflare worker|regex|bug|debug|compile|syntax|html|css|react|api|json|git)\b)|(?:برمج|كود|سكربت|دالة|خوارزمية|بايثون|جافاسكربت|مصفوفة|خطأ برمجي|تطبيق|واجهة)/i;
  return codePattern.test(text) ? 'code' : 'chat';
}

export function extractPlainText(content) {
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) return content.filter((p) => p?.type === 'text' && typeof p.text === 'string').map((p) => p.text).join('\n');
  return '';
}

export function normalizeMessagesForProvider(provider, messages) {
  if (!provider.mergeSystemIntoUser) return messages;
  const sysParts = [], others = [];
  for (const m of messages) {
    if (m.role === 'system') { const t = extractPlainText(m.content).trim(); if (t) sysParts.push(t); }
    else others.push({ ...m });
  }
  if (!sysParts.length || !others.length) return others.length ? others : messages;
  const sysPrefix = `[System Instructions]\n${sysParts.join('\n')}\n[End Instructions]\n\n`;
  const idx = others.findIndex((m) => m.role === 'user');
  if (idx !== -1) {
    if (typeof others[idx].content === 'string') others[idx].content = sysPrefix + others[idx].content;
    else if (Array.isArray(others[idx].content)) others[idx].content = [{ type: 'text', text: sysPrefix }, ...others[idx].content];
  } else others.unshift({ role: 'user', content: sysPrefix });
  return others;
}

export async function resolveSkill(env, explicitSlug, userText, allowSkills) {
  if (!allowSkills) return { skill: null, cleanedText: userText };
  let slug = explicitSlug ? String(explicitSlug).trim().toLowerCase() : '';
  if (!slug && typeof userText === 'string') {
    const slashMatch = userText.match(/^\/([a-z0-9_-]{2,32})(?:\s+([\s\S]*))?$/i);
    if (slashMatch) {
      const found = await env.DB.prepare('SELECT * FROM skills WHERE slug = ?').bind(slashMatch[1].toLowerCase()).first();
      if (found) return { skill: found, cleanedText: (slashMatch[2] || '').trim() || userText };
    }
  }
  if (slug) {
    const found = await env.DB.prepare('SELECT * FROM skills WHERE slug = ? OR id = ?').bind(slug, slug).first();
    if (found) return { skill: found, cleanedText: userText };
  }
  return { skill: null, cleanedText: userText };
}

export async function handleChatCompletions(request, env, auth) {
  if (!auth.permissions.chat && !auth.permissions.vision) return forbiddenResponse('لا تملك صلاحية استخدام المحادثة.');
  const quotaErr = await checkUserDailyQuota(env, auth);
  if (quotaErr) return quotaErr;

  const body = await request.json();
  const incomingMessages = Array.isArray(body.messages) ? body.messages : [];
  if (!incomingMessages.length) return jsonResponse({ error: { message: 'messages array is required' } }, 400);

  const { providers, routing } = await getRuntimeCatalog(env);
  const saveHistory = body.save_history !== false;
  const rawProjectId = body.project_id || body.session_id || request.headers.get('X-Project-Id') || null;
  const lastIncomingUser = [...incomingMessages].reverse().find((m) => m.role === 'user');
  const rawLastUserText = extractPlainText(lastIncomingUser?.content || '');

  const { skill: activeSkill, cleanedText: lastUserText } = await resolveSkill(env, body.skill, rawLastUserText, Boolean(auth.permissions.skills));
  const projectId = saveHistory ? await ensureProject(env, rawProjectId, body.project_name || lastUserText.slice(0, 50) || 'محادثة جديدة', auth.id) : null;

  const { extraSystemInstructions, extraUserContext, usedPlugins } = await runPlugins({ plugins: body.plugins, userText: lastUserText });

  const mediaIds = Array.isArray(body.media_ids) ? [...body.media_ids] : body.media_id ? [body.media_id] : [];
  const attachedImageParts = [];
  const attachedDocTexts = [...extraUserContext];
  const primaryMediaId = mediaIds[0] || null;
  let hasGithubContext = false;

  // حقن سياق مستودع GitHub المرتبط بالمشروع تلقائياً للمدير إذا كان مفعّلاً
  if (auth.isAdmin && projectId && body.include_github !== false) {
    const ghLink = await env.DB.prepare('SELECT owner, repo, branch, media_id FROM project_github WHERE project_id = ?').bind(projectId).first();
    if (ghLink?.media_id) {
      const ghMeta = await env.DB.prepare('SELECT r2_key FROM media_files WHERE id = ?').bind(ghLink.media_id).first();
      if (ghMeta?.r2_key) {
        const ghObj = await env.MEDIA.get(ghMeta.r2_key);
        if (ghObj) {
          const ghText = (await ghObj.text()).slice(0, GATEWAY_CONFIG.githubMaxTotalChars);
          attachedDocTexts.unshift(ghText);
          hasGithubContext = true;
          usedPlugins.push(`github:${ghLink.owner}/${ghLink.repo}`);
        }
      }
    }
  }

  for (const medId of mediaIds) {
    const meta = await env.DB.prepare('SELECT * FROM media_files WHERE id = ?').bind(medId).first();
    if (!meta) continue;
    const obj = await env.MEDIA.get(meta.r2_key);
    if (!obj) continue;
    if (meta.mime_type.startsWith('image/')) {
      if (!auth.permissions.vision) return forbiddenResponse('لا تملك صلاحية تحليل الصور.');
      attachedImageParts.push({ type: 'image_url', image_url: { url: `data:${meta.mime_type};base64,${arrayBufferToBase64(await obj.arrayBuffer())}` } });
    } else if (meta.mime_type.startsWith('text/') || meta.mime_type === 'application/json' || /\.(txt|md|csv|json|js|ts|py|sql|html|css|xml|yaml|yml|dart|log)$/i.test(meta.file_name || '')) {
      attachedDocTexts.push(`--- ملف مرفق: ${meta.file_name} ---\n${(await obj.text()).slice(0, 35_000)}\n--- نهاية الملف ---`);
    }
  }

  const savedHistory = projectId ? await loadLastMessages(env, projectId) : [];
  const systemMessages = incomingMessages.filter((m) => m.role === 'system');
  if (activeSkill?.system_prompt) systemMessages.push({ role: 'system', content: activeSkill.system_prompt });
  if (typeof body.system_prompt === 'string' && body.system_prompt.trim()) systemMessages.push({ role: 'system', content: body.system_prompt.trim() });
  for (const extraSys of extraSystemInstructions) systemMessages.push({ role: 'system', content: extraSys });

  const historyMessages = savedHistory.map((m) => ({ role: m.role, content: m.content }));
  const extraPriorMessages = historyMessages.length === 0 && incomingMessages.length > 1 ? incomingMessages.slice(0, -1).filter((m) => m.role !== 'system') : [];

  let finalUserContent = typeof lastIncomingUser?.content === 'string' ? lastUserText : lastIncomingUser?.content || '';
  if (attachedDocTexts.length > 0) {
    const docBlock = attachedDocTexts.join('\n\n');
    if (typeof finalUserContent === 'string') finalUserContent = `${docBlock}\n\n${finalUserContent}`;
    else if (Array.isArray(finalUserContent)) finalUserContent = [{ type: 'text', text: docBlock }, ...finalUserContent];
  }
  if (attachedImageParts.length > 0) {
    const baseParts = Array.isArray(finalUserContent) ? finalUserContent : [{ type: 'text', text: String(finalUserContent || 'صف هذه الصورة بالتفصيل.') }];
    finalUserContent = [...baseParts, ...attachedImageParts];
  }

  const fullMessages = [...systemMessages, ...historyMessages, ...extraPriorMessages, { role: 'user', content: finalUserContent }];
  const taskType = detectTaskType(body, fullMessages, attachedImageParts.length > 0, hasGithubContext, routing);
  let requestedModel = (body.model || 'auto').trim();
  if (requestedModel === 'auto' && activeSkill?.preferred_model && activeSkill.preferred_model !== 'auto') requestedModel = activeSkill.preferred_model;

  const isManual = requestedModel && requestedModel !== 'auto' && !requestedModel.startsWith('auto:') && Boolean(providers[requestedModel]);
  if (isManual && !auth.permissions.manual_model) return forbiddenResponse('لا تملك صلاحية اختيار النموذج يدوياً.');

  let candidateIds = isManual ? [requestedModel] : requestedModel.startsWith('auto:') ? routing[requestedModel.split(':')[1]] || routing[taskType] : routing[taskType] || routing.chat;
  const temperature = typeof body.temperature === 'number' ? Math.min(2, Math.max(0, body.temperature)) : typeof activeSkill?.temperature === 'number' ? activeSkill.temperature : 0.7;
  const maxTokens = typeof body.max_tokens === 'number' ? Math.min(8192, Math.max(64, body.max_tokens)) : 2048;

  const { provider, result, skipped, latencyMs } = await executeWithFallback(env, providers, candidateIds, async (p) => {
    const prepared = normalizeMessagesForProvider(p, fullMessages);
    if (p.type === 'openai') return await callOpenAICompatible(p, env, prepared, { temperature, maxTokens });
    if (p.type === 'cf_chat' || p.type === 'cf_vision') return await callCloudflareChat(p, env, prepared, { temperature, maxTokens });
    throw new Error(`Unsupported chat provider type: ${p.type}`);
  });

  if (!provider) return jsonResponse({ error: { message: 'All eligible providers failed or were skipped.', type: 'no_provider_available' }, gateway: { task_type: taskType, project_id: projectId, skipped } }, 503);
  await incrementUserUsage(env, auth);

  if (projectId) {
    await saveMessageAndPrune(env, { projectId, role: 'user', content: rawLastUserText || (attachedImageParts.length ? '[صورة مرفقة]' : '[مرفق]'), mediaId: primaryMediaId });
    await saveMessageAndPrune(env, { projectId, role: 'assistant', content: result.text, provider: provider.id, model: provider.model });
  }

  const completionId = `chatcmpl-${crypto.randomUUID().replace(/-/g, '').slice(0, 20)}`;
  const createdTs = Math.floor(Date.now() / 1000);
  const responseHeaders = { 'X-Gateway-Provider': provider.id, 'X-Gateway-Model': provider.model, 'X-Gateway-Latency-Ms': String(latencyMs), 'X-Gateway-Skill': activeSkill ? activeSkill.slug : '', 'X-Gateway-Skipped': JSON.stringify(skipped.map((s) => `${s.provider}:${s.reason}`)) };

  if (body.stream === true) {
    const c1 = { id: completionId, object: 'chat.completion.chunk', created: createdTs, model: provider.model, choices: [{ index: 0, delta: { role: 'assistant', content: result.text }, finish_reason: null }] };
    const c2 = { id: completionId, object: 'chat.completion.chunk', created: createdTs, model: provider.model, choices: [{ index: 0, delta: {}, finish_reason: result.finishReason || 'stop' }] };
    return new Response(`data: ${JSON.stringify(c1)}\n\ndata: ${JSON.stringify(c2)}\n\ndata: [DONE]\n\n`, { status: 200, headers: corsHeaders({ 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-cache', ...responseHeaders }) });
  }

  return jsonResponse({
    id: completionId, object: 'chat.completion', created: createdTs, model: provider.model,
    choices: [{ index: 0, message: { role: 'assistant', content: result.text }, finish_reason: result.finishReason || 'stop' }],
    usage: result.usage || { prompt_tokens: 0, completion_tokens: 0, total_tokens: result.tokens || 0 },
    gateway: {
      provider: provider.id, provider_name: provider.name, model: provider.model, task_type: taskType,
      mode: isManual ? 'manual' : 'auto', skill: activeSkill ? { slug: activeSkill.slug, name: activeSkill.name } : null,
      plugins_used: usedPlugins, project_id: projectId, latency_ms: latencyMs,
      skipped: auth.isAdmin || auth.permissions.quota_view ? skipped : [],
    },
  }, 200, responseHeaders);
}

export async function callOpenAICompatible(provider, env, messages, { temperature, maxTokens }) {
  const res = await fetchWithTimeout(provider.endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getApiKeyForProvider(provider, env)}`, ...(provider.extraHeaders || {}) },
    body: JSON.stringify({ model: provider.model, messages, temperature, max_tokens: maxTokens, stream: false }),
  });
  if (!res.ok) {
    const err = new Error(extractReadableError(await res.text().catch(() => ''), res.status));
    err.status = res.status; err.retryAfterSec = parseRetryAfter(res.headers.get('retry-after')); throw err;
  }
  const data = await res.json();
  const choice = data?.choices?.[0];
  const msg = choice?.message || {};
  let text = typeof msg.content === 'string' ? msg.content : Array.isArray(msg.content) ? msg.content.map((p) => (typeof p === 'string' ? p : p?.text || '')).join('\n').trim() : '';
  if (!text && typeof msg.reasoning_content === 'string') text = msg.reasoning_content;
  else if (!text && typeof msg.reasoning === 'string') text = msg.reasoning;
  // إزالة نص التفكير الداخلي <thought>...</thought> الذي ترسله نماذج Gemma 4
  const cleanedText = text.replace(/<thought>[\s\S]*?<\/thought>\s*/gi, '').trim();
  if (cleanedText) text = cleanedText;
  if (!text) throw Object.assign(new Error('Empty response content from provider'), { status: 502 });
  return { text, finishReason: choice?.finish_reason || 'stop', usage: data?.usage || null, tokens: Number(data?.usage?.total_tokens || 0) };
}

export async function callCloudflareChat(provider, env, messages, { temperature, maxTokens }) {
  const cfMessages = messages.map((m) => (provider.type === 'cf_vision' && Array.isArray(m.content) ? { role: m.role, content: m.content } : { role: m.role, content: extractPlainText(m.content) }));
  const out = await runWithTimeout(env.AI.run(provider.model, { messages: cfMessages, temperature, max_tokens: maxTokens }));
  const text = out?.response || out?.choices?.[0]?.message?.content || (typeof out === 'string' ? out : '');
  if (!text) throw Object.assign(new Error('Empty response from Workers AI'), { status: 502 });
  return { text, finishReason: 'stop', usage: out?.usage || null, tokens: Number(out?.usage?.total_tokens || 0) };
}
