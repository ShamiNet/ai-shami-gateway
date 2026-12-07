import { INDEX_HTML } from './ui.js';
import {
  ensureExtraTables,
  getRuntimeCatalog,
  getApiKeyForProvider,
  isProviderConfigured,
  todayUTC,
  safeLimitFor,
  dailyTokenLimitFor,
  safeTokenLimitFor,
  getProviderStatesAndUsage,
  incrementUsage,
  setProviderState,
  setProviderCooldown,
  clearProviderCooldown,
  ensureProject,
  loadLastMessages,
  saveMessageAndPrune,
  storeMediaInR2,
  isSafePublicUrl,
  stripHtmlToText,
  runPlugins,
  parseRetryAfter,
  shouldTriggerCooldown,
  extractReadableError,
  fetchWithTimeout,
  runWithTimeout,
  executeWithFallback,
} from './services/db.js';
import {
  authenticateRequest,
  getUserTodayUsage,
  incrementUserUsage,
  checkUserDailyQuota,
  handleUserLogin,
  handleAuthMe,
  handleUserLogout,
  handleListUsers,
  handleCreateUser,
  handleUpdateUser,
  handleRevokeUserSessions,
  handleDeleteUser,
} from './services/auth.js';
import {
  handleGithubRepos,
  handleGithubTree,
  handleGithubImport,
  handleGithubSync,
  handleGithubUnlink,
} from './services/github.js';
import {
  GATEWAY_CONFIG,
  DAILY_TOKEN_LIMITS,
  DEFAULT_USER_PERMISSIONS,
  ADMIN_PERMISSIONS,
  GEMINI_KEYS,
  BASE_PROVIDERS,
  GEMMA4_IDS,
  FLASH_LITE_IDS,
  TTS_IDS,
  NANO_BANANA_IDS,
  NANO_BANANA_PRO_IDS,
  BASE_ROUTING,
  DEFAULT_SKILLS,
} from './config/providers.js';
import {
  corsHeaders,
  jsonResponse,
  forbiddenResponse,
  timingSafeCompare,
  bytesToHex,
  hexToBytes,
  hashPassword,
  verifyPassword,
  parsePermissions,
  arrayBufferToBase64,
  base64ToUint8Array,
  detectImageMime,
  guessExtension,
  pcmToWav,
} from './utils/helpers.js';

// @ts-nocheck
// ============================================================================
// 1) الإعدادات العامة، الحدود اليومية، قائمة المزوّدين، والتوجيه
// ============================================================================


