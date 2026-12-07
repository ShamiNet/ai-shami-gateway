// @ts-nocheck
import {
  GATEWAY_CONFIG,
  DAILY_TOKEN_LIMITS,
  BASE_PROVIDERS,
  BASE_ROUTING,
  DEFAULT_SKILLS,
} from '../config/providers.js';
import { guessExtension } from '../utils/helpers.js';

let extraTablesReady = false;
export async function ensureExtraTables(env) {
  if (extraTablesReady) return;
  await env.DB.batch([
    env.DB.prepare(`
      CREATE TABLE IF NOT EXISTS skills (
        id TEXT PRIMARY KEY, slug TEXT NOT NULL UNIQUE, name TEXT NOT NULL,
        description TEXT, system_prompt TEXT NOT NULL, preferred_model TEXT DEFAULT 'auto',
        temperature REAL DEFAULT 0.7, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
      )
    `),
    env.DB.prepare(`
      CREATE TABLE IF NOT EXISTS custom_models (
        id TEXT PRIMARY KEY, name TEXT NOT NULL, endpoint TEXT NOT NULL, model TEXT NOT NULL,
        api_key TEXT NOT NULL, tasks TEXT NOT NULL DEFAULT 'chat,code', daily_limit INTEGER NOT NULL DEFAULT 500,
        daily_token_limit INTEGER NOT NULL DEFAULT 250000, include_in_auto INTEGER NOT NULL DEFAULT 1,
        enabled INTEGER NOT NULL DEFAULT 1, created_at INTEGER NOT NULL
      )
    `),
    env.DB.prepare(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY, username TEXT NOT NULL UNIQUE, display_name TEXT NOT NULL,
        password_hash TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'user', permissions TEXT NOT NULL,
        daily_limit INTEGER NOT NULL DEFAULT 50, enabled INTEGER NOT NULL DEFAULT 1,
        created_at INTEGER NOT NULL, last_login_at INTEGER NOT NULL DEFAULT 0
      )
    `),
    env.DB.prepare(`
      CREATE TABLE IF NOT EXISTS user_sessions (
        token TEXT PRIMARY KEY, user_id TEXT NOT NULL, expires_at INTEGER NOT NULL, created_at INTEGER NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `),
    env.DB.prepare(`
      CREATE TABLE IF NOT EXISTS user_daily_usage (
        user_id TEXT NOT NULL, usage_date TEXT NOT NULL, request_count INTEGER NOT NULL DEFAULT 0,
        updated_at INTEGER NOT NULL, PRIMARY KEY (user_id, usage_date)
      )
    `),
    env.DB.prepare(`
      CREATE TABLE IF NOT EXISTS project_github (
        project_id TEXT PRIMARY KEY,
        owner TEXT NOT NULL,
        repo TEXT NOT NULL,
        branch TEXT NOT NULL,
        paths_json TEXT NOT NULL,
        media_id TEXT NOT NULL,
        file_count INTEGER NOT NULL DEFAULT 0,
        char_count INTEGER NOT NULL DEFAULT 0,
        updated_at INTEGER NOT NULL
      )
    `),
  ]);

  try {
    await env.DB.prepare("ALTER TABLE projects ADD COLUMN owner_id TEXT DEFAULT 'owner'").run();
  } catch {}

  const countRow = await env.DB.prepare('SELECT COUNT(*) AS cnt FROM skills').first();
  if (!countRow || Number(countRow.cnt) === 0) {
    const now = Date.now();
    await env.DB.batch(
      DEFAULT_SKILLS.map((s) =>
        env.DB.prepare(`
          INSERT OR IGNORE INTO skills (id, slug, name, description, system_prompt, preferred_model, temperature, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).bind(`sk_${s.slug}`, s.slug, s.name, s.description, s.system_prompt, s.preferred_model, s.temperature, now, now)
      )
    );
  }

  extraTablesReady = true;
}

export async function getRuntimeCatalog(env) {
  const providers = { ...BASE_PROVIDERS };
  const routing = {
    chat: [...BASE_ROUTING.chat],
    code: [...BASE_ROUTING.code],
    vision: [...BASE_ROUTING.vision],
    image: [...BASE_ROUTING.image],
    video: [...BASE_ROUTING.video],
    tts: [...BASE_ROUTING.tts],
  };

  const res = await env.DB.prepare('SELECT * FROM custom_models WHERE enabled = 1 ORDER BY created_at DESC').all();
  for (const row of res.results || []) {
    const tasks = String(row.tasks || 'chat').split(',').map((t) => t.trim()).filter((t) => ['chat', 'code', 'vision'].includes(t));
    const finalTasks = tasks.length ? tasks : ['chat'];
    providers[row.id] = {
      id: row.id, name: `${row.name} [Custom]`, type: 'openai', endpoint: row.endpoint, model: row.model,
      secretKey: null, inlineApiKey: row.api_key, isCustom: true, tasks: finalTasks,
      dailyLimit: Math.max(1, Number(row.daily_limit || 500)), dailyTokenLimit: Math.max(0, Number(row.daily_token_limit || 0)),
    };
    if (Number(row.include_in_auto) === 1) {
      for (const t of finalTasks) if (routing[t] && !routing[t].includes(row.id)) routing[t].push(row.id);
    }
  }
  return { providers, routing };
}

