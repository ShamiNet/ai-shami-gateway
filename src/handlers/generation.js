// @ts-nocheck
import {
  NANO_BANANA_IDS, NANO_BANANA_PRO_IDS,
} from '../config/providers.js';
import {
  jsonResponse, base64ToUint8Array, detectImageMime, pcmToWav,
} from '../utils/helpers.js';
import {
  getRuntimeCatalog, getApiKeyForProvider, ensureProject,
  saveMessageAndPrune, storeMediaInR2, parseRetryAfter,
  extractReadableError, fetchWithTimeout, runWithTimeout,
  executeWithFallback,
} from '../services/db.js';
import {
  checkUserDailyQuota, incrementUserUsage,
} from '../services/auth.js';
import {
  normalizeMessagesForProvider, callOpenAICompatible,
  callCloudflareChat,
} from './chat.js';

export async function handleEnhancePrompt(request, env, auth) {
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
export async function preparePromptForFlux(prompt, env, providers, routing) {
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

export async function handleImageGeneration(request, env, auth) {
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



export async function handleVideoGeneration(request, env, auth) {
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

export async function handleTTS(request, env, auth) {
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