// ============================================================================
// 2) نقطة الدخول الرئيسية للـ Worker (ES Modules)
// ============================================================================
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders() });
    }

    if (path === '/favicon.ico') { return new Response(null, { status: 204 }); }

    if (path === '/' && request.method === 'GET') {
      return new Response(INDEX_HTML, {
        status: 200,
        headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' },
      });
    }

    try {
      await ensureExtraTables(env);

      if (path === '/v1/auth/login' && request.method === 'POST') {
        return await handleUserLogin(request, env);
      }

      const authResult = await authenticateRequest(request, env, path);
      if (authResult.error) return authResult.error;
      const auth = authResult.auth;

      // 1) هوية المستخدم وجلسته
      if (path === '/v1/auth/me' && request.method === 'GET') return await handleAuthMe(auth, env);
      if (path === '/v1/auth/logout' && request.method === 'POST') return await handleUserLogout(auth, env);

      // 2) نقاط GitHub (للمدير فقط)
      if (path.startsWith('/v1/github/')) {
        if (!auth.isAdmin) return forbiddenResponse('ميزة استيراد مشاريع GitHub مخصصة للمدير فقط.');
        if (path === '/v1/github/repos' && request.method === 'GET') return await handleGithubRepos(url, env);
        if (path === '/v1/github/tree' && request.method === 'POST') return await handleGithubTree(request, env);
        if (path === '/v1/github/import' && request.method === 'POST') return await handleGithubImport(request, env, auth);
        const syncMatch = path.match(/^\/v1\/github\/sync\/([^/]+)$/);
        if (syncMatch && request.method === 'POST') return await handleGithubSync(decodeURIComponent(syncMatch[1]), env, auth);
        const unlinkMatch = path.match(/^\/v1\/github\/link\/([^/]+)$/);
        if (unlinkMatch && request.method === 'DELETE') return await handleGithubUnlink(decodeURIComponent(unlinkMatch[1]), env);
      }

      // 3) إدارة المستخدمين (للمدير فقط)
      if (path === '/v1/admin/users' && request.method === 'GET') {
        if (!auth.isAdmin) return forbiddenResponse('هذه الصفحة مخصصة للمدير فقط.');
        return await handleListUsers(env);
      }
      if (path === '/v1/admin/users' && request.method === 'POST') {
        if (!auth.isAdmin) return forbiddenResponse('إنشاء الحسابات مخصص للمدير فقط.');
        return await handleCreateUser(request, env);
      }
      const userRevokeMatch = path.match(/^\/v1\/admin\/users\/([^/]+)\/revoke$/);
      if (userRevokeMatch && request.method === 'POST') {
        if (!auth.isAdmin) return forbiddenResponse('هذا الإجراء مخصص للمدير فقط.');
        return await handleRevokeUserSessions(decodeURIComponent(userRevokeMatch[1]), env);
      }
      const userMatch = path.match(/^\/v1\/admin\/users\/([^/]+)$/);
      if (userMatch) {
        if (!auth.isAdmin) return forbiddenResponse('إدارة المستخدمين مخصصة للمدير فقط.');
        const uid = decodeURIComponent(userMatch[1]);
        if (request.method === 'PATCH') return await handleUpdateUser(uid, request, env);
        if (request.method === 'DELETE') return await handleDeleteUser(uid, env);
      }

      // 4) الحالة والحصة اليومية
      if (path === '/status' && request.method === 'GET') return await handleStatus(auth, env);
      if (path === '/v1/admin/reset-cooldown' && request.method === 'POST') {
        if (!auth.isAdmin) return forbiddenResponse('فك التوقف المؤقت مخصص للمدير فقط.');
        return await handleResetCooldown(request, env);
      }

      // 5) المحادثة والنماذج
      if (path === '/v1/chat/completions' && request.method === 'POST') return await handleChatCompletions(request, env, auth);
      if (path === '/v1/models' && request.method === 'GET') return await handleListModels(env);
      if (path === '/v1/tools/enhance' && request.method === 'POST') return await handleEnhancePrompt(request, env, auth);

      // 6) توليد الصور والفيديو والصوت
      if (path === '/v1/images/generations' && request.method === 'POST') {
        if (!auth.permissions.image) return forbiddenResponse('لا تملك صلاحية توليد الصور (FLUX).');
        return await handleImageGeneration(request, env, auth);
      }
      if (path === '/v1/videos/generations' && request.method === 'POST') {
        if (!auth.permissions.video) return forbiddenResponse('لا تملك صلاحية توليد الفيديو (LTX).');
        return await handleVideoGeneration(request, env, auth);
      }
      if (path === '/v1/audio/speech' && request.method === 'POST') {
        if (!auth.permissions.tts) return forbiddenResponse('لا تملك صلاحية التعليق الصوتي (TTS).');
        return await handleTTS(request, env, auth);
      }

      // 7) إدارة السكيلز
      if (path === '/v1/skills' && request.method === 'GET') return await handleListSkills(env, auth);
      if (path === '/v1/skills' && request.method === 'POST') {
        if (!auth.isAdmin) return forbiddenResponse('إدارة السكيلز مخصصة للمدير فقط.');
        return await handleSaveSkill(request, env);
      }
      const skillMatch = path.match(/^\/v1\/skills\/([^/]+)$/);
      if (skillMatch && request.method === 'DELETE') {
        if (!auth.isAdmin) return forbiddenResponse('حذف السكيلز مخصص للمدير فقط.');
        return await handleDeleteSkill(decodeURIComponent(skillMatch[1]), env);
      }

      // 8) إدارة الموديلات المخصصة (للمدير فقط)
      if (path === '/v1/custom-models' && request.method === 'GET') {
        if (!auth.isAdmin) return forbiddenResponse('إدارة الموديلات مخصصة للمدير فقط.');
        return await handleListCustomModels(env);
      }
      if (path === '/v1/custom-models' && request.method === 'POST') {
        if (!auth.isAdmin) return forbiddenResponse('إضافة الموديلات مخصصة للمدير فقط.');
        return await handleCreateCustomModel(request, env);
      }
      const customModelMatch = path.match(/^\/v1\/custom-models\/([^/]+)$/);
      if (customModelMatch) {
        if (!auth.isAdmin) return forbiddenResponse('إدارة الموديلات مخصصة للمدير فقط.');
        const cmId = decodeURIComponent(customModelMatch[1]);
        if (request.method === 'PATCH') return await handleToggleCustomModel(cmId, request, env);
        if (request.method === 'DELETE') return await handleDeleteCustomModel(cmId, env);
      }

      // 9) إدارة الوسائط في R2 (MEDIA)
      if (path === '/v1/media' && request.method === 'GET') {
        if (!auth.permissions.gallery) return forbiddenResponse('لا تملك صلاحية عرض معرض R2.');
        return await handleListMedia(url, env, auth);
      }
      if (path === '/v1/media/upload' && request.method === 'POST') {
        if (!auth.permissions.vision && !auth.permissions.chat) return forbiddenResponse('لا تملك صلاحية رفع المرفقات.');
        return await handleMediaUpload(request, env, auth);
      }
      if (path.startsWith('/v1/media/')) {
        const mediaId = decodeURIComponent(path.slice('/v1/media/'.length));
        if (request.method === 'GET') return await handleMediaGet(mediaId, env);
        if (request.method === 'DELETE') {
          if (!auth.permissions.gallery && !auth.isAdmin) return forbiddenResponse('لا تملك صلاحية حذف ملفات R2.');
          return await handleMediaDelete(mediaId, env);
        }
      }

      // 10) إدارة المشاريع والمحادثات
      if (path === '/v1/projects' && request.method === 'GET') return await handleListProjects(env, auth);
      if (path === '/v1/projects' && request.method === 'POST') return await handleCreateProject(request, env, auth);
      const projectMsgMatch = path.match(/^\/v1\/projects\/([^/]+)\/messages$/);
      if (projectMsgMatch) {
        const pid = decodeURIComponent(projectMsgMatch[1]);
        if (request.method === 'GET') return await handleGetProjectMessages(pid, env, auth);
        if (request.method === 'DELETE') return await handleClearProjectMessages(pid, env, auth);
      }
      const projectMatch = path.match(/^\/v1\/projects\/([^/]+)$/);
      if (projectMatch) {
        const pid = decodeURIComponent(projectMatch[1]);
        if (request.method === 'PATCH') return await handleRenameProject(pid, request, env, auth);
        if (request.method === 'DELETE') return await handleDeleteProject(pid, env, auth);
      }

      return jsonResponse({ error: { message: 'Endpoint not found', path } }, 404);
    } catch (err) {
      return jsonResponse(
        { error: { message: err?.message || 'Internal Gateway Error', type: 'gateway_error' } },
        500
      );
    }
  },
};

// ============================================================================
// 3) المصادقة (GATEWAY_KEY + حسابات المستخدمين)، التشفير، و CORS
// ============================================================================


// ============================================================================
// 4) تهيئة الجداول الإضافية تلقائياً (بما فيها project_github)
// ============================================================================


// ============================================================================
// 5) وحدة استيراد ومزامنة مشاريع GitHub (للمدير فقط)
// ============================================================================


