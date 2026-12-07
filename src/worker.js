import { INDEX_HTML } from './ui.js';

// @ts-nocheck
// ============================================================================
// 1) الإعدادات العامة، الحدود اليومية، قائمة المزوّدين، والتوجيه
// ============================================================================
const GATEWAY_CONFIG = {
  timeoutMs: 25_000,                // المهلة القصوى لأي مزوّد (25 ثانية)
  defaultCooldownSec: 60,           // مدة الإيقاف الافتراضية عند الخطأ (دقيقة)
  maxMessagesPerProject: 30,        // آخر 30 رسالة محفوظة لكل مشروع في D1
  dailyLimitStopRatio: 0.95,        // إيقاف المزوّد قبل بلوغ الحد بـ 5%
  maxUploadBytes: 15 * 1024 * 1024, // الحد الأقصى لحجم الملف المرفوع (15MB)
  sessionTtlDays: 7,                // مدة صلاحية جلسة المستخدم (7 أيام)
  githubMaxFilesPerImport: 28,      // حد آمن للبقاء ضمن 50 subrequest في الطبقة المجانية
  githubMaxTotalChars: 55_000,      // الحد الأقصى لسياق كود GitHub المحقون للنموذج
  githubMaxSingleFileChars: 18_000, // الحد الأقصى لحجم الملف الواحد عند الاستيراد
};

const DAILY_TOKEN_LIMITS = {
  groq_gpt_oss: 200_000,
  openrouter_nemotron: 100_000,
  nvidia_nemotron_lightning: 500_000,
  cf_chat: 250_000,
  cf_vision: 100_000,
  google_gemma4: 1_000_000,
  google_flash_lite: 1_000_000,
};

const DEFAULT_USER_PERMISSIONS = {
  chat: true,
  vision: true,
  image: false,
  video: false,
  tts: false,
  skills: true,
  manual_model: false,
  gallery: false,
  quota_view: false,
};

const ADMIN_PERMISSIONS = {
  chat: true,
  vision: true,
  image: true,
  video: true,
  tts: true,
  skills: true,
  manual_model: true,
  gallery: true,
  quota_view: true,
};

// الحسابات الأربعة الأولى Pro (أولوية أولى في Auto وحدود مرتفعة)، تليها الحسابات المجانية
const GEMINI_KEYS = [
  { suffix: '_6', label: 'SHAMIWOORK', secret: 'GEMINI_KEY_SHAMIWOORK', tier: 'pro',  dailyLimit: 10000, dailyTokenLimit: 10_000_000, ttsLimit: 1000 },
  { suffix: '_2', label: 'SHAMNETP',   secret: 'GEMINI_KEY_SHAMNETP',   tier: 'pro',  dailyLimit: 10000, dailyTokenLimit: 10_000_000, ttsLimit: 1000 },
  { suffix: '_3', label: 'BAYNANCISH', secret: 'GEMINI_KEY_BAYNANCISH', tier: 'pro',  dailyLimit: 10000, dailyTokenLimit: 10_000_000, ttsLimit: 1000 },
  { suffix: '_5', label: 'KLOKLOP6',   secret: 'GEMINI_KEY_KLOKLOP6',   tier: 'pro',  dailyLimit: 10000, dailyTokenLimit: 10_000_000, ttsLimit: 1000 },
  { suffix: '',   label: 'SHAMI313P',  secret: 'GEMINI_KEY_SHAMI313P',  tier: 'free', dailyLimit: 1500,  dailyTokenLimit: 1_000_000,  ttsLimit: 100  },
  { suffix: '_4', label: 'KLOKLOP8',   secret: 'GEMINI_KEY_KLOKLOP8',   tier: 'free', dailyLimit: 1500,  dailyTokenLimit: 1_000_000,  ttsLimit: 100  },
];

