// @ts-nocheck
import { INDEX_HTML } from './ui.js';
import {
  corsHeaders, jsonResponse, forbiddenResponse,
} from './utils/helpers.js';
import { ensureExtraTables } from './services/db.js';
import {
  authenticateRequest, handleUserLogin, handleAuthMe,
  handleUserLogout, handleListUsers, handleCreateUser,
  handleUpdateUser, handleRevokeUserSessions, handleDeleteUser,
} from './services/auth.js';
import {
  handleGithubRepos, handleGithubTree, handleGithubImport,
  handleGithubSync, handleGithubUnlink, handleGithubPush,
} from './services/github.js';
import { handleChatCompletions } from './handlers/chat.js';
import {
  handleEnhancePrompt, handleImageGeneration,
  handleVideoGeneration, handleTTS,
} from './handlers/generation.js';
import {
  handleListSkills, handleSaveSkill, handleDeleteSkill,
  handleListCustomModels, handleCreateCustomModel,
  handleToggleCustomModel, handleDeleteCustomModel,
  handleListMedia, handleMediaUpload, handleMediaGet,
  handleMediaDelete, handleStatus, handleResetCooldown,
  handleListModels, handleListProjects, handleCreateProject,
  handleRenameProject, handleGetProjectMessages,
  handleClearProjectMessages, handleDeleteProject,
} from './handlers/resources.js';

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
        if (path === '/v1/github/push' && request.method === 'POST') return await handleGithubPush(request, env, auth);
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