// ============================================================================
// 6) حصص المستخدمين وإدارة الحسابات
// ============================================================================


// ============================================================================
// 7) الكتالوج الموحّد، D1، البلوجنز، والتوجيه
// ============================================================================


// ============================================================================
// 8) نقطة النهاية: /v1/chat/completions (تدعم حقن سياق GitHub تلقائياً)
// ============================================================================
function detectTaskType(body, messages, hasAttachedImage, hasGithubContext, routingMap) {
  if (body.task_type && routingMap[body.task_type]) return body.task_type;
  if (hasAttachedImage) return 'vision';
  for (const m of messages) if (Array.isArray(m.content) && m.content.some((p) => p?.type === 'image_url' || p?.type === 'input_image')) return 'vision';
  if (hasGithubContext) return 'code';
  const lastUser = [...messages].reverse().find((m) => m.role === 'user');
  const text = extractPlainText(lastUser?.content || '');
  const codePattern = /```|(?:\b(?:function|const|let|var|class|import|export|async|await|SELECT|INSERT|UPDATE|CREATE TABLE|def |print\(|console\.log|flutter|dart|python|javascript|typescript|sql|docker|wrangler|cloudflare worker|regex|bug|debug|compile|syntax|html|css|react|api|json|git)\b)|(?:برمج|كود|سكربت|دالة|خوارزمية|بايثون|جافاسكربت|مصفوفة|خطأ برمجي|تطبيق|واجهة)/i;
  return codePattern.test(text) ? 'code' : 'chat';
}

function extractPlainText(content) {
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) return content.filter((p) => p?.type === 'text' && typeof p.text === 'string').map((p) => p.text).join('\n');
  return '';
}

function normalizeMessagesForProvider(provider, messages) {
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

async function resolveSkill(env, explicitSlug, userText, allowSkills) {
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

async function handleChatCompletions(request, env, auth) {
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

async function callOpenAICompatible(provider, env, messages, { temperature, maxTokens }) {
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

async function callCloudflareChat(provider, env, messages, { temperature, maxTokens }) {
  const cfMessages = messages.map((m) => (provider.type === 'cf_vision' && Array.isArray(m.content) ? { role: m.role, content: m.content } : { role: m.role, content: extractPlainText(m.content) }));
  const out = await runWithTimeout(env.AI.run(provider.model, { messages: cfMessages, temperature, max_tokens: maxTokens }));
  const text = out?.response || out?.choices?.[0]?.message?.content || (typeof out === 'string' ? out : '');
  if (!text) throw Object.assign(new Error('Empty response from Workers AI'), { status: 502 });
  return { text, finishReason: 'stop', usage: out?.usage || null, tokens: Number(out?.usage?.total_tokens || 0) };
}

// ============================================================================
// 9) تحسين الأوامر + الصور (FLUX) + الفيديو (LTX) + الصوت (TTS)
// ============================================================================
async function handleEnhancePrompt(request, env, auth) {
  const quotaErr = await checkUserDailyQuota(env, auth);
  if (quotaErr) return quotaErr;
  const body = await request.json().catch(() => ({}));
  const text = String(body.text || '').trim();
  const mode = String(body.mode || 'chat').trim();
  if (!text) return jsonResponse({ error: { message: 'text is required' } }, 400);

  const { providers, routing } = await getRuntimeCatalog(env);
  const sysMap = {
    image: 'Rewrite the following image idea into a vivid, detailed English prompt for FLUX image generation. Return ONLY the enhanced prompt.',
    video: 'Rewrite the following video idea into a cinematic English text-to-video prompt for LTX-Video. Return ONLY the enhanced prompt.',
    tts: 'أعد صياغة النص التالي ليكون سلساً ومشكّلاً جزئياً للقراءة الصوتية الفصيحة. أرجع النص المعدّل فقط.',
    chat: 'أعد صياغة الطلب التالي ليكون أوضح وأكثر دقة واحترافية بنفس لغة المستخدم. أرجع الأمر المحسّن فقط.',
  };
  const fastOrder = ['groq_gpt_oss', ...routing.chat.filter((id) => id !== 'groq_gpt_oss')];
  const { provider, result, skipped } = await executeWithFallback(env, providers, fastOrder, async (p) => {
    const msgs = normalizeMessagesForProvider(p, [{ role: 'system', content: sysMap[mode] || sysMap.chat }, { role: 'user', content: text }]);
    return p.type === 'openai' ? await callOpenAICompatible(p, env, msgs, { temperature: 0.5, maxTokens: 600 }) : await callCloudflareChat(p, env, msgs, { temperature: 0.5, maxTokens: 600 });
  });
  if (!provider) return jsonResponse({ error: { message: 'Prompt enhancement failed' }, gateway: { skipped } }, 503);
  await incrementUserUsage(env, auth);
  return jsonResponse({ enhanced_prompt: result.text.trim(), provider: provider.name, model: provider.model });
}
async function preparePromptForFlux(prompt, env, providers, routing) {
  // إذا كان النص إنجليزياً بالكامل نرسله كما هو
  if (!/[\u0600-\u06FF]/.test(prompt)) return prompt;
  try {
    const fastOrder = ['groq_gpt_oss', ...routing.chat.filter((id) => id !== 'groq_gpt_oss')];
    const sys =
      'Translate and enhance the user Arabic image request into a concise, vivid English prompt optimized for FLUX image generation. If it is a logo with an Arabic brand name, keep the brand name cleanly transliterated in English uppercase (e.g., AL SHAMI) so FLUX renders it sharply. Return ONLY the English prompt.';
    const { result } = await executeWithFallback(env, providers, fastOrder, async (p) => {
      const msgs = normalizeMessagesForProvider(p, [
        { role: 'system', content: sys },
        { role: 'user', content: prompt },
      ]);
      if (p.type === 'openai') return await callOpenAICompatible(p, env, msgs, { temperature: 0.4, maxTokens: 250 });
      return await callCloudflareChat(p, env, msgs, { temperature: 0.4, maxTokens: 250 });
    });
    return result?.text?.trim() || prompt;
  } catch {
    return prompt;
  }
}

async function handleImageGeneration(request, env, auth) {
  const quotaErr = await checkUserDailyQuota(env, auth);
  if (quotaErr) return quotaErr;

  const body = await request.json();
  const prompt = String(body.prompt || '').trim();
  if (!prompt) return jsonResponse({ error: { message: 'prompt is required' } }, 400);

  const { providers, routing } = await getRuntimeCatalog(env);
  const projectId = body.project_id ? await ensureProject(env, body.project_id, prompt.slice(0, 40), auth.id) : null;
  const steps = Math.min(8, Math.max(1, Number(body.steps || 4)));
  const aspectRatio = ['1:1', '16:9', '9:16', '4:3', '3:4'].includes(body.aspect_ratio) ? body.aspect_ratio : '1:1';
  const engine = String(body.engine || 'auto').trim();

  let candidateIds = routing.image;
  if (engine === 'nano_banana') candidateIds = [...NANO_BANANA_IDS];
  else if (engine === 'nano_banana_pro') candidateIds = [...NANO_BANANA_PRO_IDS];
  else if (engine === 'flux') candidateIds = ['cf_flux'];
  else if (engine === 'sdxl') candidateIds = ['cf_sdxl_lightning'];

  const { provider, result, skipped, latencyMs } = await executeWithFallback(env, providers, candidateIds, async (p) => {
    // 1) توليد الصور عبر Gemini Nano Banana API
    if (p.type === 'google_image') {
      const apiKey = getApiKeyForProvider(p, env);
      const url = `${p.endpoint}/${p.model}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const res = await fetchWithTimeout(
        url,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              responseModalities: ['IMAGE'],
              imageConfig: { aspectRatio },
            },
          }),
        },
        45_000
      );

      if (!res.ok) {
        const err = new Error(extractReadableError(await res.text().catch(() => ''), res.status));
        err.status = res.status;
        err.retryAfterSec = parseRetryAfter(res.headers.get('retry-after'));
        throw err;
      }

      const data = await res.json();
      const parts = data?.candidates?.[0]?.content?.parts || [];
      // تجاهل صور التفكير المؤقتة (thought) وأخذ الصورة النهائية
      const imageParts = parts.filter((part) => !part?.thought && (part?.inlineData?.data || part?.inline_data?.data));
      const picked = imageParts[imageParts.length - 1] || parts.find((part) => part?.inlineData?.data || part?.inline_data?.data);
      const inline = picked?.inlineData || picked?.inline_data;

      if (!inline?.data) {
        throw Object.assign(new Error('Nano Banana returned no image data'), { status: 502 });
      }
      const bytes = base64ToUint8Array(inline.data);
      const mimeType = inline.mimeType || inline.mime_type || detectImageMime(bytes);
      return { bytes, mimeType, tokens: 0 };
    }

    // 2) توليد الصور عبر Cloudflare Workers AI (FLUX / SDXL)
    // 2) توليد الصور عبر Cloudflare Workers AI (FLUX / SDXL) مع ترجمة تلقائية للعربية
    const finalPrompt = await preparePromptForFlux(prompt, env, providers, routing);
    const aiInput = p.model.includes('flux') ? { prompt: finalPrompt, steps } : { prompt: finalPrompt, num_steps: steps };
    const out = await runWithTimeout(env.AI.run(p.model, aiInput), 30_000);
    let bytes;
    if (out && typeof out.image === 'string') bytes = base64ToUint8Array(out.image);
    else if (out instanceof Uint8Array) bytes = out;
    else if (out instanceof ArrayBuffer) bytes = new Uint8Array(out);
    else if (out instanceof ReadableStream) bytes = new Uint8Array(await new Response(out).arrayBuffer());
    else if (out instanceof Response) bytes = new Uint8Array(await out.arrayBuffer());
    else throw Object.assign(new Error('Unexpected image output format'), { status: 502 });

    return { bytes, mimeType: detectImageMime(bytes), tokens: 0 };
  });

  if (!provider) {
    const details = skipped.map((s) => `${s.provider}: ${s.reason}`).join(' | ');
    return jsonResponse(
      { error: { message: `فشل توليد الصورة: ${details || 'لا يوجد مزوّد متاح'}` }, gateway: { skipped } },
      503
    );
  }
  await incrementUserUsage(env, auth);

  const stored = await storeMediaInR2(env, {
    bytes: result.bytes,
    mimeType: result.mimeType,
    fileName: `img_${Date.now()}.${result.mimeType === 'image/png' ? 'png' : 'jpg'}`,
    fileType: 'image',
    projectId,
    provider: provider.id,
  });

  if (projectId) {
    await saveMessageAndPrune(env, { projectId, role: 'user', content: `[توليد صورة]: ${prompt}` });
    await saveMessageAndPrune(env, {
      projectId,
      role: 'assistant',
      content: `تم توليد الصورة عبر ${provider.name} وحفظها في R2.`,
      mediaId: stored.id,
      provider: provider.id,
      model: provider.model,
    });
  }

  return jsonResponse({
    created: Math.floor(Date.now() / 1000),
    data: [{ media_id: stored.id, url: stored.url, r2_key: stored.r2Key, mime_type: stored.mimeType, revised_prompt: prompt }],
    gateway: { provider: provider.id, provider_name: provider.name, model: provider.model, project_id: projectId, latency_ms: latencyMs, skipped },
  });
}