const BASE_PROVIDERS = {
  groq_gpt_oss: {
    id: 'groq_gpt_oss',
    name: 'Groq (gpt-oss-120b)',
    type: 'openai',
    endpoint: 'https://api.groq.com/openai/v1/chat/completions',
    model: 'openai/gpt-oss-120b',
    secretKey: 'GROQ_KEY',
    tasks: ['chat', 'code'],
    dailyLimit: 1000,
    dailyTokenLimit: DAILY_TOKEN_LIMITS.groq_gpt_oss,
  },
  openrouter_nemotron: {
    id: 'openrouter_nemotron',
    name: 'OpenRouter (Free Router)',
    type: 'openai',
    endpoint: 'https://openrouter.ai/api/v1/chat/completions',
    model: 'openrouter/free',
    secretKey: 'OPENROUTER_KEY',
    tasks: ['code', 'chat'],
    dailyLimit: 50,
    dailyTokenLimit: DAILY_TOKEN_LIMITS.openrouter_nemotron,
    extraHeaders: {
      'HTTP-Referer': 'https://aishami.devdrond-shami-shop.workers.dev',
      'X-Title': 'AI Shami Gateway Pro',
    },
  },
  nvidia_nemotron_lightning: {
    id: 'nvidia_nemotron_lightning',
    name: 'NVIDIA NIM (Nemotron Super 49B)',
    type: 'openai',
    endpoint: 'https://integrate.api.nvidia.com/v1/chat/completions',
    model: 'nvidia/llama-3.3-nemotron-super-49b-v1',
    secretKey: 'NVIDIA_KEY',
    tasks: ['chat', 'code'],
    dailyLimit: 1000,
    dailyTokenLimit: DAILY_TOKEN_LIMITS.nvidia_nemotron_lightning,
  },
  cf_chat: {
    id: 'cf_chat',
    name: 'Cloudflare Workers AI (Llama 3.3 70B)',
    type: 'cf_chat',
    model: '@cf/meta/llama-3.3-70b-instruct-fp8-fast',
    secretKey: null,
    tasks: ['chat', 'code'],
    dailyLimit: 500,
    dailyTokenLimit: DAILY_TOKEN_LIMITS.cf_chat,
  },
  cf_vision: {
    id: 'cf_vision',
    name: 'Cloudflare Workers AI (Vision 11B)',
    type: 'cf_vision',
    model: '@cf/meta/llama-3.2-11b-vision-instruct',
    secretKey: null,
    tasks: ['vision'],
    dailyLimit: 200,
    dailyTokenLimit: DAILY_TOKEN_LIMITS.cf_vision,
  },
  cf_flux: {
    id: 'cf_flux',
    name: 'Cloudflare Workers AI (FLUX.1 Schnell)',
    type: 'cf_flux',
    model: '@cf/black-forest-labs/flux-1-schnell',
    secretKey: null,
    tasks: ['image'],
    dailyLimit: 100,
    dailyTokenLimit: 0,
  },
  cf_sdxl_lightning: {
    id: 'cf_sdxl_lightning',
    name: 'Cloudflare Workers AI (SDXL Lightning)',
    type: 'cf_flux',
    model: '@cf/bytedance/stable-diffusion-xl-lightning',
    secretKey: null,
    tasks: ['image'],
    dailyLimit: 100,
    dailyTokenLimit: 0,
  },
  ltx_video_api: {
    id: 'ltx_video_api',
    name: 'LTX-Video (Direct API)',
    type: 'ltx_api',
    endpoint: 'https://api.ltx.video/v1/text-to-video',
    model: 'ltx-video',
    secretKey: 'LTX_API_KEY',
    tasks: ['video'],
    dailyLimit: 50,
    dailyTokenLimit: 0,
  },
  ltx_video_hf: {
    id: 'ltx_video_hf',
    name: 'LTX-Video (Hugging Face Free)',
    type: 'ltx_hf',
    endpoint: 'https://router.huggingface.co/hf-inference/models/Lightricks/LTX-Video',
    model: 'Lightricks/LTX-Video',
    secretKey: 'HF_API_KEY',
    tasks: ['video'],
    dailyLimit: 30,
    dailyTokenLimit: 0,
  },
};

for (const k of GEMINI_KEYS) {
  const tag = k.tier === 'pro' ? `${k.label} ★Pro` : k.label;
  const reqLimit = k.dailyLimit || 1500;
  const tokLimit = k.dailyTokenLimit ?? DAILY_TOKEN_LIMITS.google_gemma4;
  const ttsLimit = k.ttsLimit || 100;

  BASE_PROVIDERS[`google_gemma4${k.suffix}`] = {
    id: `google_gemma4${k.suffix}`,
    name: `Google Gemma 4 (${tag})`,
    type: 'openai',
    endpoint: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
    model: 'gemma-4-26b-a4b-it',
    secretKey: k.secret,
    tasks: ['chat', 'code'],
    dailyLimit: reqLimit,
    dailyTokenLimit: tokLimit,
    mergeSystemIntoUser: true,
  };
  BASE_PROVIDERS[`google_flash_lite${k.suffix}`] = {
    id: `google_flash_lite${k.suffix}`,
    name: `Google Flash-Lite Vision (${tag})`,
    type: 'openai',
    endpoint: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
    model: 'gemini-flash-lite-latest',
    secretKey: k.secret,
    tasks: ['vision', 'chat'],
    dailyLimit: reqLimit,
    dailyTokenLimit: tokLimit,
  };
  BASE_PROVIDERS[`google_tts${k.suffix}`] = {
    id: `google_tts${k.suffix}`,
    name: `Google Gemini TTS (${tag})`,
    type: 'google_tts',
    endpoint: 'https://generativelanguage.googleapis.com/v1beta/models',
    model: 'gemini-2.5-flash-preview-tts',
    secretKey: k.secret,
    tasks: ['tts'],
    dailyLimit: ttsLimit,
    dailyTokenLimit: 0,
  };
  if (k.tier === 'pro') {
    BASE_PROVIDERS[`google_nano_banana${k.suffix}`] = {
      id: `google_nano_banana${k.suffix}`,
      name: `Nano Banana 2.1 (${tag})`,
      type: 'google_image',
      endpoint: 'https://generativelanguage.googleapis.com/v1beta/models',
      model: 'gemini-nano-banana-2.1',
      secretKey: k.secret,
      tasks: ['image'],
      dailyLimit: 500,
      dailyTokenLimit: 0,
    };
    BASE_PROVIDERS[`google_nano_banana_pro${k.suffix}`] = {
      id: `google_nano_banana_pro${k.suffix}`,
      name: `Nano Banana Pro (${tag})`,
      type: 'google_image',
      endpoint: 'https://generativelanguage.googleapis.com/v1beta/models',
      model: 'gemini-3-pro-image',
      secretKey: k.secret,
      tasks: ['image'],
      dailyLimit: 300,
      dailyTokenLimit: 0,
    };
  }
}