export function getApiKeyForProvider(provider, env) { return provider.inlineApiKey || (provider.secretKey ? env[provider.secretKey] : null); }
export function isProviderConfigured(provider, env) {
  if (provider.inlineApiKey) return String(provider.inlineApiKey).trim().length > 0;
  if (provider.secretKey === null) return Boolean(env.AI);
  return Boolean(env[provider.secretKey] && String(env[provider.secretKey]).trim().length > 0);
}
export function todayUTC() { return new Date().toISOString().slice(0, 10); }
export function safeLimitFor(provider) { return Math.max(1, Math.floor(provider.dailyLimit * GATEWAY_CONFIG.dailyLimitStopRatio)); }
export function dailyTokenLimitFor(provider) {
  if (typeof provider.dailyTokenLimit === 'number') return provider.dailyTokenLimit;
  if (provider.id.startsWith('google_gemma4')) return DAILY_TOKEN_LIMITS.google_gemma4;
  if (provider.id.startsWith('google_flash_lite')) return DAILY_TOKEN_LIMITS.google_flash_lite;
  return DAILY_TOKEN_LIMITS[provider.id] || 0;
}
export function safeTokenLimitFor(provider) {
  const limit = dailyTokenLimitFor(provider);
  return limit > 0 ? Math.max(1, Math.floor(limit * GATEWAY_CONFIG.dailyLimitStopRatio)) : 0;
}

export async function getProviderStatesAndUsage(env) {
  const date = todayUTC();
  const [usageRes, stateRes] = await Promise.all([
    env.DB.prepare('SELECT provider_id, request_count, token_count FROM daily_usage WHERE usage_date = ?').bind(date).all(),
    env.DB.prepare('SELECT provider_id, cooldown_until, last_error FROM provider_state').all(),
  ]);
  const usageMap = {};
  for (const row of usageRes.results || []) usageMap[row.provider_id] = { request_count: Number(row.request_count || 0), token_count: Number(row.token_count || 0) };
  const stateMap = {};
  for (const row of stateRes.results || []) stateMap[row.provider_id] = { cooldown_until: Number(row.cooldown_until || 0), last_error: row.last_error || null };
  return { date, usageMap, stateMap };
}

export async function incrementUsage(env, providerId, tokens = 0) {
  await env.DB.prepare(`
    INSERT INTO daily_usage (provider_id, usage_date, request_count, token_count, updated_at)
    VALUES (?, ?, 1, ?, ?)
    ON CONFLICT(provider_id, usage_date)
    DO UPDATE SET request_count = request_count + 1, token_count = token_count + excluded.token_count, updated_at = excluded.updated_at
  `).bind(providerId, todayUTC(), tokens, Date.now()).run();
}

export async function setProviderState(env, providerId, cooldownUntil, reason) {
  await env.DB.prepare(`
    INSERT INTO provider_state (provider_id, cooldown_until, last_error, updated_at)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(provider_id) DO UPDATE SET cooldown_until = excluded.cooldown_until, last_error = excluded.last_error, updated_at = excluded.updated_at
  `).bind(providerId, cooldownUntil, reason ? String(reason).slice(0, 300) : null, Date.now()).run();
}
export async function setProviderCooldown(env, providerId, retryAfterSec, reason) {
  const until = Date.now() + Math.max(5, Math.ceil(retryAfterSec || GATEWAY_CONFIG.defaultCooldownSec)) * 1000;
  await setProviderState(env, providerId, until, reason);
  return until;
}
export async function clearProviderCooldown(env, providerId) { await setProviderState(env, providerId, 0, null); }

export async function ensureProject(env, projectId, fallbackName, ownerId = 'owner') {
  const now = Date.now();
  let id = projectId && String(projectId).trim() ? String(projectId).trim().slice(0, 64) : `proj_${crypto.randomUUID().slice(0, 10)}`;
  const existing = await env.DB.prepare('SELECT id, name, owner_id FROM projects WHERE id = ?').bind(id).first();
  if (existing) {
    if ((existing.owner_id || 'owner') !== ownerId && ownerId !== 'owner') {
      id = `proj_${crypto.randomUUID().slice(0, 10)}`;
    } else {
      await env.DB.prepare('UPDATE projects SET updated_at = ? WHERE id = ?').bind(now, id).run();
      return id;
    }
  }
  const title = (fallbackName || 'مشروع جديد').replace(/\s+/g, ' ').trim().slice(0, 80) || 'مشروع جديد';
  await env.DB.prepare('INSERT INTO projects (id, name, owner_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?)').bind(id, title, ownerId, now, now).run();
  return id;
}