async function handleVideoGeneration(request, env, auth) {
  const quotaErr = await checkUserDailyQuota(env, auth);
  if (quotaErr) return quotaErr;
  const body = await request.json();
  const prompt = String(body.prompt || '').trim();
  if (!prompt) return jsonResponse({ error: { message: 'prompt is required' } }, 400);
  const { providers, routing } = await getRuntimeCatalog(env);
  const projectId = body.project_id ? await ensureProject(env, body.project_id, prompt.slice(0, 40), auth.id) : null;

  const { provider, result, skipped, latencyMs } = await executeWithFallback(env, providers, routing.video, async (p) => {
    const apiKey = getApiKeyForProvider(p, env);
    const res = p.type === 'ltx_api'
      ? await fetchWithTimeout(p.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` }, body: JSON.stringify({ model: p.model, prompt, duration: Number(body.duration || 5), resolution: body.resolution || '768x512' }) })
      : await fetchWithTimeout(p.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` }, body: JSON.stringify({ inputs: prompt }) });
    if (!res.ok) { const err = new Error(extractReadableError(await res.text().catch(() => ''), res.status)); err.status = res.status; err.retryAfterSec = parseRetryAfter(res.headers.get('retry-after')); throw err; }
    const ct = res.headers.get('content-type') || 'video/mp4';
    let bytes, mimeType = 'video/mp4';
    if (ct.includes('application/json')) {
      const json = await res.json();
      const vUrl = json.video_url || json.url || json?.data?.[0]?.url;
      if (vUrl) { const dl = await fetchWithTimeout(vUrl); if (!dl.ok) throw Object.assign(new Error('Failed to download video'), { status: dl.status }); bytes = new Uint8Array(await dl.arrayBuffer()); mimeType = dl.headers.get('content-type') || 'video/mp4'; }
      else if (json.video_base64 || json.b64_json) bytes = base64ToUint8Array(json.video_base64 || json.b64_json);
      else throw Object.assign(new Error('No video binary or URL in LTX response'), { status: 502 });
    } else { bytes = new Uint8Array(await res.arrayBuffer()); mimeType = ct.split(';')[0]; }
    return { bytes, mimeType, tokens: 0 };
  });
  if (!provider) return jsonResponse({ error: { message: 'Video generation failed or LTX/HF key missing.' }, gateway: { skipped } }, 503);
  await incrementUserUsage(env, auth);

  const stored = await storeMediaInR2(env, { bytes: result.bytes, mimeType: result.mimeType, fileName: `ltx_${Date.now()}.mp4`, fileType: 'video', projectId, provider: provider.id });
  if (projectId) {
    await saveMessageAndPrune(env, { projectId, role: 'user', content: `[توليد فيديو LTX-Video]: ${prompt}` });
    await saveMessageAndPrune(env, { projectId, role: 'assistant', content: 'تم توليد الفيديو وحفظه في R2.', mediaId: stored.id, provider: provider.id, model: provider.model });
  }
  return jsonResponse({ created: Math.floor(Date.now() / 1000), media_id: stored.id, url: stored.url, r2_key: stored.r2Key, mime_type: stored.mimeType, gateway: { provider: provider.id, provider_name: provider.name, model: provider.model, project_id: projectId, latency_ms: latencyMs, skipped } });
}