const GEMMA4_IDS = GEMINI_KEYS.map((k) => `google_gemma4${k.suffix}`);
const FLASH_LITE_IDS = GEMINI_KEYS.map((k) => `google_flash_lite${k.suffix}`);
const TTS_IDS = GEMINI_KEYS.map((k) => `google_tts${k.suffix}`);
const NANO_BANANA_IDS = GEMINI_KEYS.filter((k) => k.tier === 'pro').map((k) => `google_nano_banana${k.suffix}`);
const NANO_BANANA_PRO_IDS = GEMINI_KEYS.filter((k) => k.tier === 'pro').map((k) => `google_nano_banana_pro${k.suffix}`);

const BASE_ROUTING = {
  image: ['cf_flux', 'cf_sdxl_lightning', ...NANO_BANANA_IDS],
  chat: [
    ...GEMMA4_IDS,
    'groq_gpt_oss',
    'nvidia_nemotron_lightning',
    'openrouter_nemotron',
    'cf_chat',
  ],
  code: [
    'openrouter_nemotron',
    'groq_gpt_oss',
    'nvidia_nemotron_lightning',
    ...GEMMA4_IDS,
    'cf_chat',
  ],
  vision: [...FLASH_LITE_IDS, 'cf_vision'],
  image: ['cf_flux', 'cf_sdxl_lightning'],
  video: ['ltx_video_api', 'ltx_video_hf'],
  tts: [...TTS_IDS],
};

const DEFAULT_SKILLS = [
  {
    slug: 'code',
    name: 'مهندس برمجيات محترف',
    description: 'كتابة وتصحيح أكواد نظيفة وجاهزة للإنتاج مع شرح مختصر.',
    system_prompt:
      'أنت مهندس برمجيات خبير. اكتب كوداً نظيفاً وآمناً وجاهزاً للتشغيل المباشر بدون اختصار أو TODO، واشرح نقاط التعديل بإيجاز ووضوح باللغة العربية.',
    preferred_model: 'auto:code',
    temperature: 0.3,
  },
  {
    slug: 'translate',
    name: 'مترجم احترافي ثنائي اللغة',
    description: 'ترجمة دقيقة وطبيعية بين العربية والإنجليزية مع الحفاظ على المصطلحات.',
    system_prompt:
      'أنت مترجم محترف. إذا كان النص بالإنجليزية ترجمه إلى عربية فصيحة سلسة، وإذا كان بالعربية ترجمه إلى إنجليزية احترافية طبيعية. حافظ على المصطلحات التقنية كما هي ولا تضف شروحات غير مطلوبة.',
    preferred_model: 'auto:chat',
    temperature: 0.4,
  },
  {
    slug: 'summarize',
    name: 'ملخّص ذكي للنصوص والملفات',
    description: 'تلخيص المقالات والملفات إلى نقاط عملية قابلة للتنفيذ.',
    system_prompt:
      'لخّص المحتوى المرفق أو النص المرسل إلى: 1) الفكرة الرئيسية في سطرين، 2) أهم النقاط في قائمة مختصرة، 3) خطوات عملية مقترحة.',
    preferred_model: 'auto:chat',
    temperature: 0.4,
  },
  {
    slug: 'artifact',
    name: 'مصمم واجهات HTML / Artifacts',
    description: 'إنشاء صفحات ويب وأدوات تفاعلية كاملة بملف HTML واحد للمعاينة الحية.',
    system_prompt:
      'أنشئ صفحة أو أداة ويب تفاعلية كاملة وجميلة داخل كتلة كود واحدة فقط بصيغة ```html تحتوي على HTML وCSS وJavaScript المدمجة بالكامل لتعمل فوراً في المعاينة الحية (Artifact) بدعم كامل للغة العربية RTL.',
    preferred_model: 'auto:code',
    temperature: 0.5,
  },
];

let extraTablesReady = false;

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
function corsHeaders(extra = {}) {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Gateway-Key, X-Project-Id',
    'Access-Control-Expose-Headers':
      'X-Gateway-Provider, X-Gateway-Model, X-Gateway-Skipped, X-Gateway-Latency-Ms, X-Gateway-Skill',
    ...extra,
  };
}

function jsonResponse(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: corsHeaders({ 'Content-Type': 'application/json; charset=utf-8', ...extraHeaders }),
  });
}

function forbiddenResponse(message) {
  return jsonResponse({ error: { message: message || 'Forbidden', type: 'permission_error' } }, 403);
}