export async function loadLastMessages(env, projectId) {
  const res = await env.DB.prepare('SELECT id, role, content, media_id, provider, model, created_at FROM messages WHERE project_id = ? ORDER BY id DESC LIMIT ?')
    .bind(projectId, GATEWAY_CONFIG.maxMessagesPerProject).all();
  return (res.results || []).reverse();
}

export async function saveMessageAndPrune(env, { projectId, role, content, mediaId = null, provider = null, model = null }) {
  await env.DB.prepare('INSERT INTO messages (project_id, role, content, media_id, provider, model, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .bind(projectId, role, content, mediaId, provider, model, Date.now()).run();
  await env.DB.prepare('DELETE FROM messages WHERE project_id = ? AND id NOT IN (SELECT id FROM messages WHERE project_id = ? ORDER BY id DESC LIMIT ?)')
    .bind(projectId, projectId, GATEWAY_CONFIG.maxMessagesPerProject).run();
}

export async function storeMediaInR2(env, { bytes, mimeType, fileName, fileType, projectId = null, provider = null }) {
  const id = `med_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
  const safeExt = guessExtension(mimeType, fileName);
  const r2Key = `${fileType}s/${todayUTC()}/${id}.${safeExt}`;

  await env.MEDIA.put(r2Key, bytes, {
    httpMetadata: { contentType: mimeType },
    customMetadata: { media_id: id, project_id: projectId || '', provider: provider || '', original_name: fileName || `${id}.${safeExt}` },
  });

  const sizeBytes = bytes instanceof ArrayBuffer ? bytes.byteLength : bytes.byteLength || bytes.length || 0;
  await env.DB.prepare('INSERT INTO media_files (id, project_id, r2_key, file_name, mime_type, file_type, size_bytes, provider, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(id, projectId, r2Key, fileName || `${id}.${safeExt}`, mimeType, fileType, sizeBytes, provider, Date.now()).run();

  return { id, r2Key, mimeType, fileType, sizeBytes, url: `/v1/media/${id}` };
}

export function isSafePublicUrl(rawUrl) {
  try {
    const u = new URL(rawUrl);
    if (!['http:', 'https:'].includes(u.protocol)) return false;
    const h = u.hostname.toLowerCase();
    if (h === 'localhost' || h.endsWith('.local') || h.startsWith('127.') || h.startsWith('10.') || h.startsWith('192.168.') || h.startsWith('169.254.') || /^172\.(1[6-9]|2\d|3[0-1])\./.test(h)) return false;
    return true;
  } catch { return false; }
}

export function stripHtmlToText(html) {
  return String(html || '').replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/gi, ' ').replace(/&amp;/gi, '&').replace(/&lt;/gi, '<').replace(/&gt;/gi, '>').replace(/&quot;/gi, '"').replace(/\s+/g, ' ').trim();
}

export async function runPlugins({ plugins, userText }) {
  const extraSystemInstructions = [], extraUserContext = [], usedPlugins = [];
  if (!plugins || typeof plugins !== 'object') return { extraSystemInstructions, extraUserContext, usedPlugins };

  if (plugins.live_time) {
    extraSystemInstructions.push(`التاريخ والوقت الحالي الدقيق (UTC) هو: ${new Date().toISOString()}.`);
    usedPlugins.push('live_time');
  }
  if (plugins.json_mode) {
    extraSystemInstructions.push('أجب بصيغة JSON صالحة ونقية فقط بدون أي نص خارج JSON.');
    usedPlugins.push('json_mode');
  }
  if (plugins.web_reader && userText) {
    const matches = String(userText).match(/https?:\/\/[^\s<>"')]+/g) || [];
    const uniqueUrls = [...new Set(matches.map((u) => u.replace(/\.git$/i, '')))]
      .filter(isSafePublicUrl)
      .slice(0, 2);

    for (const targetUrl of uniqueUrls) {
      try {
        const res = await fetchWithTimeout(targetUrl, { method: 'GET', headers: { 'User-Agent': 'AIShamiGatewayBot/2.2' } }, 8_000);
        if (!res.ok) continue;
        const ct = res.headers.get('content-type') || '';
        const rawText = await res.text();
        const cleaned = ct.includes('html') ? stripHtmlToText(rawText) : rawText.trim();
        if (cleaned) {
          extraUserContext.push(`--- محتوى الرابط (${targetUrl}) ---\n${cleaned.slice(0, 8000)}\n--- نهاية الرابط ---`);
          if (!usedPlugins.includes('web_reader')) usedPlugins.push('web_reader');
        }
      } catch {}
    }
  }
  return { extraSystemInstructions, extraUserContext, usedPlugins };
}

export function parseRetryAfter(headerValue) {
  if (!headerValue) return GATEWAY_CONFIG.defaultCooldownSec;
  const sec = Number(headerValue);
  if (!Number.isNaN(sec) && sec > 0) return Math.ceil(sec);
  const ms = Date.parse(headerValue);
  if (!Number.isNaN(ms)) { const diff = Math.ceil((ms - Date.now()) / 1000); return diff > 0 ? diff : GATEWAY_CONFIG.defaultCooldownSec; }
  return GATEWAY_CONFIG.defaultCooldownSec;
}
export function shouldTriggerCooldown(status, err) { return Boolean((err && (err.name === 'AbortError' || err.isTimeout)) || status === 429 || status === 402 || (typeof status === 'number' && status >= 500)); }
export function extractReadableError(rawText, status) {
  if (!rawText) return `HTTP ${status}`;
  try {
    const parsed = JSON.parse(rawText);
    const msg = parsed?.error?.message || parsed?.message || parsed?.detail || (Array.isArray(parsed) && parsed[0]?.error?.message);
    if (msg) return String(msg).slice(0, 180);
  } catch {}
  return String(rawText).replace(/\s+/g, ' ').slice(0, 180);
}
export async function fetchWithTimeout(url, options = {}, timeoutMs = GATEWAY_CONFIG.timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try { return await fetch(url, { ...options, signal: controller.signal }); }
  catch (err) { if (err?.name === 'AbortError') { const e = new Error(`Request timed out after ${timeoutMs}ms`); e.isTimeout = true; e.name = 'AbortError'; throw e; } throw err; }
  finally { clearTimeout(timer); }
}
export async function runWithTimeout(promise, timeoutMs = GATEWAY_CONFIG.timeoutMs) {
  let timer;
  const timeoutPromise = new Promise((_, reject) => { timer = setTimeout(() => { const e = new Error(`Workers AI timed out after ${timeoutMs}ms`); e.isTimeout = true; e.name = 'AbortError'; reject(e); }, timeoutMs); });
  try { return await Promise.race([promise, timeoutPromise]); } finally { clearTimeout(timer); }
}

export async function executeWithFallback(env, providersMap, candidateIds, executor) {
  const { usageMap, stateMap } = await getProviderStatesAndUsage(env);
  const skipped = [];
  const now = Date.now();

  for (const providerId of candidateIds) {
    const provider = providersMap[providerId];
    if (!provider) { skipped.push({ provider: providerId, model: null, reason: 'unknown_provider' }); continue; }
    if (!isProviderConfigured(provider, env)) { skipped.push({ provider: provider.id, model: provider.model, reason: 'missing_secret' }); continue; }
    const state = stateMap[provider.id];
    if (state && state.cooldown_until > now) { skipped.push({ provider: provider.id, model: provider.model, reason: `cooldown (${Math.ceil((state.cooldown_until - now) / 1000)}s)` }); continue; }
    const used = usageMap[provider.id]?.request_count || 0;
    const usedTokens = usageMap[provider.id]?.token_count || 0;
    const safeLimit = safeLimitFor(provider);
    if (used >= safeLimit) { skipped.push({ provider: provider.id, model: provider.model, reason: `daily_limit (${used}/${safeLimit})` }); continue; }
    const safeTokLimit = safeTokenLimitFor(provider);
    if (safeTokLimit > 0 && usedTokens >= safeTokLimit) { skipped.push({ provider: provider.id, model: provider.model, reason: `token_limit (${usedTokens}/${safeTokLimit})` }); continue; }

    const startedAt = Date.now();
    try {
      const result = await executor(provider);
      const latencyMs = Date.now() - startedAt;
      await Promise.all([incrementUsage(env, provider.id, result.tokens || 0), state && (state.cooldown_until > 0 || state.last_error) ? clearProviderCooldown(env, provider.id) : Promise.resolve()]);
      return { provider, result, skipped, latencyMs };
    } catch (err) {
      const status = err?.status || null;
      const reason = err?.isTimeout ? `timeout_>${GATEWAY_CONFIG.timeoutMs / 1000}s` : status ? `http_${status}: ${(err.message || '').slice(0, 140)}` : `error: ${(err?.message || 'unknown').slice(0, 140)}`;
      if (shouldTriggerCooldown(status, err)) await setProviderCooldown(env, provider.id, err?.retryAfterSec || GATEWAY_CONFIG.defaultCooldownSec, reason);
      else await setProviderState(env, provider.id, 0, reason);
      skipped.push({ provider: provider.id, model: provider.model, reason });
    }
  }
  return { provider: null, result: null, skipped, latencyMs: 0 };
}