async function handleTTS(request, env, auth) {
  const quotaErr = await checkUserDailyQuota(env, auth);
  if (quotaErr) return quotaErr;
  const body = await request.json();
  const text = String(body.input || body.text || '').trim();
  if (!text) return jsonResponse({ error: { message: 'input (or text) is required' } }, 400);
  const { providers, routing } = await getRuntimeCatalog(env);
  const voice = String(body.voice || 'Kore').trim();
  const style = String(body.style || '').trim();
  const projectId = body.project_id ? await ensureProject(env, body.project_id, text.slice(0, 40), auth.id) : null;
  const ttsPrompt = style ? `Read the following text aloud verbatim in a ${style} tone without replying or adding any extra words:\n\n${text}` : `Read the following text aloud verbatim without replying or adding any extra words:\n\n${text}`;

  const { provider, result, skipped, latencyMs } = await executeWithFallback(env, providers, routing.tts, async (p) => {
    const res = await fetchWithTimeout(`${p.endpoint}/${p.model}:generateContent?key=${encodeURIComponent(getApiKeyForProvider(p, env))}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts: [{ text: ttsPrompt }] }], generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } } } }),
    });
    if (!res.ok) { const err = new Error(extractReadableError(await res.text().catch(() => ''), res.status)); err.status = res.status; err.retryAfterSec = parseRetryAfter(res.headers.get('retry-after')); throw err; }
    const inline = (await res.json())?.candidates?.[0]?.content?.parts?.find((part) => part?.inlineData)?.inlineData;
    if (!inline?.data) throw Object.assign(new Error('Gemini TTS returned no audio data'), { status: 502 });
    const rawBytes = base64ToUint8Array(inline.data);
    const rawMime = inline.mimeType || 'audio/L16;codec=pcm;rate=24000';
    let finalBytes = rawBytes, finalMime = rawMime.split(';')[0];
    if (/pcm|L16/i.test(rawMime)) { const r = rawMime.match(/rate=(\d+)/i); finalBytes = pcmToWav(rawBytes, r ? Number(r[1]) : 24000, 1, 16); finalMime = 'audio/wav'; }
    return { bytes: finalBytes, mimeType: finalMime, tokens: 0 };
  });
  if (!provider) return jsonResponse({ error: { message: 'Gemini TTS failed or GEMINI_KEY_* missing' }, gateway: { skipped } }, 503);
  await incrementUserUsage(env, auth);

  const stored = await storeMediaInR2(env, { bytes: result.bytes, mimeType: result.mimeType, fileName: `tts_${Date.now()}.${result.mimeType === 'audio/wav' ? 'wav' : 'mp3'}`, fileType: 'audio', projectId, provider: provider.id });
  if (projectId) {
    await saveMessageAndPrune(env, { projectId, role: 'user', content: `[تعليق صوتي Gemini TTS]: ${text.slice(0, 120)}` });
    await saveMessageAndPrune(env, { projectId, role: 'assistant', content: `تم توليد التعليق الصوتي (${voice}) وحفظه في R2.`, mediaId: stored.id, provider: provider.id, model: provider.model });
  }
  return jsonResponse({ created: Math.floor(Date.now() / 1000), media_id: stored.id, url: stored.url, r2_key: stored.r2Key, mime_type: stored.mimeType, voice, gateway: { provider: provider.id, provider_name: provider.name, model: provider.model, project_id: projectId, latency_ms: latencyMs, skipped } });
}

// ============================================================================
// 10) السكيلز، الموديلات المخصصة، الوسائط، الحالة، والمشاريع
// ============================================================================
async function handleListSkills(env, auth) {
  if (!auth.permissions.skills && !auth.isAdmin) return jsonResponse({ skills: [] });
  return jsonResponse({ skills: (await env.DB.prepare('SELECT * FROM skills ORDER BY updated_at DESC').all()).results || [] });
}
async function handleSaveSkill(request, env) {
  const b = await request.json().catch(() => ({}));
  const slug = String(b.slug || '').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '');
  const name = String(b.name || '').trim().slice(0, 80);
  const sys = String(b.system_prompt || '').trim();
  if (!slug || !name || !sys) return jsonResponse({ error: { message: 'slug, name, and system_prompt are required' } }, 400);
  const now = Date.now();
  await env.DB.prepare(`INSERT INTO skills (id, slug, name, description, system_prompt, preferred_model, temperature, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(slug) DO UPDATE SET name=excluded.name, description=excluded.description, system_prompt=excluded.system_prompt, preferred_model=excluded.preferred_model, temperature=excluded.temperature, updated_at=excluded.updated_at`)
    .bind(`sk_${slug}`, slug, name, String(b.description || '').trim().slice(0, 200), sys, String(b.preferred_model || 'auto').trim(), Math.min(1.5, Math.max(0, Number(b.temperature ?? 0.7))), now, now).run();
  return jsonResponse({ saved: true, slug, name }, 201);
}
async function handleDeleteSkill(slugOrId, env) { await env.DB.prepare('DELETE FROM skills WHERE id = ? OR slug = ?').bind(slugOrId, slugOrId).run(); return jsonResponse({ deleted: true }); }

function maskKey(k) { const s = String(k || ''); return s.length <= 8 ? '****' : `${s.slice(0, 4)}...${s.slice(-4)}`; }
async function handleListCustomModels(env) {
  const rows = (await env.DB.prepare('SELECT * FROM custom_models ORDER BY created_at DESC').all()).results || [];
  return jsonResponse({ custom_models: rows.map((r) => ({ id: r.id, name: r.name, endpoint: r.endpoint, model: r.model, api_key_masked: maskKey(r.api_key), tasks: r.tasks, daily_limit: r.daily_limit, daily_token_limit: r.daily_token_limit, include_in_auto: Number(r.include_in_auto) === 1, enabled: Number(r.enabled) === 1 })) });
}
async function handleCreateCustomModel(request, env) {
  const b = await request.json().catch(() => ({}));
  const name = String(b.name || '').trim().slice(0, 80), endpoint = String(b.endpoint || '').trim(), model = String(b.model || '').trim(), apiKey = String(b.api_key || '').trim();
  if (!name || !endpoint || !model || !apiKey) return jsonResponse({ error: { message: 'name, endpoint, model, and api_key are required' } }, 400);
  if (!isSafePublicUrl(endpoint)) return jsonResponse({ error: { message: 'endpoint must be a valid public URL' } }, 400);
  const id = `cm_${crypto.randomUUID().replace(/-/g, '').slice(0, 10)}`;
  await env.DB.prepare('INSERT INTO custom_models (id, name, endpoint, model, api_key, tasks, daily_limit, daily_token_limit, include_in_auto, enabled, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)')
    .bind(id, name, endpoint, model, apiKey, String(b.tasks || 'chat,code').trim(), Math.max(1, Number(b.daily_limit || 500)), Math.max(0, Number(b.daily_token_limit || 250000)), b.include_in_auto === false ? 0 : 1, Date.now()).run();
  return jsonResponse({ created: true, id, name, model }, 201);
}
async function handleToggleCustomModel(id, request, env) { const b = await request.json().catch(() => ({})); await env.DB.prepare('UPDATE custom_models SET enabled = ? WHERE id = ?').bind(b.enabled ? 1 : 0, id).run(); return jsonResponse({ updated: true, id }); }
async function handleDeleteCustomModel(id, env) { await env.DB.prepare('DELETE FROM custom_models WHERE id = ?').bind(id).run(); return jsonResponse({ deleted: true, id }); }

async function handleListMedia(url, env) {
  const ft = url.searchParams.get('type'), lim = Math.min(100, Math.max(1, Number(url.searchParams.get('limit') || 60)));
  const res = ft && ['image', 'video', 'audio', 'document'].includes(ft)
    ? await env.DB.prepare('SELECT id, project_id, r2_key, file_name, mime_type, file_type, size_bytes, provider, created_at FROM media_files WHERE file_type = ? ORDER BY created_at DESC LIMIT ?').bind(ft, lim).all()
    : await env.DB.prepare('SELECT id, project_id, r2_key, file_name, mime_type, file_type, size_bytes, provider, created_at FROM media_files ORDER BY created_at DESC LIMIT ?').bind(lim).all();
  return jsonResponse({ media: res.results || [] });
}
async function handleMediaUpload(request, env, auth) {
  if (!(request.headers.get('content-type') || '').includes('multipart/form-data')) return jsonResponse({ error: { message: 'Use multipart/form-data' } }, 400);
  const form = await request.formData();
  const file = form.get('file'), projectId = form.get('project_id') ? String(form.get('project_id')) : null;
  if (!file || typeof file === 'string') return jsonResponse({ error: { message: 'file required' } }, 400);
  if (file.size > GATEWAY_CONFIG.maxUploadBytes) return jsonResponse({ error: { message: 'File exceeds 15MB limit' } }, 413);
  const mimeType = file.type || 'application/octet-stream';
  const fileType = mimeType.startsWith('image/') ? 'image' : mimeType.startsWith('video/') ? 'video' : mimeType.startsWith('audio/') ? 'audio' : 'document';
  const stored = await storeMediaInR2(env, { bytes: new Uint8Array(await file.arrayBuffer()), mimeType, fileName: file.name || 'upload.bin', fileType, projectId, provider: `upload:${auth.username}` });
  return jsonResponse({ media_id: stored.id, r2_key: stored.r2Key, url: stored.url, file_name: file.name, mime_type: stored.mimeType, file_type: stored.fileType, size_bytes: stored.sizeBytes });
}
async function handleMediaGet(mediaId, env) {
  const meta = await env.DB.prepare('SELECT * FROM media_files WHERE id = ?').bind(mediaId).first();
  if (!meta) return jsonResponse({ error: { message: 'Media not found' } }, 404);
  const obj = await env.MEDIA.get(meta.r2_key);
  if (!obj) return jsonResponse({ error: { message: 'Object missing in R2' } }, 404);
  return new Response(obj.body, { status: 200, headers: corsHeaders({ 'Content-Type': meta.mime_type || 'application/octet-stream', 'Cache-Control': 'public, max-age=3600', 'Content-Disposition': `inline; filename="${(meta.file_name || mediaId).replace(/"/g, '')}"` }) });
}
async function handleMediaDelete(mediaId, env) {
  const meta = await env.DB.prepare('SELECT * FROM media_files WHERE id = ?').bind(mediaId).first();
  if (!meta) return jsonResponse({ error: { message: 'Media not found' } }, 404);
  await env.MEDIA.delete(meta.r2_key).catch(() => {});
  await env.DB.prepare('DELETE FROM media_files WHERE id = ?').bind(mediaId).run();
  return jsonResponse({ deleted: true, media_id: mediaId });
}

async function handleStatus(auth, env) {
  const [{ providers, routing }, { date, usageMap, stateMap }, userUsedToday] = await Promise.all([
    getRuntimeCatalog(env), getProviderStatesAndUsage(env), auth.isOwnerKey ? Promise.resolve(0) : getUserTodayUsage(env, auth.id),
  ]);
  const canSeeFull = auth.isAdmin || auth.permissions.quota_view;
  const now = Date.now(), d = new Date(now);
  const resetInSec = Math.max(0, Math.floor((Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1) - now) / 1000));

  if (!canSeeFull) {
    return jsonResponse({
      ok: true, date_utc: date, restricted: true,
      user_usage: { used_today: userUsedToday, daily_limit: auth.daily_limit, remaining: Math.max(0, auth.daily_limit - userUsedToday) },
      providers: Object.values(providers).filter((p) => isProviderConfigured(p, env)).map((p) => ({ id: p.id, name: p.name, model: p.model, tasks: p.tasks, configured: true, status: 'ready' })),
    });
  }

  let totalRequestsToday = 0, totalRequestsLimit = 0, totalRequestsRemaining = 0, totalTokensToday = 0, totalTokensLimit = 0, totalTokensRemaining = 0, readyCount = 0, cooldownCount = 0;
  const providersStatus = Object.values(providers).map((p) => {
    const configured = isProviderConfigured(p, env), used = usageMap[p.id]?.request_count || 0, tokens = usageMap[p.id]?.token_count || 0;
    const safeLimit = safeLimitFor(p), remaining = Math.max(0, safeLimit - used), dailyTokenLimit = dailyTokenLimitFor(p), safeTokenLimit = safeTokenLimitFor(p);
    const remainingTokens = safeTokenLimit > 0 ? Math.max(0, safeTokenLimit - tokens) : null;
    const st = stateMap[p.id] || { cooldown_until: 0, last_error: null };
    const cooldownRemainingSec = st.cooldown_until > now ? Math.ceil((st.cooldown_until - now) / 1000) : 0;

    totalRequestsToday += used; totalTokensToday += tokens;
    if (configured) { totalRequestsLimit += safeLimit; totalRequestsRemaining += remaining; if (safeTokenLimit > 0) { totalTokensLimit += safeTokenLimit; totalTokensRemaining += remainingTokens; } }
    let status = !configured ? 'missing_secret' : cooldownRemainingSec > 0 ? 'cooldown' : (used >= safeLimit || (safeTokenLimit > 0 && tokens >= safeTokenLimit)) ? 'limit_reached' : 'ready';
    if (status === 'ready') readyCount++; if (status === 'cooldown') cooldownCount++;
    return { id: p.id, name: p.name, model: p.model, tasks: p.tasks, is_custom: Boolean(p.isCustom), configured, status, used_today: used, tokens_today: tokens, safe_limit: safeLimit, daily_limit: p.dailyLimit, remaining, daily_token_limit: dailyTokenLimit, safe_token_limit: safeTokenLimit, remaining_tokens: remainingTokens, cooldown_remaining_sec: cooldownRemainingSec, last_error: st.last_error };
  });

  return jsonResponse({
    ok: true, date_utc: date, restricted: false, github_token_configured: Boolean(env.GITHUB_TOKEN && String(env.GITHUB_TOKEN).trim()),
    user_usage: { used_today: userUsedToday, daily_limit: auth.daily_limit, remaining: Math.max(0, auth.daily_limit - userUsedToday) },
    summary: { total_providers: providersStatus.length, ready_count: readyCount, cooldown_count: cooldownCount, total_requests_today: totalRequestsToday, total_requests_limit: totalRequestsLimit, total_requests_remaining: totalRequestsRemaining, total_tokens_today: totalTokensToday, total_tokens_limit: totalTokensLimit, total_tokens_remaining: totalTokensRemaining, reset_in_sec: resetInSec },
    routing, providers: providersStatus,
  });
}

async function handleResetCooldown(request, env) {
  const b = await request.json().catch(() => ({}));
  if (b.provider_id) { await clearProviderCooldown(env, String(b.provider_id)); return jsonResponse({ reset: true }); }
  await env.DB.prepare('UPDATE provider_state SET cooldown_until = 0, last_error = NULL, updated_at = ?').bind(Date.now()).run();
  return jsonResponse({ reset: true, scope: 'all' });
}

async function handleListModels(env) {
  const { providers } = await getRuntimeCatalog(env);
  return jsonResponse({
    object: 'list',
    data: [
      { id: 'auto', object: 'model', owned_by: 'gateway' }, { id: 'auto:chat', object: 'model', owned_by: 'gateway' },
      { id: 'auto:code', object: 'model', owned_by: 'gateway' }, { id: 'auto:vision', object: 'model', owned_by: 'gateway' },
      ...Object.values(providers).filter((p) => isProviderConfigured(p, env)).map((p) => ({ id: p.id, object: 'model', owned_by: p.name, upstream_model: p.model, tasks: p.tasks, is_custom: Boolean(p.isCustom) })),
    ],
  });
}

async function handleListProjects(env, auth) {
  const res = await env.DB.prepare(`
    SELECT p.id, p.name, p.created_at, p.updated_at, COUNT(m.id) AS message_count,
           g.owner AS gh_owner, g.repo AS gh_repo, g.branch AS gh_branch
    FROM projects p
    LEFT JOIN messages m ON m.project_id = p.id
    LEFT JOIN project_github g ON g.project_id = p.id
    WHERE COALESCE(p.owner_id, 'owner') = ?
    GROUP BY p.id ORDER BY p.updated_at DESC LIMIT 100
  `).bind(auth.id).all();
  return jsonResponse({ projects: res.results || [] });
}

async function handleCreateProject(request, env, auth) {
  const b = await request.json().catch(() => ({}));
  const name = String(b.name || 'مشروع جديد').trim().slice(0, 80);
  return jsonResponse({ id: await ensureProject(env, b.id || null, name, auth.id), name }, 201);
}

async function verifyProjectOwnership(projectId, env, auth) {
  const project = await env.DB.prepare('SELECT * FROM projects WHERE id = ?').bind(projectId).first();
  if (!project) return { error: jsonResponse({ error: { message: 'Project not found' } }, 404) };
  if ((project.owner_id || 'owner') !== auth.id && !auth.isAdmin) return { error: forbiddenResponse('لا تملك صلاحية الوصول إلى هذا المشروع.') };
  return { project };
}

async function handleRenameProject(projectId, request, env, auth) {
  const check = await verifyProjectOwnership(projectId, env, auth); if (check.error) return check.error;
  const name = String((await request.json().catch(() => ({}))).name || '').trim().slice(0, 80);
  if (!name) return jsonResponse({ error: { message: 'name is required' } }, 400);
  await env.DB.prepare('UPDATE projects SET name = ?, updated_at = ? WHERE id = ?').bind(name, Date.now(), projectId).run();
  return jsonResponse({ id: projectId, name });
}

async function handleGetProjectMessages(projectId, env, auth) {
  const check = await verifyProjectOwnership(projectId, env, auth); if (check.error) return check.error;
  const [msgsRes, ghLink] = await Promise.all([
    env.DB.prepare('SELECT m.id, m.role, m.content, m.media_id, m.provider, m.model, m.created_at, f.mime_type AS media_mime_type, f.file_type AS media_file_type, f.file_name AS media_file_name FROM messages m LEFT JOIN media_files f ON f.id = m.media_id WHERE m.project_id = ? ORDER BY m.id ASC').bind(projectId).all(),
    auth.isAdmin ? env.DB.prepare('SELECT project_id, owner, repo, branch, media_id, file_count, char_count, updated_at FROM project_github WHERE project_id = ?').bind(projectId).first() : Promise.resolve(null),
  ]);
  return jsonResponse({ project: check.project, messages: msgsRes.results || [], github_link: ghLink || null });
}

async function handleClearProjectMessages(projectId, env, auth) {
  const check = await verifyProjectOwnership(projectId, env, auth); if (check.error) return check.error;
  await env.DB.prepare('DELETE FROM messages WHERE project_id = ?').bind(projectId).run();
  await env.DB.prepare('UPDATE projects SET updated_at = ? WHERE id = ?').bind(Date.now(), projectId).run();
  return jsonResponse({ cleared: true, project_id: projectId });
}

async function handleDeleteProject(projectId, env, auth) {
  const check = await verifyProjectOwnership(projectId, env, auth); if (check.error) return check.error;
  const files = await env.DB.prepare('SELECT r2_key FROM media_files WHERE project_id = ?').bind(projectId).all();
  for (const f of files.results || []) await env.MEDIA.delete(f.r2_key).catch(() => {});
  await env.DB.batch([
    env.DB.prepare('DELETE FROM project_github WHERE project_id = ?').bind(projectId),
    env.DB.prepare('DELETE FROM messages WHERE project_id = ?').bind(projectId),
    env.DB.prepare('DELETE FROM media_files WHERE project_id = ?').bind(projectId),
    env.DB.prepare('DELETE FROM projects WHERE id = ?').bind(projectId),
  ]);
  return jsonResponse({ deleted: true, project_id: projectId });
}

// ============================================================================
// 11) دوال مساعدة للوسائط
// ============================================================================


// ============================================================================
// 12) الواجهة المدمجة الاحترافية (Pro v2.2 مع استيراد GitHub للمدير فقط)
// ============================================================================