function timingSafeCompare(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function bytesToHex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function hexToBytes(hex) {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}

async function hashPassword(password, saltHex) {
  const enc = new TextEncoder();
  const salt = saltHex ? hexToBytes(saltHex) : crypto.getRandomValues(new Uint8Array(16));
  const keyMaterial = await crypto.subtle.importKey('raw', enc.encode(String(password)), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' }, keyMaterial, 256);
  return `${bytesToHex(salt)}:${bytesToHex(new Uint8Array(bits))}`;
}

async function verifyPassword(password, storedHash) {
  const parts = String(storedHash || '').split(':');
  if (parts.length !== 2) return false;
  return timingSafeCompare(await hashPassword(password, parts[0]), storedHash);
}

function parsePermissions(raw, isAdmin) {
  if (isAdmin) return { ...ADMIN_PERMISSIONS };
  let parsed = {};
  if (typeof raw === 'string') {
    try { parsed = JSON.parse(raw); } catch {}
  } else if (raw && typeof raw === 'object') {
    parsed = raw;
  }
  const result = {};
  for (const key of Object.keys(DEFAULT_USER_PERMISSIONS)) {
    result[key] = typeof parsed[key] === 'boolean' ? parsed[key] : DEFAULT_USER_PERMISSIONS[key];
  }
  return result;
}

async function authenticateRequest(request, env, path) {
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

// ============================================================================
// 4) تهيئة الجداول الإضافية تلقائياً (بما فيها project_github)
// ============================================================================
async function ensureExtraTables(env) {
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

// ============================================================================
// 5) وحدة استيراد ومزامنة مشاريع GitHub (للمدير فقط)
// ============================================================================
const GITHUB_IGNORED_DIRS = new Set([
  '.git', 'node_modules', 'build', 'dist', '.dart_tool', '.venv', 'venv', 'env',
  '__pycache__', '.next', '.nuxt', '.svelte-kit', 'vendor', 'target', 'pods',
  '.gradle', '.idea', '.vscode', 'coverage', '.cache', 'out', 'bin', 'obj',
]);

const GITHUB_IGNORED_FILES = new Set([
  'package-lock.json', 'yarn.lock', 'pnpm-lock.yaml', 'pubspec.lock',
  'poetry.lock', 'composer.lock', 'cargo.lock', 'gemfile.lock', '.ds_store',
]);

const GITHUB_BINARY_EXTS = new Set([
  'png', 'jpg', 'jpeg', 'gif', 'webp', 'ico', 'bmp', 'tiff', 'psd', 'ai',
  'pdf', 'zip', 'tar', 'gz', 'rar', '7z', 'exe', 'dll', 'so', 'dylib', 'bin',
  'mp4', 'mov', 'avi', 'mkv', 'webm', 'mp3', 'wav', 'ogg', 'flac', 'm4a',
  'ttf', 'otf', 'woff', 'woff2', 'eot', 'pyc', 'pyo', 'class', 'jar', 'war',
  'apk', 'aab', 'ipa', 'db', 'sqlite', 'sqlite3', 'wasm', 'min.js', 'map',
]);

function githubHeaders(env, extra = {}) {
  const headers = {
    'User-Agent': 'AIShamiGateway/2.2 (+https://cloudflare.com)',
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    ...extra,
  };
  if (env.GITHUB_TOKEN && String(env.GITHUB_TOKEN).trim()) {
    headers.Authorization = `Bearer ${String(env.GITHUB_TOKEN).trim()}`;
  }
  return headers;
}

function parseGithubRepoInput(rawInput, explicitBranch) {
  let s = String(rawInput || '').trim();
  let branchFromUrl = '';
  if (!s) return null;

  s = s.replace(/\.git$/i, '').replace(/\/+$/, '');
  const fullUrlMatch = s.match(/^https?:\/\/(?:www\.)?github\.com\/([^/\s]+)\/([^/\s]+)(?:\/tree\/([^/\s]+))?/i);
  if (fullUrlMatch) {
    branchFromUrl = fullUrlMatch[3] || '';
    return { owner: fullUrlMatch[1], repo: fullUrlMatch[2], branch: explicitBranch || branchFromUrl || '' };
  }

  const shortMatch = s.match(/^([a-zA-Z0-9_.-]+)\/([a-zA-Z0-9_.-]+)$/);
  if (shortMatch) {
    return { owner: shortMatch[1], repo: shortMatch[2], branch: explicitBranch || '' };
  }
  return null;
}

function isAllowedCodeFile(filePath, sizeBytes) {
  if (!filePath || sizeBytes > 300_000) return false;
  const parts = filePath.split('/');
  for (let i = 0; i < parts.length - 1; i++) {
    if (GITHUB_IGNORED_DIRS.has(parts[i].toLowerCase())) return false;
  }
  const baseName = parts[parts.length - 1].toLowerCase();
  if (GITHUB_IGNORED_FILES.has(baseName)) return false;
  if (baseName.endsWith('.min.js') || baseName.endsWith('.min.css')) return false;

  const dotIdx = baseName.lastIndexOf('.');
  if (dotIdx !== -1) {
    const ext = baseName.slice(dotIdx + 1);
    if (GITHUB_BINARY_EXTS.has(ext)) return false;
  }
  return true;
}

function scoreFilePriority(filePath) {
  const lower = filePath.toLowerCase();
  const base = lower.split('/').pop();
  if (base === 'readme.md') return 100;
  if (['package.json', 'pubspec.yaml', 'wrangler.toml', 'requirements.txt', 'pyproject.toml', 'dockerfile', 'schema.sql'].includes(base)) return 95;
  if (['worker.js', 'index.js', 'index.ts', 'main.dart', 'main.py', 'app.py', 'app.js', 'app.tsx', 'server.js'].includes(base)) return 90;
  if (lower.startsWith('lib/') || lower.startsWith('src/') || lower.startsWith('app/')) return 70;
  if (/\.(js|ts|tsx|jsx|py|dart|sql|html|css|json|yaml|yml|toml|md|sh)$/.test(lower)) return 50;
  return 20;
}

async function handleGithubRepos(url, env) {
  const username = (url.searchParams.get('username') || '').trim();
  const hasToken = Boolean(env.GITHUB_TOKEN && String(env.GITHUB_TOKEN).trim());

  let apiUrl;
  if (username) {
    apiUrl = `https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=updated&per_page=60`;
  } else if (hasToken) {
    apiUrl = 'https://api.github.com/user/repos?sort=updated&per_page=60&affiliation=owner,collaborator';
  } else {
    return jsonResponse({
      has_token: false,
      repos: [],
      message: 'أضف GITHUB_TOKEN في Cloudflare Secrets لجلب مستودعاتك (بما فيها الخاصة)، أو أدخل اسم مستخدم أو رابط مستودع عام.',
    });
  }

  const res = await fetchWithTimeout(apiUrl, { headers: githubHeaders(env) }, 15_000);
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    return jsonResponse({ error: { message: `GitHub API (${res.status}): ${extractReadableError(errText, res.status)}` } }, res.status);
  }

  const rawRepos = await res.json();
  const repos = (Array.isArray(rawRepos) ? rawRepos : []).map((r) => ({
    full_name: r.full_name,
    owner: r.owner?.login || '',
    name: r.name,
    private: Boolean(r.private),
    default_branch: r.default_branch || 'main',
    language: r.language || '',
    description: r.description || '',
    size_kb: Number(r.size || 0),
    updated_at: r.updated_at || '',
  }));

  return jsonResponse({ has_token: hasToken, repos });
}

async function handleGithubTree(request, env) {
  const body = await request.json().catch(() => ({}));
  const parsed = parseGithubRepoInput(body.repo, (body.branch || '').trim());
  if (!parsed) {
    return jsonResponse({ error: { message: 'أدخل رابط مستودع GitHub صحيحاً أو بصيغة owner/repo.' } }, 400);
  }

  const repoRes = await fetchWithTimeout(
    `https://api.github.com/repos/${encodeURIComponent(parsed.owner)}/${encodeURIComponent(parsed.repo)}`,
    { headers: githubHeaders(env) },
    15_000
  );
  if (!repoRes.ok) {
    const errText = await repoRes.text().catch(() => '');
    const hint = repoRes.status === 404 && !env.GITHUB_TOKEN
      ? ' (إذا كان المستودع خاصاً، أضف GITHUB_TOKEN في Cloudflare Secrets)'
      : '';
    return jsonResponse(
      { error: { message: `تعذّر الوصول للمستودع (${repoRes.status}): ${extractReadableError(errText, repoRes.status)}${hint}` } },
      repoRes.status
    );
  }

  const repoMeta = await repoRes.json();
  const branch = parsed.branch || repoMeta.default_branch || 'main';

  const treeRes = await fetchWithTimeout(
    `https://api.github.com/repos/${encodeURIComponent(parsed.owner)}/${encodeURIComponent(parsed.repo)}/git/trees/${encodeURIComponent(branch)}?recursive=1`,
    { headers: githubHeaders(env) },
    15_000
  );
  if (!treeRes.ok) {
    const errText = await treeRes.text().catch(() => '');
    return jsonResponse({ error: { message: `تعذّر جلب شجرة الملفات للفرع ${branch}: ${extractReadableError(errText, treeRes.status)}` } }, treeRes.status);
  }

  const treeData = await treeRes.json();
  const allBlobs = (treeData.tree || []).filter((item) => item.type === 'blob');
  const files = allBlobs
    .filter((item) => isAllowedCodeFile(item.path, Number(item.size || 0)))
    .map((item) => ({
      path: item.path,
      size: Number(item.size || 0),
      priority: scoreFilePriority(item.path),
    }))
    .sort((a, b) => b.priority - a.priority || a.path.localeCompare(b.path));

  return jsonResponse({
    owner: parsed.owner,
    repo: parsed.repo,
    full_name: `${parsed.owner}/${parsed.repo}`,
    branch,
    default_branch: repoMeta.default_branch || 'main',
    description: repoMeta.description || '',
    is_private: Boolean(repoMeta.private),
    truncated: Boolean(treeData.truncated),
    total_blobs: allBlobs.length,
    files,
  });
}

async function buildAndStoreGithubBundle(env, { owner, repo, branch, paths, projectId }) {
  const cleanPaths = [...new Set((paths || []).map((p) => String(p).trim()).filter(Boolean))].slice(
    0,
    GATEWAY_CONFIG.githubMaxFilesPerImport
  );
  if (cleanPaths.length === 0) {
    throw Object.assign(new Error('اختر ملفاً واحداً على الأقل للاستيراد.'), { status: 400 });
  }

  const fetched = [];
  const skippedFiles = [];
  const batchSize = 6;

  for (let i = 0; i < cleanPaths.length; i += batchSize) {
    const batch = cleanPaths.slice(i, i + batchSize);
    const results = await Promise.all(
      batch.map(async (filePath) => {
        try {
          const encodedPath = filePath.split('/').map(encodeURIComponent).join('/');
          const apiUrl = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${encodedPath}?ref=${encodeURIComponent(branch)}`;
          const res = await fetchWithTimeout(
            apiUrl,
            { headers: githubHeaders(env, { Accept: 'application/vnd.github.raw+json' }) },
            15_000
          );
          if (!res.ok) {
            skippedFiles.push({ path: filePath, reason: `HTTP ${res.status}` });
            return null;
          }
          let content = await res.text();
          if (content.includes('\u0000')) {
            skippedFiles.push({ path: filePath, reason: 'binary_file' });
            return null;
          }
          let truncated = false;
          if (content.length > GATEWAY_CONFIG.githubMaxSingleFileChars) {
            content = content.slice(0, GATEWAY_CONFIG.githubMaxSingleFileChars) + '\n/* ... تم اقتطاع باقي الملف لكبر حجمه ... */';
            truncated = true;
          }
          return { path: filePath, content, truncated };
        } catch (err) {
          skippedFiles.push({ path: filePath, reason: err?.message || 'fetch_error' });
          return null;
        }
      })
    );
    for (const r of results) if (r) fetched.push(r);
  }

  if (fetched.length === 0) {
    throw Object.assign(new Error('تعذّر قراءة أي ملف نصي من الملفات المحددة.'), { status: 400 });
  }

  let bundle = `# GitHub Repository Context: ${owner}/${repo} (branch: ${branch})\n`;
  bundle += `Synced at: ${new Date().toISOString()}\n`;
  bundle += `Included Files (${fetched.length}):\n`;
  for (const f of fetched) bundle += `- ${f.path}\n`;
  bundle += `\n---\n\n`;

  for (const f of fetched) {
    const ext = f.path.includes('.') ? f.path.split('.').pop().toLowerCase() : '';
    const section = `## FILE: ${f.path}\n\`\`\`${ext}\n${f.content}\n\`\`\`\n\n`;
    if (bundle.length + section.length > GATEWAY_CONFIG.githubMaxTotalChars) {
      const remaining = GATEWAY_CONFIG.githubMaxTotalChars - bundle.length;
      if (remaining > 400) {
        bundle += section.slice(0, remaining) + '\n```\n*(تم الوصول للحد الأقصى لحجم سياق المشروع)*\n';
      }
      skippedFiles.push({ path: f.path, reason: 'context_char_limit_reached' });
      break;
    }
    bundle += section;
  }

  // حذف النسخة القديمة من R2 إذا كان المشروع مربوطاً مسبقاً
  const oldLink = await env.DB.prepare('SELECT media_id FROM project_github WHERE project_id = ?').bind(projectId).first();
  if (oldLink?.media_id) {
    const oldMeta = await env.DB.prepare('SELECT r2_key FROM media_files WHERE id = ?').bind(oldLink.media_id).first();
    if (oldMeta?.r2_key) await env.MEDIA.delete(oldMeta.r2_key).catch(() => {});
    await env.DB.prepare('DELETE FROM media_files WHERE id = ?').bind(oldLink.media_id).run();
  }

  const encoder = new TextEncoder();
  const bytes = encoder.encode(bundle);
  const stored = await storeMediaInR2(env, {
    bytes,
    mimeType: 'text/markdown',
    fileName: `github_${owner}_${repo}.md`,
    fileType: 'document',
    projectId,
    provider: `github:${owner}/${repo}`,
  });

  const now = Date.now();
  await env.DB.prepare(`
    INSERT INTO project_github (project_id, owner, repo, branch, paths_json, media_id, file_count, char_count, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(project_id) DO UPDATE SET
      owner = excluded.owner,
      repo = excluded.repo,
      branch = excluded.branch,
      paths_json = excluded.paths_json,
      media_id = excluded.media_id,
      file_count = excluded.file_count,
      char_count = excluded.char_count,
      updated_at = excluded.updated_at
  `)
    .bind(projectId, owner, repo, branch, JSON.stringify(cleanPaths), stored.id, fetched.length, bundle.length, now)
    .run();

  return {
    media_id: stored.id,
    file_name: `github_${owner}_${repo}.md`,
    imported_count: fetched.length,
    skipped_files: skippedFiles,
    char_count: bundle.length,
    estimated_tokens: Math.ceil(bundle.length / 4),
    github_link: {
      project_id: projectId,
      owner,
      repo,
      branch,
      media_id: stored.id,
      file_count: fetched.length,
      char_count: bundle.length,
      updated_at: now,
    },
  };
}

async function handleGithubImport(request, env, auth) {
  const body = await request.json().catch(() => ({}));
  const owner = String(body.owner || '').trim();
  const repo = String(body.repo || '').trim();
  const branch = String(body.branch || 'main').trim();
  const paths = Array.isArray(body.paths) ? body.paths : [];

  if (!owner || !repo || !paths.length) {
    return jsonResponse({ error: { message: 'owner, repo, and paths are required.' } }, 400);
  }

  const createNew = body.create_new_project !== false && !body.project_id;
  const projectName = String(body.project_name || `GitHub: ${owner}/${repo}`).slice(0, 80);
  const projectId = await ensureProject(env, createNew ? null : body.project_id, projectName, auth.id);

  try {
    const out = await buildAndStoreGithubBundle(env, { owner, repo, branch, paths, projectId });
    return jsonResponse({ ok: true, project_id: projectId, project_name: projectName, ...out }, 201);
  } catch (err) {
    return jsonResponse({ error: { message: err?.message || 'GitHub import failed' } }, err?.status || 500);
  }
}

async function handleGithubSync(projectId, env, auth) {
  const link = await env.DB.prepare('SELECT * FROM project_github WHERE project_id = ?').bind(projectId).first();
  if (!link) return jsonResponse({ error: { message: 'هذا المشروع غير مرتبط بمستودع GitHub.' } }, 404);

  let paths = [];
  try { paths = JSON.parse(link.paths_json || '[]'); } catch {}
  if (!paths.length) return jsonResponse({ error: { message: 'لا توجد قائمة ملفات محفوظة للمزامنة.' } }, 400);

  try {
    const out = await buildAndStoreGithubBundle(env, {
      owner: link.owner,
      repo: link.repo,
      branch: link.branch,
      paths,
      projectId,
    });
    return jsonResponse({ ok: true, synced: true, project_id: projectId, ...out });
  } catch (err) {
    return jsonResponse({ error: { message: err?.message || 'GitHub sync failed' } }, err?.status || 500);
  }
}

async function handleGithubUnlink(projectId, env) {
  const link = await env.DB.prepare('SELECT media_id FROM project_github WHERE project_id = ?').bind(projectId).first();
  if (link?.media_id) {
    const meta = await env.DB.prepare('SELECT r2_key FROM media_files WHERE id = ?').bind(link.media_id).first();
    if (meta?.r2_key) await env.MEDIA.delete(meta.r2_key).catch(() => {});
    await env.DB.prepare('DELETE FROM media_files WHERE id = ?').bind(link.media_id).run();
  }
  await env.DB.prepare('DELETE FROM project_github WHERE project_id = ?').bind(projectId).run();
  return jsonResponse({ unlinked: true, project_id: projectId });
}

// ============================================================================
// 6) حصص المستخدمين وإدارة الحسابات
// ============================================================================
async function getUserTodayUsage(env, userId) {
  const row = await env.DB.prepare('SELECT request_count FROM user_daily_usage WHERE user_id = ? AND usage_date = ?')
    .bind(userId, todayUTC())
    .first();
  return Number(row?.request_count || 0);
}

async function incrementUserUsage(env, auth) {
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

async function checkUserDailyQuota(env, auth) {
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

async function handleUserLogin(request, env) {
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

async function handleAuthMe(auth, env) {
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

async function handleUserLogout(auth, env) {
  if (auth.sessionToken) await env.DB.prepare('DELETE FROM user_sessions WHERE token = ?').bind(auth.sessionToken).run();
  return jsonResponse({ logged_out: true });
}

async function handleListUsers(env) {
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

async function handleCreateUser(request, env) {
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

async function handleUpdateUser(userId, request, env) {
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

async function handleRevokeUserSessions(userId, env) {
  await env.DB.prepare('DELETE FROM user_sessions WHERE user_id = ?').bind(userId).run();
  return jsonResponse({ revoked: true, user_id: userId });
}

async function handleDeleteUser(userId, env) {
  await env.DB.batch([
    env.DB.prepare('DELETE FROM user_sessions WHERE user_id = ?').bind(userId),
    env.DB.prepare('DELETE FROM user_daily_usage WHERE user_id = ?').bind(userId),
    env.DB.prepare('DELETE FROM users WHERE id = ?').bind(userId),
  ]);
  return jsonResponse({ deleted: true, user_id: userId });
}

// ============================================================================
// 7) الكتالوج الموحّد، D1، البلوجنز، والتوجيه
// ============================================================================
async function getRuntimeCatalog(env) {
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

function getApiKeyForProvider(provider, env) { return provider.inlineApiKey || (provider.secretKey ? env[provider.secretKey] : null); }
function isProviderConfigured(provider, env) {
  if (provider.inlineApiKey) return String(provider.inlineApiKey).trim().length > 0;
  if (provider.secretKey === null) return Boolean(env.AI);
  return Boolean(env[provider.secretKey] && String(env[provider.secretKey]).trim().length > 0);
}
function todayUTC() { return new Date().toISOString().slice(0, 10); }
function safeLimitFor(provider) { return Math.max(1, Math.floor(provider.dailyLimit * GATEWAY_CONFIG.dailyLimitStopRatio)); }
function dailyTokenLimitFor(provider) {
  if (typeof provider.dailyTokenLimit === 'number') return provider.dailyTokenLimit;
  if (provider.id.startsWith('google_gemma4')) return DAILY_TOKEN_LIMITS.google_gemma4;
  if (provider.id.startsWith('google_flash_lite')) return DAILY_TOKEN_LIMITS.google_flash_lite;
  return DAILY_TOKEN_LIMITS[provider.id] || 0;
}
function safeTokenLimitFor(provider) {
  const limit = dailyTokenLimitFor(provider);
  return limit > 0 ? Math.max(1, Math.floor(limit * GATEWAY_CONFIG.dailyLimitStopRatio)) : 0;
}

async function getProviderStatesAndUsage(env) {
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

async function incrementUsage(env, providerId, tokens = 0) {
  await env.DB.prepare(`
    INSERT INTO daily_usage (provider_id, usage_date, request_count, token_count, updated_at)
    VALUES (?, ?, 1, ?, ?)
    ON CONFLICT(provider_id, usage_date)
    DO UPDATE SET request_count = request_count + 1, token_count = token_count + excluded.token_count, updated_at = excluded.updated_at
  `).bind(providerId, todayUTC(), tokens, Date.now()).run();
}

async function setProviderState(env, providerId, cooldownUntil, reason) {
  await env.DB.prepare(`
    INSERT INTO provider_state (provider_id, cooldown_until, last_error, updated_at)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(provider_id) DO UPDATE SET cooldown_until = excluded.cooldown_until, last_error = excluded.last_error, updated_at = excluded.updated_at
  `).bind(providerId, cooldownUntil, reason ? String(reason).slice(0, 300) : null, Date.now()).run();
}
async function setProviderCooldown(env, providerId, retryAfterSec, reason) {
  const until = Date.now() + Math.max(5, Math.ceil(retryAfterSec || GATEWAY_CONFIG.defaultCooldownSec)) * 1000;
  await setProviderState(env, providerId, until, reason);
  return until;
}
async function clearProviderCooldown(env, providerId) { await setProviderState(env, providerId, 0, null); }

async function ensureProject(env, projectId, fallbackName, ownerId = 'owner') {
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

async function loadLastMessages(env, projectId) {
  const res = await env.DB.prepare('SELECT id, role, content, media_id, provider, model, created_at FROM messages WHERE project_id = ? ORDER BY id DESC LIMIT ?')
    .bind(projectId, GATEWAY_CONFIG.maxMessagesPerProject).all();
  return (res.results || []).reverse();
}

async function saveMessageAndPrune(env, { projectId, role, content, mediaId = null, provider = null, model = null }) {
  await env.DB.prepare('INSERT INTO messages (project_id, role, content, media_id, provider, model, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .bind(projectId, role, content, mediaId, provider, model, Date.now()).run();
  await env.DB.prepare('DELETE FROM messages WHERE project_id = ? AND id NOT IN (SELECT id FROM messages WHERE project_id = ? ORDER BY id DESC LIMIT ?)')
    .bind(projectId, projectId, GATEWAY_CONFIG.maxMessagesPerProject).run();
}

async function storeMediaInR2(env, { bytes, mimeType, fileName, fileType, projectId = null, provider = null }) {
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

function isSafePublicUrl(rawUrl) {
  try {
    const u = new URL(rawUrl);
    if (!['http:', 'https:'].includes(u.protocol)) return false;
    const h = u.hostname.toLowerCase();
    if (h === 'localhost' || h.endsWith('.local') || h.startsWith('127.') || h.startsWith('10.') || h.startsWith('192.168.') || h.startsWith('169.254.') || /^172\.(1[6-9]|2\d|3[0-1])\./.test(h)) return false;
    return true;
  } catch { return false; }
}

function stripHtmlToText(html) {
  return String(html || '').replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/gi, ' ').replace(/&amp;/gi, '&').replace(/&lt;/gi, '<').replace(/&gt;/gi, '>').replace(/&quot;/gi, '"').replace(/\s+/g, ' ').trim();
}

async function runPlugins({ plugins, userText }) {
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

function parseRetryAfter(headerValue) {
  if (!headerValue) return GATEWAY_CONFIG.defaultCooldownSec;
  const sec = Number(headerValue);
  if (!Number.isNaN(sec) && sec > 0) return Math.ceil(sec);
  const ms = Date.parse(headerValue);
  if (!Number.isNaN(ms)) { const diff = Math.ceil((ms - Date.now()) / 1000); return diff > 0 ? diff : GATEWAY_CONFIG.defaultCooldownSec; }
  return GATEWAY_CONFIG.defaultCooldownSec;
}
function shouldTriggerCooldown(status, err) { return Boolean((err && (err.name === 'AbortError' || err.isTimeout)) || status === 429 || status === 402 || (typeof status === 'number' && status >= 500)); }
function extractReadableError(rawText, status) {
  if (!rawText) return `HTTP ${status}`;
  try {
    const parsed = JSON.parse(rawText);
    const msg = parsed?.error?.message || parsed?.message || parsed?.detail || (Array.isArray(parsed) && parsed[0]?.error?.message);
    if (msg) return String(msg).slice(0, 180);
  } catch {}
  return String(rawText).replace(/\s+/g, ' ').slice(0, 180);
}
async function fetchWithTimeout(url, options = {}, timeoutMs = GATEWAY_CONFIG.timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try { return await fetch(url, { ...options, signal: controller.signal }); }
  catch (err) { if (err?.name === 'AbortError') { const e = new Error(`Request timed out after ${timeoutMs}ms`); e.isTimeout = true; e.name = 'AbortError'; throw e; } throw err; }
  finally { clearTimeout(timer); }
}
async function runWithTimeout(promise, timeoutMs = GATEWAY_CONFIG.timeoutMs) {
  let timer;
  const timeoutPromise = new Promise((_, reject) => { timer = setTimeout(() => { const e = new Error(`Workers AI timed out after ${timeoutMs}ms`); e.isTimeout = true; e.name = 'AbortError'; reject(e); }, timeoutMs); });
  try { return await Promise.race([promise, timeoutPromise]); } finally { clearTimeout(timer); }
}

async function executeWithFallback(env, providersMap, candidateIds, executor) {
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
function arrayBufferToBase64(buffer) {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}
function base64ToUint8Array(base64) {
  const binary = atob(base64.includes(',') ? base64.split(',')[1] : base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}
function detectImageMime(bytes) {
  if (bytes.length >= 4 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return 'image/png';
  if (bytes.length >= 4 && bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46) return 'image/webp';
  return 'image/jpeg';
}
function guessExtension(mimeType, fileName) {
  if (fileName && fileName.includes('.')) { const ext = fileName.split('.').pop().toLowerCase().replace(/[^a-z0-9]/g, ''); if (ext) return ext; }
  return { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'video/mp4': 'mp4', 'audio/wav': 'wav', 'audio/mpeg': 'mp3', 'application/pdf': 'pdf', 'text/plain': 'txt', 'text/markdown': 'md', 'application/json': 'json' }[mimeType] || 'bin';
}
function pcmToWav(pcmBytes, sampleRate = 24000, numChannels = 1, bitsPerSample = 16) {
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8, blockAlign = (numChannels * bitsPerSample) / 8, dataSize = pcmBytes.byteLength;
  const buffer = new ArrayBuffer(44 + dataSize), view = new DataView(buffer);
  const w = (o, s) => { for (let i = 0; i < s.length; i++) view.setUint8(o + i, s.charCodeAt(i)); };
  w(0, 'RIFF'); view.setUint32(4, 36 + dataSize, true); w(8, 'WAVE'); w(12, 'fmt '); view.setUint32(16, 16, true); view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true); view.setUint32(24, sampleRate, true); view.setUint32(28, byteRate, true); view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true); w(36, 'data'); view.setUint32(40, dataSize, true);
  new Uint8Array(buffer, 44).set(pcmBytes);
  return new Uint8Array(buffer);
}

// ============================================================================
// 12) الواجهة المدمجة الاحترافية (Pro v2.2 مع استيراد GitHub للمدير فقط)
// ============================================================================
