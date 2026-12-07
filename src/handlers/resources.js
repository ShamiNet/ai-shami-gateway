// @ts-nocheck
import { GATEWAY_CONFIG } from '../config/providers.js';
import {
  corsHeaders, jsonResponse, forbiddenResponse,
} from '../utils/helpers.js';
import {
  getRuntimeCatalog, isProviderConfigured, safeLimitFor,
  dailyTokenLimitFor, safeTokenLimitFor, getProviderStatesAndUsage,
  clearProviderCooldown, ensureProject, storeMediaInR2,
  isSafePublicUrl,
} from '../services/db.js';
import { getUserTodayUsage } from '../services/auth.js';

export async function handleListSkills(env, auth) {
  if (!auth.permissions.skills && !auth.isAdmin) return jsonResponse({ skills: [] });
  return jsonResponse({ skills: (await env.DB.prepare('SELECT * FROM skills ORDER BY updated_at DESC').all()).results || [] });
}
export async function handleSaveSkill(request, env) {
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
export async function handleDeleteSkill(slugOrId, env) { await env.DB.prepare('DELETE FROM skills WHERE id = ? OR slug = ?').bind(slugOrId, slugOrId).run(); return jsonResponse({ deleted: true }); }

export function maskKey(k) { const s = String(k || ''); return s.length <= 8 ? '****' : `${s.slice(0, 4)}...${s.slice(-4)}`; }
export async function handleListCustomModels(env) {
  const rows = (await env.DB.prepare('SELECT * FROM custom_models ORDER BY created_at DESC').all()).results || [];
  return jsonResponse({ custom_models: rows.map((r) => ({ id: r.id, name: r.name, endpoint: r.endpoint, model: r.model, api_key_masked: maskKey(r.api_key), tasks: r.tasks, daily_limit: r.daily_limit, daily_token_limit: r.daily_token_limit, include_in_auto: Number(r.include_in_auto) === 1, enabled: Number(r.enabled) === 1 })) });
}
export async function handleCreateCustomModel(request, env) {
  const b = await request.json().catch(() => ({}));
  const name = String(b.name || '').trim().slice(0, 80), endpoint = String(b.endpoint || '').trim(), model = String(b.model || '').trim(), apiKey = String(b.api_key || '').trim();
  if (!name || !endpoint || !model || !apiKey) return jsonResponse({ error: { message: 'name, endpoint, model, and api_key are required' } }, 400);
  if (!isSafePublicUrl(endpoint)) return jsonResponse({ error: { message: 'endpoint must be a valid public URL' } }, 400);
  const id = `cm_${crypto.randomUUID().replace(/-/g, '').slice(0, 10)}`;
  await env.DB.prepare('INSERT INTO custom_models (id, name, endpoint, model, api_key, tasks, daily_limit, daily_token_limit, include_in_auto, enabled, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)')
    .bind(id, name, endpoint, model, apiKey, String(b.tasks || 'chat,code').trim(), Math.max(1, Number(b.daily_limit || 500)), Math.max(0, Number(b.daily_token_limit || 250000)), b.include_in_auto === false ? 0 : 1, Date.now()).run();
  return jsonResponse({ created: true, id, name, model }, 201);
}
export async function handleToggleCustomModel(id, request, env) { const b = await request.json().catch(() => ({})); await env.DB.prepare('UPDATE custom_models SET enabled = ? WHERE id = ?').bind(b.enabled ? 1 : 0, id).run(); return jsonResponse({ updated: true, id }); }
export async function handleDeleteCustomModel(id, env) { await env.DB.prepare('DELETE FROM custom_models WHERE id = ?').bind(id).run(); return jsonResponse({ deleted: true, id }); }

export async function handleListMedia(url, env) {
  const ft = url.searchParams.get('type'), lim = Math.min(100, Math.max(1, Number(url.searchParams.get('limit') || 60)));
  const res = ft && ['image', 'video', 'audio', 'document'].includes(ft)
    ? await env.DB.prepare('SELECT id, project_id, r2_key, file_name, mime_type, file_type, size_bytes, provider, created_at FROM media_files WHERE file_type = ? ORDER BY created_at DESC LIMIT ?').bind(ft, lim).all()
    : await env.DB.prepare('SELECT id, project_id, r2_key, file_name, mime_type, file_type, size_bytes, provider, created_at FROM media_files ORDER BY created_at DESC LIMIT ?').bind(lim).all();
  return jsonResponse({ media: res.results || [] });
}
export async function handleMediaUpload(request, env, auth) {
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
export async function handleMediaGet(mediaId, env) {
  const meta = await env.DB.prepare('SELECT * FROM media_files WHERE id = ?').bind(mediaId).first();
  if (!meta) return jsonResponse({ error: { message: 'Media not found' } }, 404);
  const obj = await env.MEDIA.get(meta.r2_key);
  if (!obj) return jsonResponse({ error: { message: 'Object missing in R2' } }, 404);
  return new Response(obj.body, { status: 200, headers: corsHeaders({ 'Content-Type': meta.mime_type || 'application/octet-stream', 'Cache-Control': 'public, max-age=3600', 'Content-Disposition': `inline; filename="${(meta.file_name || mediaId).replace(/"/g, '')}"` }) });
}
export async function handleMediaDelete(mediaId, env) {
  const meta = await env.DB.prepare('SELECT * FROM media_files WHERE id = ?').bind(mediaId).first();
  if (!meta) return jsonResponse({ error: { message: 'Media not found' } }, 404);
  await env.MEDIA.delete(meta.r2_key).catch(() => {});
  await env.DB.prepare('DELETE FROM media_files WHERE id = ?').bind(mediaId).run();
  return jsonResponse({ deleted: true, media_id: mediaId });
}

export async function handleStatus(auth, env) {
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

export async function handleResetCooldown(request, env) {
  const b = await request.json().catch(() => ({}));
  if (b.provider_id) { await clearProviderCooldown(env, String(b.provider_id)); return jsonResponse({ reset: true }); }
  await env.DB.prepare('UPDATE provider_state SET cooldown_until = 0, last_error = NULL, updated_at = ?').bind(Date.now()).run();
  return jsonResponse({ reset: true, scope: 'all' });
}

export async function handleListModels(env) {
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

export async function handleListProjects(env, auth) {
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

export async function handleCreateProject(request, env, auth) {
  const b = await request.json().catch(() => ({}));
  const name = String(b.name || 'مشروع جديد').trim().slice(0, 80);
  return jsonResponse({ id: await ensureProject(env, b.id || null, name, auth.id), name }, 201);
}

export async function verifyProjectOwnership(projectId, env, auth) {
  const project = await env.DB.prepare('SELECT * FROM projects WHERE id = ?').bind(projectId).first();
  if (!project) return { error: jsonResponse({ error: { message: 'Project not found' } }, 404) };
  if ((project.owner_id || 'owner') !== auth.id && !auth.isAdmin) return { error: forbiddenResponse('لا تملك صلاحية الوصول إلى هذا المشروع.') };
  return { project };
}

export async function handleRenameProject(projectId, request, env, auth) {
  const check = await verifyProjectOwnership(projectId, env, auth); if (check.error) return check.error;
  const name = String((await request.json().catch(() => ({}))).name || '').trim().slice(0, 80);
  if (!name) return jsonResponse({ error: { message: 'name is required' } }, 400);
  await env.DB.prepare('UPDATE projects SET name = ?, updated_at = ? WHERE id = ?').bind(name, Date.now(), projectId).run();
  return jsonResponse({ id: projectId, name });
}

export async function handleGetProjectMessages(projectId, env, auth) {
  const check = await verifyProjectOwnership(projectId, env, auth); if (check.error) return check.error;
  const [msgsRes, ghLink] = await Promise.all([
    env.DB.prepare('SELECT m.id, m.role, m.content, m.media_id, m.provider, m.model, m.created_at, f.mime_type AS media_mime_type, f.file_type AS media_file_type, f.file_name AS media_file_name FROM messages m LEFT JOIN media_files f ON f.id = m.media_id WHERE m.project_id = ? ORDER BY m.id ASC').bind(projectId).all(),
    auth.isAdmin ? env.DB.prepare('SELECT project_id, owner, repo, branch, media_id, file_count, char_count, updated_at FROM project_github WHERE project_id = ?').bind(projectId).first() : Promise.resolve(null),
  ]);
  return jsonResponse({ project: check.project, messages: msgsRes.results || [], github_link: ghLink || null });
}

export async function handleClearProjectMessages(projectId, env, auth) {
  const check = await verifyProjectOwnership(projectId, env, auth); if (check.error) return check.error;
  await env.DB.prepare('DELETE FROM messages WHERE project_id = ?').bind(projectId).run();
  await env.DB.prepare('UPDATE projects SET updated_at = ? WHERE id = ?').bind(Date.now(), projectId).run();
  return jsonResponse({ cleared: true, project_id: projectId });
}

export async function handleDeleteProject(projectId, env, auth) {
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
