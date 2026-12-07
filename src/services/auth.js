// @ts-nocheck
import { GATEWAY_CONFIG, ADMIN_PERMISSIONS } from '../config/providers.js';
import {
  jsonResponse,
  timingSafeCompare,
  bytesToHex,
  hashPassword,
  verifyPassword,
  parsePermissions,
} from '../utils/helpers.js';
import { todayUTC } from './db.js';
export async function authenticateRequest(request, env, path) {
  const authHeader = request.headers.get('Authorization') || '';
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const headerKey = (request.headers.get('X-Gateway-Key') || '').trim();
  const url = new URL(request.url);
  const queryKey = path.startsWith('/v1/media/') ? (url.searchParams.get('key') || '').trim() : '';
  const provided = bearer || headerKey || queryKey;

  if (!provided) {
    return { error: jsonResponse({ error: { message: 'Unauthorized: valid GATEWAY_KEY or user session required.', type: 'auth_error' } }, 401) };
  }

  if (env.GATEWAY_KEY && timingSafeCompare(provided, env.GATEWAY_KEY)) {
    return {
      auth: {
        id: 'owner',
        username: 'owner',
        display_name: 'المالك (Admin)',
        role: 'admin',
        isAdmin: true,
        isOwnerKey: true,
        sessionToken: null,
        daily_limit: 999999,
        permissions: { ...ADMIN_PERMISSIONS },
      },
    };
  }

  if (provided.startsWith('utok_')) {
    const row = await env.DB.prepare(`
      SELECT s.token, s.expires_at, u.id, u.username, u.display_name, u.role, u.permissions, u.daily_limit, u.enabled
      FROM user_sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ?
    `)
      .bind(provided)
      .first();

    if (row && Number(row.enabled) === 1 && Number(row.expires_at) > Date.now()) {
      const isAdmin = row.role === 'admin';
      return {
        auth: {
          id: row.id,
          username: row.username,
          display_name: row.display_name,
          role: row.role,
          isAdmin,
          isOwnerKey: false,
          sessionToken: row.token,
          daily_limit: Math.max(1, Number(row.daily_limit || 50)),
          permissions: parsePermissions(row.permissions, isAdmin),
        },
      };
    }
  }

  return { error: jsonResponse({ error: { message: 'Unauthorized: invalid credentials or expired session.', type: 'auth_error' } }, 401) };
}

export async function getUserTodayUsage(env, userId) {
  const row = await env.DB.prepare('SELECT request_count FROM user_daily_usage WHERE user_id = ? AND usage_date = ?')
    .bind(userId, todayUTC())
    .first();
  return Number(row?.request_count || 0);
}

export async function incrementUserUsage(env, auth) {
  if (!auth || auth.isOwnerKey) return;
  await env.DB.prepare(`
    INSERT INTO user_daily_usage (user_id, usage_date, request_count, updated_at)
    VALUES (?, ?, 1, ?)
    ON CONFLICT(user_id, usage_date)
    DO UPDATE SET request_count = request_count + 1, updated_at = excluded.updated_at
  `)
    .bind(auth.id, todayUTC(), Date.now())
    .run();
}

export async function checkUserDailyQuota(env, auth) {
  if (!auth || auth.isAdmin) return null;
  const used = await getUserTodayUsage(env, auth.id);
  if (used >= auth.daily_limit) {
    return jsonResponse(
      { error: { message: `تجاوزت حدك اليومي المسموح (${used} / ${auth.daily_limit} طلب). يتجدد العدّاد تلقائياً غداً بتوقيت UTC.`, type: 'user_quota_exceeded' } },
      429
    );
  }
  return null;
}

export async function handleUserLogin(request, env) {
  const body = await request.json().catch(() => ({}));
  const username = String(body.username || '').trim().toLowerCase();
  const password = String(body.password || '');
  if (!username || !password) return jsonResponse({ error: { message: 'أدخل اسم المستخدم وكلمة المرور.' } }, 400);

  const user = await env.DB.prepare('SELECT * FROM users WHERE username = ?').bind(username).first();
  if (!user) return jsonResponse({ error: { message: 'اسم المستخدم أو كلمة المرور غير صحيحة.' } }, 401);
  if (Number(user.enabled) !== 1) return jsonResponse({ error: { message: 'هذا الحساب موقوف حالياً. تواصل مع المدير.' } }, 403);
  if (!(await verifyPassword(password, user.password_hash))) {
    return jsonResponse({ error: { message: 'اسم المستخدم أو كلمة المرور غير صحيحة.' } }, 401);
  }

  const now = Date.now();
  const token = `utok_${bytesToHex(crypto.getRandomValues(new Uint8Array(24)))}`;
  const expiresAt = now + GATEWAY_CONFIG.sessionTtlDays * 86400 * 1000;

  await env.DB.batch([
    env.DB.prepare('INSERT INTO user_sessions (token, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)').bind(token, user.id, expiresAt, now),
    env.DB.prepare('UPDATE users SET last_login_at = ? WHERE id = ?').bind(now, user.id),
    env.DB.prepare('DELETE FROM user_sessions WHERE expires_at < ?').bind(now),
  ]);

  const isAdmin = user.role === 'admin';
  const usedToday = await getUserTodayUsage(env, user.id);

  return jsonResponse({
    token,
    expires_at: expiresAt,
    user: {
      id: user.id, username: user.username, display_name: user.display_name, role: user.role,
      is_admin: isAdmin, daily_limit: Number(user.daily_limit || 50), used_today: usedToday,
      permissions: parsePermissions(user.permissions, isAdmin),
    },
  });
}

export async function handleAuthMe(auth, env) {
  const usedToday = auth.isOwnerKey ? 0 : await getUserTodayUsage(env, auth.id);
  return jsonResponse({
    user: {
      id: auth.id, username: auth.username, display_name: auth.display_name, role: auth.role,
      is_admin: auth.isAdmin, is_owner_key: auth.isOwnerKey, daily_limit: auth.daily_limit,
      used_today: usedToday, remaining_today: Math.max(0, auth.daily_limit - usedToday),
      permissions: auth.permissions,
    },
  });
}

export async function handleUserLogout(auth, env) {
  if (auth.sessionToken) await env.DB.prepare('DELETE FROM user_sessions WHERE token = ?').bind(auth.sessionToken).run();
  return jsonResponse({ logged_out: true });
}

export async function handleListUsers(env) {
  const date = todayUTC();
  const now = Date.now();
  const res = await env.DB.prepare(`
    SELECT u.id, u.username, u.display_name, u.role, u.permissions, u.daily_limit, u.enabled, u.created_at, u.last_login_at,
           COALESCE(d.request_count, 0) AS used_today,
           (SELECT COUNT(*) FROM user_sessions s WHERE s.user_id = u.id AND s.expires_at > ?) AS active_sessions
    FROM users u
    LEFT JOIN user_daily_usage d ON d.user_id = u.id AND d.usage_date = ?
    ORDER BY u.created_at DESC
  `)
    .bind(now, date)
    .all();

  return jsonResponse({
    users: (res.results || []).map((u) => {
      const isAdmin = u.role === 'admin';
      return {
        id: u.id, username: u.username, display_name: u.display_name, role: u.role,
        permissions: parsePermissions(u.permissions, isAdmin), daily_limit: Number(u.daily_limit || 50),
        used_today: Number(u.used_today || 0), active_sessions: Number(u.active_sessions || 0),
        enabled: Number(u.enabled) === 1, created_at: u.created_at, last_login_at: u.last_login_at,
      };
    }),
  });
}

export async function handleCreateUser(request, env) {
  const body = await request.json().catch(() => ({}));
  const username = String(body.username || '').trim().toLowerCase().replace(/[^a-z0-9_.-]/g, '');
  const displayName = String(body.display_name || username).trim().slice(0, 80);
  const password = String(body.password || '');
  const role = body.role === 'admin' ? 'admin' : 'user';
  const dailyLimit = Math.max(1, Number(body.daily_limit || 50));
  const permissions = parsePermissions(body.permissions, role === 'admin');

  if (!username || username.length < 3) return jsonResponse({ error: { message: 'اسم المستخدم 3 أحرف إنجليزية على الأقل.' } }, 400);
  if (password.length < 4) return jsonResponse({ error: { message: 'كلمة المرور 4 أحرف على الأقل.' } }, 400);
  if (await env.DB.prepare('SELECT id FROM users WHERE username = ?').bind(username).first()) {
    return jsonResponse({ error: { message: 'اسم المستخدم مستخدم مسبقاً.' } }, 409);
  }

  const id = `usr_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
  await env.DB.prepare(`
    INSERT INTO users (id, username, display_name, password_hash, role, permissions, daily_limit, enabled, created_at, last_login_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, 0)
  `)
    .bind(id, username, displayName, await hashPassword(password), role, JSON.stringify(permissions), dailyLimit, Date.now())
    .run();

  return jsonResponse({ created: true, id, username, display_name: displayName, role, permissions, daily_limit: dailyLimit }, 201);
}

export async function handleUpdateUser(userId, request, env) {
  const existing = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(userId).first();
  if (!existing) return jsonResponse({ error: { message: 'User not found' } }, 404);

  const body = await request.json().catch(() => ({}));
  const displayName = body.display_name ? String(body.display_name).trim().slice(0, 80) : existing.display_name;
  const role = body.role ? (body.role === 'admin' ? 'admin' : 'user') : existing.role;
  const dailyLimit = body.daily_limit != null ? Math.max(1, Number(body.daily_limit)) : Number(existing.daily_limit);
  const enabled = typeof body.enabled === 'boolean' ? (body.enabled ? 1 : 0) : Number(existing.enabled);
  const permissions = body.permissions ? parsePermissions(body.permissions, role === 'admin') : parsePermissions(existing.permissions, role === 'admin');

  let passHash = existing.password_hash;
  if (typeof body.password === 'string' && body.password.trim().length > 0) {
    if (body.password.trim().length < 4) return jsonResponse({ error: { message: 'كلمة المرور 4 أحرف على الأقل.' } }, 400);
    passHash = await hashPassword(body.password.trim());
  }

  await env.DB.prepare('UPDATE users SET display_name = ?, password_hash = ?, role = ?, permissions = ?, daily_limit = ?, enabled = ? WHERE id = ?')
    .bind(displayName, passHash, role, JSON.stringify(permissions), dailyLimit, enabled, userId)
    .run();
  if (enabled === 0) await env.DB.prepare('DELETE FROM user_sessions WHERE user_id = ?').bind(userId).run();

  return jsonResponse({ updated: true, id: userId, enabled: enabled === 1 });
}

export async function handleRevokeUserSessions(userId, env) {
  await env.DB.prepare('DELETE FROM user_sessions WHERE user_id = ?').bind(userId).run();
  return jsonResponse({ revoked: true, user_id: userId });
}

export async function handleDeleteUser(userId, env) {
  await env.DB.batch([
    env.DB.prepare('DELETE FROM user_sessions WHERE user_id = ?').bind(userId),
    env.DB.prepare('DELETE FROM user_daily_usage WHERE user_id = ?').bind(userId),
    env.DB.prepare('DELETE FROM users WHERE id = ?').bind(userId),
  ]);
  return jsonResponse({ deleted: true, user_id: userId });
}
