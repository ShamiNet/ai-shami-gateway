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
const INDEX_HTML = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>AI Shami Gateway Pro v2.2</title>
  <style>
    :root {
      --bg: #070b14; --bg-grad: radial-gradient(circle at top right, #111c36 0%, #070b14 55%);
      --panel: #0f172a; --panel-2: #162036; --border: #23304c;
      --text: #f1f5f9; --muted: #94a3b8; --accent: #38bdf8; --accent-2: #6366f1;
      --ok: #22c55e; --warn: #f59e0b; --err: #ef4444; --radius: 12px;
    }
    * { box-sizing: border-box; font-family: system-ui, -apple-system, "Segoe UI", Tahoma, sans-serif; }
    body { margin: 0; background: var(--bg-grad); color: var(--text); display: grid; grid-template-columns: 340px 1fr; height: 100vh; overflow: hidden; }
    ::-webkit-scrollbar { width: 6px; height: 6px; }
    ::-webkit-scrollbar-thumb { background: #293856; border-radius: 99px; }

    aside { background: rgba(15, 23, 42, 0.95); border-left: 1px solid var(--border); display: flex; flex-direction: column; overflow: hidden; padding: 14px; gap: 10px; backdrop-filter: blur(12px); z-index: 40; }
    .brand { display: flex; align-items: center; justify-content: space-between; gap: 6px; padding-bottom: 10px; border-bottom: 1px solid var(--border); }
    .brand-title { font-size: 15.5px; font-weight: 800; background: linear-gradient(90deg, var(--accent), #a78bfa); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
    .toolbar-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(60px, 1fr)); gap: 5px; }
    .stats-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; cursor: pointer; }
    .stat-box { background: var(--panel-2); border: 1px solid var(--border); border-radius: 10px; padding: 8px 6px; text-align: center; }
    .stat-num { font-size: 15px; font-weight: 800; color: var(--accent); }
    .stat-lbl { font-size: 10px; color: var(--muted); margin-top: 2px; }

    .side-scroll { flex: 1; overflow-y: auto; display: flex; flex-direction: column; gap: 11px; padding-left: 2px; }
    .card { background: rgba(22, 32, 54, 0.65); border: 1px solid var(--border); border-radius: var(--radius); padding: 10px; display: flex; flex-direction: column; gap: 8px; }
    .card h3 { margin: 0; font-size: 13px; color: var(--accent); display: flex; justify-content: space-between; align-items: center; gap: 6px; }

    input, select, textarea, button { background: #0b1222; color: var(--text); border: 1px solid var(--border); border-radius: 9px; padding: 8px 10px; font-size: 13px; outline: none; transition: border-color .15s, opacity .15s; }
    input:focus, select:focus, textarea:focus { border-color: var(--accent); }
    button { cursor: pointer; background: linear-gradient(135deg, #0284c7, #4f46e5); border: none; font-weight: 600; }
    button:hover { opacity: 0.92; }
    button:disabled { opacity: 0.45; cursor: not-allowed; }
    button.secondary { background: #1e293b; border: 1px solid var(--border); color: var(--text); }
    button.ghost { background: transparent; border: 1px solid transparent; color: var(--muted); padding: 4px 7px; font-size: 12px; }
    button.ghost:hover { background: #1e293b; color: var(--text); }
    button.danger { background: rgba(185, 28, 28, 0.22); border: 1px solid rgba(239, 68, 68, 0.4); color: #fca5a5; padding: 4px 8px; font-size: 11px; }
    button.xs { padding: 5px 8px; font-size: 11px; border-radius: 7px; }
    button.pill-toggle { background: #0b1222; border: 1px solid var(--border); color: var(--muted); padding: 4px 9px; border-radius: 99px; font-size: 11.5px; font-weight: 600; }
    button.pill-toggle.on { background: rgba(56, 189, 248, 0.18); border-color: var(--accent); color: #bae6fd; }

    .row { display: flex; gap: 6px; align-items: center; }
    .small { font-size: 11px; color: var(--muted); }
    .hidden { display: none !important; }

    .project-item { display: flex; justify-content: space-between; align-items: center; gap: 6px; padding: 8px 9px; border-radius: 9px; cursor: pointer; border: 1px solid transparent; background: rgba(11, 18, 34, 0.5); }
    .project-item:hover { background: #111c34; border-color: var(--border); }
    .project-item.active { background: rgba(56, 189, 248, 0.12); border-color: var(--accent); }
    .project-name { font-size: 13px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 175px; }

    .provider-row { font-size: 12px; padding: 8px; border-radius: 9px; background: rgba(11, 18, 34, 0.65); border: 1px solid rgba(35, 48, 76, 0.7); }
    .badge { padding: 2px 7px; border-radius: 99px; font-size: 10px; font-weight: 700; white-space: nowrap; }
    .b-ready { background: rgba(34, 197, 94, 0.16); color: #4ade80; }
    .b-cooldown { background: rgba(245, 158, 11, 0.18); color: #fbbf24; }
    .b-missing_secret { background: rgba(148, 163, 184, 0.15); color: var(--muted); }
    .b-limit_reached { background: rgba(239, 68, 68, 0.18); color: #f87171; }
    .b-admin { background: rgba(167, 139, 250, 0.22); color: #ddd6fe; }
    .bar { height: 5px; background: #1e293b; border-radius: 99px; overflow: hidden; margin-top: 5px; }
    .bar > div { height: 100%; background: linear-gradient(90deg, var(--accent), var(--accent-2)); transition: width .3s; }
    .err-line { font-size: 10px; color: #fca5a5; margin-top: 4px; word-break: break-word; line-height: 1.4; }

    main { display: flex; flex-direction: column; height: 100vh; overflow: hidden; position: relative; }
    header { padding: 10px 14px; border-bottom: 1px solid var(--border); display: flex; flex-wrap: wrap; gap: 8px; align-items: center; background: rgba(15, 23, 42, 0.9); backdrop-filter: blur(10px); }
    .mobile-btn { display: none; }
    .tabs { display: flex; gap: 5px; flex-wrap: wrap; }
    .tab { background: #0b1222; border: 1px solid var(--border); color: var(--muted); padding: 6px 11px; border-radius: 9px; cursor: pointer; font-size: 12px; font-weight: 600; }
    .tab.active { background: linear-gradient(135deg, #0284c7, #4f46e5); color: #fff; border-color: transparent; }

    .settings-drawer { display: none; padding: 10px 14px; background: #0c1426; border-bottom: 1px solid var(--border); gap: 10px; flex-wrap: wrap; align-items: center; }
    .settings-drawer.open { display: flex; }

    #messages { flex: 1; overflow-y: auto; padding: 18px 20px; display: flex; flex-direction: column; gap: 14px; }
    .empty-state { margin: auto; text-align: center; max-width: 520px; padding: 26px; border: 1px dashed var(--border); border-radius: 16px; background: rgba(15, 23, 42, 0.5); }
    .empty-state h2 { margin: 0 0 8px; font-size: 18px; color: var(--accent); }
    .quick-prompts { display: flex; flex-wrap: wrap; gap: 6px; justify-content: center; margin-top: 14px; }
    .chip { background: #162036; border: 1px solid var(--border); color: var(--text); padding: 6px 10px; border-radius: 99px; font-size: 12px; cursor: pointer; }
    .chip:hover { border-color: var(--accent); }

    .msg { max-width: 85%; padding: 13px 16px; border-radius: 14px; line-height: 1.7; word-break: break-word; font-size: 14px; animation: fadeUp .18s ease-out; }
    @keyframes fadeUp { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }
    .msg.user { align-self: flex-start; background: linear-gradient(135deg, #1d4ed8, #312e81); border-bottom-right-radius: 4px; }
    .msg.assistant { align-self: flex-end; background: var(--panel); border: 1px solid var(--border); border-bottom-left-radius: 4px; }
    .msg-body code.inline { background: rgba(56, 189, 248, 0.14); color: #7dd3fc; padding: 1px 6px; border-radius: 5px; font-family: ui-monospace, Consolas, monospace; font-size: 12.5px; }
    .code-wrap { margin: 10px 0; border-radius: 10px; overflow: hidden; border: 1px solid var(--border); background: #050912; direction: ltr; text-align: left; }
    .code-head { display: flex; justify-content: space-between; align-items: center; gap: 6px; padding: 6px 10px; background: #111a2e; border-bottom: 1px solid var(--border); font-size: 11px; color: var(--muted); }
    .code-wrap pre { margin: 0; padding: 12px; overflow-x: auto; font-size: 12.5px; line-height: 1.55; }
    .code-wrap code { font-family: ui-monospace, Consolas, monospace; color: #e2e8f0; }

    .meta { font-size: 11px; color: var(--muted); margin-top: 10px; border-top: 1px solid rgba(35, 48, 76, 0.8); padding-top: 7px; display: flex; flex-wrap: wrap; gap: 8px; align-items: center; justify-content: space-between; }
    .meta-tags { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
    .meta-pill { background: #162036; border: 1px solid var(--border); padding: 2px 7px; border-radius: 6px; }
    .meta-pill.skill-pill { border-color: rgba(167, 139, 250, 0.5); color: #ddd6fe; }
    .skipped-box { width: 100%; font-size: 10.5px; color: #fcd34d; margin-top: 3px; }
    img.preview, video.preview { max-width: 100%; width: 380px; border-radius: 10px; margin-top: 8px; display: block; border: 1px solid var(--border); }
    audio.preview { width: 100%; max-width: 380px; margin-top: 8px; }

    #galleryView, #usersView, #githubView { display: none; flex: 1; overflow-y: auto; padding: 18px 20px; }
    .gallery-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 14px; margin-top: 12px; }
    .media-card { background: var(--panel); border: 1px solid var(--border); border-radius: 12px; overflow: hidden; display: flex; flex-direction: column; }
    .media-thumb { height: 160px; background: #070b14; display: flex; align-items: center; justify-content: center; overflow: hidden; }
    .media-thumb img, .media-thumb video { width: 100%; height: 100%; object-fit: cover; }
    .media-info { padding: 10px; display: flex; flex-direction: column; gap: 6px; }

    /* GitHub View */
    .gh-grid { display: grid; grid-template-columns: 360px 1fr; gap: 14px; align-items: start; }
    .gh-repo-item { padding: 9px 10px; border-radius: 9px; border: 1px solid var(--border); background: #0b1222; cursor: pointer; display: flex; flex-direction: column; gap: 3px; }
    .gh-repo-item:hover { border-color: var(--accent); background: #101b33; }
    .gh-file-list { max-height: 360px; overflow-y: auto; border: 1px solid var(--border); border-radius: 10px; background: #0b1222; padding: 6px; display: flex; flex-direction: column; gap: 4px; direction: ltr; text-align: left; }
    .gh-file-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 5px 8px; border-radius: 7px; font-size: 12px; font-family: ui-monospace, Consolas, monospace; cursor: pointer; }
    .gh-file-row:hover { background: #162036; }
    .gh-context-bar { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; background: rgba(99, 102, 241, 0.14); border: 1px solid rgba(129, 140, 248, 0.45); border-radius: 10px; padding: 7px 11px; font-size: 12px; }

    .perms-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(175px, 1fr)); gap: 8px; margin-top: 4px; }
    .perm-item { display: flex; align-items: center; gap: 7px; background: #0b1222; border: 1px solid var(--border); border-radius: 8px; padding: 7px 10px; font-size: 12px; cursor: pointer; }
    .perm-item input { margin: 0; width: 15px; height: 15px; accent-color: var(--accent); }
    .perm-tag { display: inline-block; background: rgba(56, 189, 248, 0.12); border: 1px solid rgba(56, 189, 248, 0.3); color: #bae6fd; padding: 2px 6px; border-radius: 6px; font-size: 10px; margin: 2px; }

    .composer { padding: 11px 16px; border-top: 1px solid var(--border); background: rgba(15, 23, 42, 0.94); display: flex; flex-direction: column; gap: 8px; }
    .composer.dragover { outline: 2px dashed var(--accent); background: rgba(56, 189, 248, 0.08); }
    .attach-chip { display: inline-flex; align-items: center; gap: 6px; background: rgba(56, 189, 248, 0.14); border: 1px solid rgba(56, 189, 248, 0.4); padding: 4px 10px; border-radius: 99px; font-size: 12px; color: #bae6fd; }
    textarea#promptInput { resize: none; min-height: 46px; max-height: 160px; line-height: 1.5; }

    .overlay { position: fixed; inset: 0; background: rgba(7, 11, 20, 0.92); display: none; align-items: center; justify-content: center; z-index: 999; padding: 16px; backdrop-filter: blur(6px); }
    .overlay.open { display: flex; }
    .modal-box { width: 100%; max-width: 680px; background: var(--panel); border: 1px solid var(--border); border-radius: 16px; padding: 20px; display: flex; flex-direction: column; gap: 12px; max-height: 92vh; overflow-y: auto; }
    .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
    .grid-3 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 8px; }
    .list-item-card { background: #0b1222; border: 1px solid var(--border); border-radius: 10px; padding: 10px; display: flex; justify-content: space-between; align-items: flex-start; gap: 10px; flex-wrap: wrap; }
    table.q-table { width: 100%; border-collapse: collapse; font-size: 12px; text-align: right; }
    table.q-table th { padding: 9px 10px; background: #162036; color: var(--muted); border-bottom: 1px solid var(--border); }
    table.q-table td { padding: 9px 10px; border-bottom: 1px solid rgba(35, 48, 76, 0.6); vertical-align: top; }

    #toastWrap { position: fixed; bottom: 18px; left: 18px; z-index: 1200; display: flex; flex-direction: column; gap: 8px; pointer-events: none; }
    .toast { background: #162036; border: 1px solid var(--accent); color: var(--text); padding: 9px 14px; border-radius: 10px; font-size: 12.5px; box-shadow: 0 8px 24px rgba(0,0,0,0.45); }
    .toast.err { border-color: var(--err); color: #fecaca; }

    @media (max-width: 980px) {
      .gh-grid { grid-template-columns: 1fr; }
    }
    @media (max-width: 900px) {
      body { grid-template-columns: 1fr; }
      .mobile-btn { display: inline-flex; }
      .grid-2, .grid-3 { grid-template-columns: 1fr; }
      aside { position: fixed; top: 0; right: 0; bottom: 0; width: 88%; max-width: 345px; transform: translateX(105%); transition: transform .22s ease; }
      aside.open { transform: translateX(0); box-shadow: -10px 0 35px rgba(0,0,0,0.65); }
    }
  </style>
</head>
<body>
  <!-- نافذة تسجيل الدخول -->
  <div id="authOverlay" class="overlay open">
    <div class="modal-box" style="max-width:410px">
      <div class="brand-title" style="font-size:19px">AI Shami Gateway Pro</div>
      <div class="tabs" style="width:100%">
        <button id="authTabUser" class="tab active" style="flex:1" onclick="switchAuthTab('user')">حساب مستخدم</button>
        <button id="authTabKey" class="tab" style="flex:1" onclick="switchAuthTab('key')">مفتاح المالك (Admin)</button>
      </div>
      <div id="authUserForm" style="display:flex;flex-direction:column;gap:10px">
        <span class="small">سجّل دخولك باسم المستخدم وكلمة المرور:</span>
        <input id="loginUsername" placeholder="اسم المستخدم (username)" autocomplete="username" />
        <input id="loginPassword" type="password" placeholder="كلمة المرور" autocomplete="current-password" />
        <button id="userLoginBtn" onclick="submitUserLogin()">تسجيل الدخول</button>
      </div>
      <div id="authKeyForm" style="display:none;flex-direction:column;gap:10px">
        <span class="small">أدخل مفتاح الحماية الرئيسي (GATEWAY_KEY) بصلاحيات المالك:</span>
        <input id="keyInput" type="password" placeholder="أدخل GATEWAY_KEY هنا..." autocomplete="current-password" />
        <button id="loginBtn" onclick="submitKey()">دخول المالك</button>
      </div>
      <div id="authError" class="small" style="color:#f87171;min-height:18px"></div>
    </div>
  </div>

  <!-- نافذة الحصة اليومية -->
  <div id="quotaModal" class="overlay" onclick="if(event.target===this) closeModal('quotaModal')">
    <div class="modal-box" style="max-width:800px">
      <div class="row" style="justify-content:space-between;flex-wrap:wrap">
        <div><strong style="color:var(--accent);font-size:15px">الطلبات والتوكن المتبقي اليوم</strong><div class="small" id="quotaResetInfo"></div></div>
        <div class="row"><button class="secondary xs" onclick="refreshQuotaModal()">تحديث</button><button class="secondary xs" onclick="closeModal('quotaModal')">إغلاق</button></div>
      </div>
      <div class="stats-grid" style="grid-template-columns:repeat(auto-fit,minmax(145px,1fr));cursor:default">
        <div class="stat-box"><div class="stat-num" id="qReqRem" style="color:var(--ok)">0</div><div class="stat-lbl">طلبات متبقية</div><div class="small" id="qReqSub">0 / 0</div></div>
        <div class="stat-box"><div class="stat-num" id="qTokRem" style="color:var(--accent)">0</div><div class="stat-lbl">توكن متبقي</div><div class="small" id="qTokSub">0 / 0</div></div>
        <div class="stat-box"><div class="stat-num" id="qUsedToday" style="color:#a78bfa">0</div><div class="stat-lbl">طلبات اليوم</div><div class="small" id="qTokUsedSub">0 توكن</div></div>
        <div class="stat-box"><div class="stat-num" id="qReadyCount" style="color:#4ade80">0</div><div class="stat-lbl">مزوّد جاهز</div><div class="small" id="qCoolSub">0 متوقف</div></div>
      </div>
      <div class="tabs">
        <button class="tab active" onclick="setQuotaFilter('configured', this)">المفعّلة</button>
        <button class="tab" onclick="setQuotaFilter('chat', this)">المحادثة</button>
        <button class="tab" onclick="setQuotaFilter('media', this)">الوسائط</button>
        <button class="tab" onclick="setQuotaFilter('custom', this)">المخصصة</button>
        <button class="tab" onclick="setQuotaFilter('all', this)">الكل</button>
      </div>
      <div style="overflow-x:auto;border:1px solid var(--border);border-radius:10px;background:#0b1222">
        <table class="q-table"><thead><tr><th>المزوّد / النموذج</th><th>الحالة</th><th style="min-width:140px">الطلبات</th><th style="min-width:155px">التوكن</th></tr></thead><tbody id="quotaTableBody"></tbody></table>
      </div>
    </div>
  </div>

  <!-- نافذة السكيلز -->
  <div id="skillsModal" class="overlay" onclick="if(event.target===this) closeModal('skillsModal')">
    <div class="modal-box" style="max-width:740px">
      <div class="row" style="justify-content:space-between"><strong style="color:var(--accent);font-size:15px">إدارة السكيلز (Skills)</strong><button class="secondary xs" onclick="closeModal('skillsModal')">إغلاق</button></div>
      <div class="card">
        <h3>إضافة أو تعديل سكيل</h3>
        <div class="grid-2"><input id="skSlug" placeholder="الاختصار الإنجليزي (مثال: review)" /><input id="skName" placeholder="اسم السكيل" /></div>
        <input id="skDesc" placeholder="وصف مختصر..." />
        <textarea id="skPrompt" rows="3" placeholder="التعليمات النظامية (System Prompt)..."></textarea>
        <div class="grid-2">
          <select id="skModel"><option value="auto">Auto</option><option value="auto:chat">Auto: محادثة</option><option value="auto:code">Auto: برمجة</option><option value="groq_gpt_oss">Groq</option><option value="google_gemma4">Gemma 4</option><option value="openrouter_nemotron">OpenRouter Free</option></select>
          <div class="row"><label class="small">الحرارة:</label><input id="skTemp" type="number" min="0" max="1.5" step="0.1" value="0.6" style="width:85px" /><button style="flex:1" onclick="saveSkillForm()">حفظ</button></div>
        </div>
      </div>
      <div id="skillsList" style="display:flex;flex-direction:column;gap:8px"></div>
    </div>
  </div>

  <!-- نافذة الموديلات المخصصة -->
  <div id="modelsModal" class="overlay" onclick="if(event.target===this) closeModal('modelsModal')">
    <div class="modal-box" style="max-width:740px">
      <div class="row" style="justify-content:space-between"><strong style="color:var(--accent);font-size:15px">موديلات ومزوّدون مخصصون</strong><button class="secondary xs" onclick="closeModal('modelsModal')">إغلاق</button></div>
      <div class="card">
        <h3>مزوّد / نموذج جديد</h3>
        <div class="grid-2"><input id="cmName" placeholder="اسم العرض" /><input id="cmModel" placeholder="معرّف النموذج" /></div>
        <input id="cmEndpoint" placeholder="رابط Chat Completions الكامل" />
        <input id="cmKey" type="password" placeholder="API Key الخاص بالمزوّد" />
        <div class="grid-2"><input id="cmTasks" value="chat,code" placeholder="chat,code,vision" /><div class="row"><input id="cmLimit" type="number" value="500" style="width:100px" /><input id="cmTokLimit" type="number" value="250000" style="flex:1" /></div></div>
        <div class="row" style="justify-content:space-between"><label class="row small" style="cursor:pointer"><input id="cmInAuto" type="checkbox" checked /><span>إدراج ضمن Auto</span></label><button onclick="saveCustomModelForm()">إضافة</button></div>
      </div>
      <div id="customModelsList" style="display:flex;flex-direction:column;gap:8px"></div>
    </div>
  </div>

  <!-- نافذة Artifact -->
  <div id="artifactModal" class="overlay" onclick="if(event.target===this) closeModal('artifactModal')">
    <div class="modal-box" style="max-width:1000px;height:86vh">
      <div class="row" style="justify-content:space-between;flex-wrap:wrap">
        <strong style="color:var(--accent)">معاينة حية (Artifact Preview)</strong>
        <div class="row"><button class="secondary xs" onclick="setArtifactSize('100%')">حاسوب</button><button class="secondary xs" onclick="setArtifactSize('390px')">جوال</button><button class="secondary xs" onclick="downloadArtifactHtml()">تنزيل HTML</button><button class="secondary xs" onclick="closeModal('artifactModal')">إغلاق</button></div>
      </div>
      <div style="flex:1;display:flex;justify-content:center;background:#050912;border:1px solid var(--border);border-radius:10px;overflow:hidden"><iframe id="artifactFrame" sandbox="allow-scripts allow-forms allow-modals" style="width:100%;height:100%;border:none;background:#fff"></iframe></div>
    </div>
  </div>

  <!-- نافذة API -->
  <div id="apiModal" class="overlay" onclick="if(event.target===this) closeModal('apiModal')">
    <div class="modal-box">
      <div class="row" style="justify-content:space-between"><strong style="color:var(--accent)">ربط التطبيقات الخارجية</strong><button class="secondary xs" onclick="closeModal('apiModal')">إغلاق</button></div>
      <div class="tabs"><button class="tab active" onclick="showSnippet('curl', this)">cURL</button><button class="tab" onclick="showSnippet('python', this)">Python</button><button class="tab" onclick="showSnippet('js', this)">JS</button><button class="tab" onclick="showSnippet('flutter', this)">Flutter</button></div>
      <div class="code-wrap"><div class="code-head"><span id="snippetLang">cURL</span><button class="secondary xs" onclick="copySnippet()">نسخ</button></div><pre><code id="snippetCode"></code></pre></div>
    </div>
  </div>

  <!-- الشريط الجانبي -->
  <aside id="sidebar">
    <div class="brand">
      <div><div class="brand-title">AI Shami Pro v2.2</div><div class="small" id="dateUtcLabel">متصل</div></div>
      <button class="danger" onclick="logoutKey()">خروج</button>
    </div>

    <div class="card" style="padding:8px 10px;gap:5px">
      <div class="row" style="justify-content:space-between"><strong id="meDisplayName" style="font-size:13px">...</strong><span id="meRoleBadge" class="badge b-ready">مستخدم</span></div>
      <div id="meQuotaWrap" class="hidden">
        <div class="small" style="display:flex;justify-content:space-between"><span>استخدامك اليوم:</span><strong id="meQuotaText" style="color:var(--accent)">0 / 50</strong></div>
        <div class="bar"><div id="meQuotaBar" style="width:0%"></div></div>
      </div>
    </div>

    <div id="adminToolbar" class="toolbar-grid">
      <button id="btnQuota" class="secondary xs" onclick="openQuotaModal()">الحصة</button>
      <button id="btnSkills" class="secondary xs" onclick="openSkillsModal()">السكيلز</button>
      <button id="btnModels" class="secondary xs" onclick="openModelsModal()">موديلات</button>
      <button id="btnApi" class="secondary xs" onclick="openApiModal()">API</button>
    </div>

    <div id="statsGridBox" class="stats-grid" onclick="openQuotaModal()">
      <div class="stat-box"><div class="stat-num" id="statReady">0</div><div class="stat-lbl">جاهز</div></div>
      <div class="stat-box"><div class="stat-num" id="statCooldown" style="color:var(--warn)">0</div><div class="stat-lbl">توقف مؤقت</div></div>
      <div class="stat-box"><div class="stat-num" id="statReqs" style="color:#a78bfa">0</div><div class="stat-lbl">طلبات اليوم</div></div>
    </div>

    <div class="side-scroll">
      <div class="card">
        <h3><span>مشاريعي (المحادثات)</span><button class="secondary xs" onclick="createProject()">+ جديد</button></h3>
        <div id="projectsList" style="display:flex;flex-direction:column;gap:6px"></div>
      </div>

      <div id="providersCard" class="card">
        <h3><span>المزوّدون والعدّادات</span><div class="row"><button id="btnResetCool" class="secondary xs" onclick="resetAllCooldowns()">فك التوقف</button><button class="secondary xs" onclick="refreshStatus()">تحديث</button></div></h3>
        <input id="providerFilter" placeholder="بحث باسم المزوّد..." oninput="renderProvidersList()" />
        <div id="providersCounters" style="display:flex;flex-direction:column;gap:7px"></div>
      </div>
    </div>
  </aside>

  <!-- منطقة العمل -->
  <main>
    <header>
      <button class="secondary xs mobile-btn" onclick="toggleSidebar()">القائمة</button>
      <div class="tabs">
        <button id="tabChat" class="tab active" onclick="setModeTab('chat', this)">محادثة / برمجة</button>
        <button id="tabImage" class="tab" onclick="setModeTab('image', this)">صور (FLUX)</button>
        <button id="tabVideo" class="tab" onclick="setModeTab('video', this)">فيديو (LTX)</button>
        <button id="tabTts" class="tab" onclick="setModeTab('tts', this)">صوت (TTS)</button>
        <button id="tabGallery" class="tab" onclick="setModeTab('gallery', this)">معرض R2</button>
        <button id="tabGithub" class="tab hidden" onclick="setModeTab('github', this)">GitHub</button>
        <button id="tabUsers" class="tab hidden" onclick="setModeTab('users', this)">المستخدمين</button>
      </div>

      <div id="chatControls" class="row" style="margin-right:auto;flex-wrap:wrap">
        <select id="activeSkillSelect" style="max-width:150px"><option value="">بدون سكيل</option></select>
        <select id="routingMode" onchange="toggleManualSelect()">
          <option value="auto">Auto (ذكي)</option><option value="auto:chat">Auto: محادثة</option><option value="auto:code">Auto: برمجة</option><option value="auto:vision">Auto: صور</option><option id="optManual" value="manual">Manual (يدوي)</option>
        </select>
        <select id="manualModel" disabled style="max-width:185px"></select>
        <button class="secondary xs" onclick="toggleSettingsDrawer()">إعدادات</button>
        <button class="secondary xs" onclick="exportCurrentProject()">تصدير</button>
        <button class="danger" onclick="clearCurrentProject()">تفريغ</button>
      </div>
    </header>

    <div id="settingsDrawer" class="settings-drawer">
      <div class="row" style="flex:1;min-width:220px"><label class="small">System Prompt:</label><input id="systemPromptInput" style="flex:1" placeholder="تعليمات إضافية..." /></div>
      <div class="row"><label class="small">الحرارة: <strong id="tempVal">0.7</strong></label><input id="tempInput" type="range" min="0" max="1.5" step="0.1" value="0.7" style="width:90px;padding:0" oninput="document.getElementById('tempVal').textContent=this.value" /></div>
      <div class="row"><label class="small">Max Tokens:</label><input id="maxTokensInput" type="number" min="128" max="8192" step="128" value="2048" style="width:86px" /></div>
    </div>

    <!-- ساحة المحادثة -->
    <div id="messages"></div>

    <!-- صفحة معرض R2 -->
    <div id="galleryView">
      <div class="row" style="justify-content:space-between;flex-wrap:wrap">
        <div class="row"><strong style="color:var(--accent)">ملفات ووسائط R2 (MEDIA)</strong><select id="galleryFilter" onchange="loadGallery()"><option value="">الكل</option><option value="image">صور</option><option value="audio">صوتيات</option><option value="video">فيديوهات</option><option value="document">مستندات</option></select></div>
        <button class="secondary xs" onclick="loadGallery()">تحديث</button>
      </div>
      <div id="galleryGrid" class="gallery-grid"></div>
    </div>

    <!-- صفحة استيراد مشاريع GitHub (للمدير فقط) -->
    <div id="githubView">
      <div style="max-width:1120px;margin:0 auto;display:flex;flex-direction:column;gap:14px">
        <div class="row" style="justify-content:space-between;flex-wrap:wrap">
          <div>
            <h2 style="margin:0;font-size:18px;color:var(--accent)">استيراد مشروع من GitHub (للمدير فقط)</h2>
            <div class="small" id="ghTokenBanner">اجلب أي مستودع عام عبر الرابط، أو أضف GITHUB_TOKEN في Cloudflare Secrets للوصول لمستودعاتك الخاصة ورفع الحد إلى 5000 طلب/ساعة.</div>
          </div>
          <button class="secondary xs" onclick="loadMyGithubRepos()">تحديث مستودعاتي</button>
        </div>

        <div class="gh-grid">
          <!-- العمود الأيمن: اختيار المستودع -->
          <div style="display:flex;flex-direction:column;gap:12px">
            <div class="card">
              <h3>جلب عبر رابط مباشر</h3>
              <input id="ghRepoInput" placeholder="https://github.com/owner/repo أو owner/repo" />
              <div class="row">
                <input id="ghBranchInput" placeholder="الفرع (اختياري، مثل main)" style="flex:1" />
                <button id="ghLoadTreeBtn" onclick="loadGithubTree()">جلب الملفات</button>
              </div>
            </div>

            <div class="card">
              <h3>مستودعات حسابي أو أي مستخدم</h3>
              <div class="row">
                <input id="ghUserSearch" placeholder="اتركه فارغاً لمستودعاتك، أو اكتب username" style="flex:1" />
                <button class="secondary xs" onclick="loadMyGithubRepos()">بحث</button>
              </div>
              <div id="ghReposList" style="display:flex;flex-direction:column;gap:6px;max-height:360px;overflow-y:auto">
                <span class="small">اضغط "تحديث مستودعاتي" أو ابحث باسم مستخدم GitHub...</span>
              </div>
            </div>
          </div>

          <!-- العمود الأيسر: شجرة الملفات والاستيراد -->
          <div class="card" style="padding:14px">
            <h3>
              <span id="ghTreeTitle">شجرة ملفات المستودع</span>
              <span id="ghSelectionStats" class="small"></span>
            </h3>
            <div class="row" style="flex-wrap:wrap">
              <input id="ghFileFilter" placeholder="تصفية الملفات (مثل: .dart أو .py أو src/)..." style="flex:1;min-width:180px" oninput="renderGithubFilesList()" />
              <button class="secondary xs" onclick="selectSmartGithubFiles()">تحديد ذكي (15)</button>
              <button class="secondary xs" onclick="selectAllGithubFiles()">تحديد حتى 28</button>
              <button class="secondary xs" onclick="clearGithubSelection()">مسح</button>
            </div>

            <div id="ghFilesList" class="gh-file-list">
              <div class="small" style="padding:18px;text-align:center;direction:rtl">اختر مستودعاً من القائمة أو أدخل رابطه لعرض ملفات الكود هنا.</div>
            </div>

            <div class="row" style="justify-content:space-between;flex-wrap:wrap;margin-top:4px">
              <select id="ghImportTarget" style="min-width:210px">
                <option value="new">إنشاء مشروع محادثة جديد للمستودع</option>
                <option value="current">ربط بالمشروع المفتوح حالياً</option>
              </select>
              <button id="ghImportBtn" onclick="importSelectedGithubFiles()" disabled>استيراد إلى R2 وفتح المحادثة</button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- صفحة إدارة المستخدمين (للمدير فقط) -->
    <div id="usersView">
      <div style="max-width:1050px;margin:0 auto;display:flex;flex-direction:column;gap:16px">
        <div class="row" style="justify-content:space-between;flex-wrap:wrap">
          <div><h2 style="margin:0;font-size:18px;color:var(--accent)">إدارة حسابات المستخدمين والصلاحيات</h2><div class="small">تحكم كامل بحسابات الدخول، الصلاحيات، والحد اليومي لكل مستخدم.</div></div>
          <button class="secondary xs" onclick="loadUsersPage()">تحديث القائمة</button>
        </div>

        <div class="card" style="padding:14px">
          <h3><span id="userFormTitle">إضافة حساب مستخدم جديد</span><button id="cancelEditUserBtn" class="secondary xs hidden" onclick="resetUserForm()">إلغاء التعديل</button></h3>
          <input type="hidden" id="editUserId" value="" />
          <div class="grid-3">
            <input id="uUsername" placeholder="اسم المستخدم (إنجليزي)" />
            <input id="uDisplayName" placeholder="الاسم الظاهر" />
            <input id="uPassword" type="password" placeholder="كلمة المرور" />
          </div>
          <div class="grid-2">
            <select id="uRole" onchange="onUserRoleChange()"><option value="user">مستخدم عادي (حسب الصلاحيات)</option><option value="admin">مدير (صلاحيات كاملة)</option></select>
            <div class="row"><label class="small" style="white-space:nowrap">الحد اليومي:</label><input id="uDailyLimit" type="number" min="1" max="10000" value="50" style="flex:1" /></div>
          </div>
          <div id="uPermsWrap">
            <div class="perms-grid">
              <label class="perm-item"><input type="checkbox" class="perm-cb" data-perm="chat" checked /><span>المحادثة والبرمجة</span></label>
              <label class="perm-item"><input type="checkbox" class="perm-cb" data-perm="vision" checked /><span>تحليل الصور والمرفقات</span></label>
              <label class="perm-item"><input type="checkbox" class="perm-cb" data-perm="image" /><span>توليد الصور (FLUX)</span></label>
              <label class="perm-item"><input type="checkbox" class="perm-cb" data-perm="video" /><span>توليد الفيديو (LTX)</span></label>
              <label class="perm-item"><input type="checkbox" class="perm-cb" data-perm="tts" /><span>التعليق الصوتي (TTS)</span></label>
              <label class="perm-item"><input type="checkbox" class="perm-cb" data-perm="skills" checked /><span>استخدام السكيلز</span></label>
              <label class="perm-item"><input type="checkbox" class="perm-cb" data-perm="manual_model" /><span>اختيار النموذج يدوياً</span></label>
              <label class="perm-item"><input type="checkbox" class="perm-cb" data-perm="gallery" /><span>معرض ملفات R2</span></label>
              <label class="perm-item"><input type="checkbox" class="perm-cb" data-perm="quota_view" /><span>عرض الحصة والإحصائيات</span></label>
            </div>
          </div>
          <div class="row" style="justify-content:flex-end;margin-top:4px"><button id="saveUserBtn" onclick="saveUserForm()">إنشاء الحساب</button></div>
        </div>

        <div class="card" style="padding:0;overflow:hidden">
          <div style="overflow-x:auto"><table class="q-table"><thead><tr><th>المستخدم</th><th>الحالة والدور</th><th>استخدام اليوم</th><th>الصلاحيات</th><th>إجراءات</th></tr></thead><tbody id="usersTableBody"></tbody></table></div>
        </div>
      </div>
    </div>

    <!-- شريط الإدخال -->
    <div id="composerBox" class="composer">
      <!-- شريط سياق GitHub المرتبط بالمشروع الحالي (للمدير) -->
      <div id="ghActiveBar" class="gh-context-bar hidden">
        <div class="row" style="flex-wrap:wrap">
          <strong style="color:#c7d2fe" id="ghActiveRepoLabel">GitHub: ...</strong>
          <span class="small" id="ghActiveRepoStats"></span>
        </div>
        <div class="row">
          <button id="ghIncludeToggle" class="pill-toggle on" type="button" onclick="toggleIncludeGithub()">تضمين الكود: مفعّل</button>
          <button id="ghSyncBtn" class="secondary xs" type="button" onclick="syncCurrentGithubRepo()">تحديث (Sync)</button>
          <button class="danger" type="button" onclick="unlinkCurrentGithubRepo()">فك الربط</button>
        </div>
      </div>

      <div id="chatExtras" class="row" style="flex-wrap:wrap;justify-content:space-between">
        <div class="row" style="flex-wrap:wrap">
          <input type="file" id="fileInput" style="display:none" onchange="uploadAttachment()" />
          <button id="btnAttach" class="secondary xs" onclick="document.getElementById('fileInput').click()">+ مرفق (R2)</button>
          <button id="plgWeb" class="pill-toggle on" type="button" onclick="togglePlugin('web_reader', this)">قارئ الروابط</button>
          <button id="plgTime" class="pill-toggle on" type="button" onclick="togglePlugin('live_time', this)">الوقت الحي</button>
          <button id="plgJson" class="pill-toggle" type="button" onclick="togglePlugin('json_mode', this)">JSON</button>
        </div>
        <div id="attachChipWrap"></div>
      </div>

      <div id="imageExtras" class="row" style="display:none;flex-wrap:wrap">
        <label class="small">المحرك:</label>
        <select id="imgEngine">
          <option value="auto">Auto (Nano Banana ثم FLUX)</option>
          <option value="nano_banana">Nano Banana 2.1 (سريع ودقيق)</option>
          <option value="nano_banana_pro">Nano Banana Pro (شعارات ونصوص)</option>
          <option value="flux">Cloudflare FLUX.1 Schnell</option>
          <option value="sdxl">Cloudflare SDXL Lightning</option>
        </select>
        <label class="small">الأبعاد:</label>
        <select id="imgAspect">
          <option value="1:1">1:1 (مربع)</option>
          <option value="16:9">16:9 (عريض)</option>
          <option value="9:16">9:16 (طولي)</option>
          <option value="4:3">4:3</option>
          <option value="3:4">3:4</option>
        </select>
        <label class="small">خطوات FLUX:</label>
        <input id="fluxSteps" type="number" min="1" max="8" value="4" style="width:65px" />
      </div>
      <div id="ttsExtras" class="row" style="display:none;flex-wrap:wrap"><label class="small">الصوت:</label><select id="ttsVoice"><option value="Kore">Kore</option><option value="Puck">Puck</option><option value="Charon">Charon</option><option value="Fenrir">Fenrir</option><option value="Aoede">Aoede</option></select><label class="small">النبرة:</label><input id="ttsStyle" placeholder="calm, formal..." style="width:190px" /></div>

      <div class="row" style="align-items:flex-end">
        <textarea id="promptInput" rows="2" style="flex:1" placeholder="اكتب رسالتك هنا... (Enter للإرسال، Shift+Enter لسطر جديد)"></textarea>
        <button id="enhanceBtn" class="secondary" onclick="enhanceCurrentPrompt()" style="height:48px">تحسين</button>
        <button id="sendBtn" onclick="sendRequest()" style="height:48px;min-width:88px">إرسال</button>
      </div>
    </div>
  </main>

  <div id="toastWrap"></div>

  <script>
    var API_BASE = window.location.origin;
    var NL = String.fromCharCode(10), BT = String.fromCharCode(96), SQ = String.fromCharCode(39), BS = String.fromCharCode(92);

    var currentUser = null;
    var currentProjectId = localStorage.getItem('gw_project_id') || '';
    var currentProjectMessages = [];
    var currentProjectGithub = null;
    var includeGithubInChat = true;
    var allProvidersCache = [], skillsCache = [], usersCache = [];
    var lastStatusData = null, currentQuotaFilter = 'configured', activeTab = 'chat', attachedMedia = null;
    var currentSnippetKey = 'curl', currentArtifactHtml = '';
    var activePlugins = { web_reader: true, live_time: true, json_mode: false };

    // حالة GitHub في الواجهة
    var ghTreeCache = null;
    var ghSelectedPaths = {};

    var PERM_LABELS = { chat: 'محادثة', vision: 'صور/مرفقات', image: 'FLUX', video: 'فيديو', tts: 'TTS', skills: 'سكيلز', manual_model: 'نموذج يدوي', gallery: 'معرض R2', quota_view: 'الحصة' };

    function getKey() { return (localStorage.getItem('gw_key') || '').trim(); }
    function toast(msg, isErr) {
      var wrap = document.getElementById('toastWrap'), el = document.createElement('div');
      el.className = 'toast' + (isErr ? ' err' : ''); el.textContent = msg; wrap.appendChild(el);
      setTimeout(function() { if (el.parentNode) el.parentNode.removeChild(el); }, 3800);
    }
    function escapeHtml(str) { return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
    function formatBytes(b) { b = Number(b || 0); return b < 1024 ? (b + ' B') : b < 1048576 ? ((b / 1024).toFixed(1) + ' KB') : ((b / 1048576).toFixed(2) + ' MB'); }
    function formatNum(n) { n = Number(n || 0); return n >= 1000000 ? ((n / 1000000).toFixed(2) + 'M') : n >= 1000 ? ((n / 1000).toFixed(1) + 'K') : String(n); }
    function formatResetTime(sec) { sec = Math.max(0, Number(sec || 0)); return Math.floor(sec / 3600) + ' ساعة و ' + Math.floor((sec % 3600) / 60) + ' دقيقة'; }
    function closeModal(id) { document.getElementById(id).classList.remove('open'); }
    function toggleSidebar() { document.getElementById('sidebar').classList.toggle('open'); }
    function toggleSettingsDrawer() { document.getElementById('settingsDrawer').classList.toggle('open'); }
    function togglePlugin(name, btn) { activePlugins[name] = !activePlugins[name]; btn.classList.toggle('on', activePlugins[name]); }

    function switchAuthTab(mode) {
      var isUser = mode === 'user';
      document.getElementById('authTabUser').classList.toggle('active', isUser);
      document.getElementById('authTabKey').classList.toggle('active', !isUser);
      document.getElementById('authUserForm').style.display = isUser ? 'flex' : 'none';
      document.getElementById('authKeyForm').style.display = isUser ? 'none' : 'flex';
      document.getElementById('authError').textContent = '';
    }

    function renderInlineMarkdown(text) {
      var parts = String(text || '').split(BT), out = '';
      for (var i = 0; i < parts.length; i++) {
        if (i % 2 === 1) out += '<code class="inline">' + escapeHtml(parts[i]) + '</code>';
        else { var seg = escapeHtml(parts[i]).replace(/\\*\\*([^\\*\\n]+)\\*\\*/g, '<strong>$1</strong>').replace(/\\n/g, '<br/>'); out += seg; }
      }
      return out;
    }

    function renderMarkdown(raw) {
      var blocks = String(raw || '').split(BT + BT + BT), html = '';
      for (var i = 0; i < blocks.length; i++) {
        if (i % 2 === 1) {
          var blk = blocks[i], firstNl = blk.indexOf(NL), lang = 'code', code = blk;
          if (firstNl !== -1 && firstNl < 24) { lang = blk.slice(0, firstNl).trim().toLowerCase() || 'code'; code = blk.slice(firstNl + 1); }
          var cleanCode = code.replace(/^\\n|\\n$/g, '');
          var isArt = (lang === 'html' || lang === 'htm' || lang === 'svg');
          html += '<div class="code-wrap"><div class="code-head"><span>' + escapeHtml(lang) + '</span><div class="row">' +
            (isArt ? '<button class="xs preview-artifact-btn" type="button">معاينة Artifact</button>' : '') +
            '<button class="secondary xs copy-code-btn" type="button">نسخ الكود</button></div></div><pre><code>' + escapeHtml(cleanCode) + '</code></pre></div>';
        } else if (blocks[i]) html += '<div style="margin:4px 0">' + renderInlineMarkdown(blocks[i]) + '</div>';
      }
      return html;
    }

    async function apiFetch(path, options) {
      options = options || {};
      var key = getKey();
      if (!key) throw new Error('تسجيل الدخول مطلوب');
      var headers = Object.assign({ 'Authorization': 'Bearer ' + key }, options.headers || {});
      var res = await fetch(API_BASE + path, Object.assign({}, options, { headers: headers }));
      var data = await res.json().catch(function() { return {}; });
      if (res.status === 401) { showAuthOverlay('انتهت الجلسة أو بيانات الدخول غير صحيحة.'); throw new Error('Unauthorized'); }
      if (!res.ok) throw new Error((data && data.error && data.error.message) || ('HTTP ' + res.status));
      return data;
    }

    function showAuthOverlay(errMsg) { document.getElementById('authOverlay').classList.add('open'); document.getElementById('authError').textContent = errMsg || ''; }
    function hideAuthOverlay() { document.getElementById('authOverlay').classList.remove('open'); document.getElementById('authError').textContent = ''; }

    function applyUserPermissionsUI() {
      if (!currentUser) return;
      var p = currentUser.permissions || {}, isAdmin = Boolean(currentUser.is_admin);

      document.getElementById('meDisplayName').textContent = currentUser.display_name || currentUser.username;
      var roleBadge = document.getElementById('meRoleBadge');
      roleBadge.textContent = isAdmin ? 'مدير' : 'مستخدم';
      roleBadge.className = 'badge ' + (isAdmin ? 'b-admin' : 'b-ready');

      var quotaWrap = document.getElementById('meQuotaWrap');
      if (!isAdmin) {
        quotaWrap.classList.remove('hidden');
        var u = Number(currentUser.used_today || 0), l = Math.max(1, Number(currentUser.daily_limit || 50));
        document.getElementById('meQuotaText').textContent = u + ' / ' + l;
        document.getElementById('meQuotaBar').style.width = Math.min(100, Math.round((u / l) * 100)) + '%';
      } else quotaWrap.classList.add('hidden');

      document.getElementById('tabChat').classList.toggle('hidden', !isAdmin && !p.chat && !p.vision);
      document.getElementById('tabImage').classList.toggle('hidden', !isAdmin && !p.image);
      document.getElementById('tabVideo').classList.toggle('hidden', !isAdmin && !p.video);
      document.getElementById('tabTts').classList.toggle('hidden', !isAdmin && !p.tts);
      document.getElementById('tabGallery').classList.toggle('hidden', !isAdmin && !p.gallery);
      document.getElementById('tabGithub').classList.toggle('hidden', !isAdmin);
      document.getElementById('tabUsers').classList.toggle('hidden', !isAdmin);

      document.getElementById('btnQuota').classList.toggle('hidden', !isAdmin && !p.quota_view);
      document.getElementById('btnSkills').classList.toggle('hidden', !isAdmin);
      document.getElementById('btnModels').classList.toggle('hidden', !isAdmin);
      document.getElementById('btnApi').classList.toggle('hidden', !isAdmin);
      document.getElementById('adminToolbar').classList.toggle('hidden', !isAdmin && !p.quota_view);
      document.getElementById('statsGridBox').classList.toggle('hidden', !isAdmin && !p.quota_view);
      document.getElementById('providersCard').classList.toggle('hidden', !isAdmin && !p.quota_view);
      document.getElementById('btnResetCool').classList.toggle('hidden', !isAdmin);

      document.getElementById('activeSkillSelect').classList.toggle('hidden', !isAdmin && !p.skills);
      document.getElementById('btnAttach').classList.toggle('hidden', !isAdmin && !p.vision);
      document.getElementById('optManual').disabled = !isAdmin && !p.manual_model;
      document.getElementById('manualModel').classList.toggle('hidden', !isAdmin && !p.manual_model);
    }

    async function bootstrapSession() {
      var meData = await apiFetch('/v1/auth/me');
      currentUser = meData.user;
      applyUserPermissionsUI();
      await Promise.all([refreshStatus(), loadSkills(), loadProjects(true)]);
      hideAuthOverlay();
    }

    async function submitUserLogin() {
      var username = document.getElementById('loginUsername').value.trim(), password = document.getElementById('loginPassword').value;
      if (!username || !password) { document.getElementById('authError').textContent = 'أدخل اسم المستخدم وكلمة المرور.'; return; }
      var btn = document.getElementById('userLoginBtn'); btn.disabled = true; btn.textContent = 'جاري الدخول...';
      try {
        var res = await fetch(API_BASE + '/v1/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: username, password: password }) });
        var data = await res.json().catch(function() { return {}; });
        if (!res.ok) throw new Error((data && data.error && data.error.message) || ('HTTP ' + res.status));
        localStorage.setItem('gw_key', data.token); localStorage.removeItem('gw_project_id'); currentProjectId = '';
        await bootstrapSession(); toast('مرحباً بك، ' + (data.user.display_name || data.user.username));
      } catch (e) { document.getElementById('authError').textContent = e.message; }
      finally { btn.disabled = false; btn.textContent = 'تسجيل الدخول'; }
    }

    async function submitKey() {
      var val = document.getElementById('keyInput').value.trim();
      if (!val) { document.getElementById('authError').textContent = 'أدخل GATEWAY_KEY أولاً.'; return; }
      var btn = document.getElementById('loginBtn'); btn.disabled = true; btn.textContent = 'جاري التحقق...';
      localStorage.setItem('gw_key', val);
      try { await bootstrapSession(); toast('تم دخول المالك بنجاح'); }
      catch (e) { localStorage.removeItem('gw_key'); document.getElementById('authError').textContent = 'المفتاح غير صحيح: ' + e.message; }
      finally { btn.disabled = false; btn.textContent = 'دخول المالك'; }
    }

    async function logoutKey() {
      try { await apiFetch('/v1/auth/logout', { method: 'POST' }); } catch {}
      localStorage.removeItem('gw_key'); localStorage.removeItem('gw_project_id');
      currentUser = null; currentProjectId = ''; currentProjectGithub = null;
      document.getElementById('keyInput').value = ''; document.getElementById('loginPassword').value = '';
      setModeTab('chat', document.getElementById('tabChat'));
      showAuthOverlay('');
    }

    function toggleManualSelect() { document.getElementById('manualModel').disabled = document.getElementById('routingMode').value !== 'manual'; }

    function setModeTab(tab, btn) {
      activeTab = tab;
      document.querySelectorAll('header .tab').forEach(function(b) { b.classList.remove('active'); });
      if (btn) btn.classList.add('active');

      var isGallery = tab === 'gallery', isUsers = tab === 'users', isGithub = tab === 'github';
      var isChatArea = !isGallery && !isUsers && !isGithub;

      document.getElementById('messages').style.display = isChatArea ? 'flex' : 'none';
      document.getElementById('composerBox').style.display = isChatArea ? 'flex' : 'none';
      document.getElementById('chatControls').style.display = isChatArea ? 'flex' : 'none';
      document.getElementById('galleryView').style.display = isGallery ? 'block' : 'none';
      document.getElementById('usersView').style.display = isUsers ? 'block' : 'none';
      document.getElementById('githubView').style.display = isGithub ? 'block' : 'none';

      document.getElementById('chatExtras').style.display = tab === 'chat' ? 'flex' : 'none';
      document.getElementById('imageExtras').style.display = tab === 'image' ? 'flex' : 'none';
      document.getElementById('ttsExtras').style.display = tab === 'tts' ? 'flex' : 'none';

      if (isGallery) loadGallery();
      if (isUsers) loadUsersPage();
      if (isGithub) loadMyGithubRepos();
    }

    // ==================== GitHub (للمدير فقط) ====================
    function renderGithubActiveBar() {
      var bar = document.getElementById('ghActiveBar');
      if (!currentUser || !currentUser.is_admin || !currentProjectGithub) {
        bar.classList.add('hidden');
        return;
      }
      bar.classList.remove('hidden');
      document.getElementById('ghActiveRepoLabel').textContent = 'GitHub: ' + currentProjectGithub.owner + '/' + currentProjectGithub.repo + ' (' + currentProjectGithub.branch + ')';
      document.getElementById('ghActiveRepoStats').textContent = currentProjectGithub.file_count + ' ملف • ~' + formatNum(Math.ceil((currentProjectGithub.char_count || 0) / 4)) + ' توكن';
      var tog = document.getElementById('ghIncludeToggle');
      tog.classList.toggle('on', includeGithubInChat);
      tog.textContent = includeGithubInChat ? 'تضمين الكود: مفعّل' : 'تضمين الكود: متوقف';
    }

    function toggleIncludeGithub() { includeGithubInChat = !includeGithubInChat; renderGithubActiveBar(); }

    async function syncCurrentGithubRepo() {
      if (!currentProjectId || !currentProjectGithub) return;
      var btn = document.getElementById('ghSyncBtn'); btn.disabled = true; btn.textContent = 'جاري التحديث...';
      try {
        var res = await apiFetch('/v1/github/sync/' + encodeURIComponent(currentProjectId), { method: 'POST' });
        currentProjectGithub = res.github_link;
        renderGithubActiveBar();
        toast('تم تحديث ' + res.imported_count + ' ملفاً من GitHub');
      } catch (e) { toast(e.message, true); }
      finally { btn.disabled = false; btn.textContent = 'تحديث (Sync)'; }
    }

    async function unlinkCurrentGithubRepo() {
      if (!currentProjectId || !confirm('فك ارتباط هذا المشروع بمستودع GitHub وحذف نسخة الكود من R2؟')) return;
      try {
        await apiFetch('/v1/github/link/' + encodeURIComponent(currentProjectId), { method: 'DELETE' });
        currentProjectGithub = null;
        renderGithubActiveBar();
        await loadProjects(false);
        toast('تم فك ارتباط المستودع');
      } catch (e) { toast(e.message, true); }
    }

    async function loadMyGithubRepos() {
      var list = document.getElementById('ghReposList');
      list.innerHTML = '<span class="small">جاري جلب المستودعات...</span>';
      try {
        var u = document.getElementById('ghUserSearch').value.trim();
        var data = await apiFetch('/v1/github/repos' + (u ? ('?username=' + encodeURIComponent(u)) : ''));
        var banner = document.getElementById('ghTokenBanner');
        banner.textContent = data.has_token
          ? 'GITHUB_TOKEN مفعّل: يمكنك جلب مستودعاتك الخاصة والعامة بحد 5000 طلب/ساعة.'
          : 'GITHUB_TOKEN غير مضاف: يمكنك استيراد أي مستودع عام، أو أضف GITHUB_TOKEN في Cloudflare Secrets لمستودعاتك الخاصة.';

        if (!data.repos || !data.repos.length) {
          list.innerHTML = '<span class="small">' + escapeHtml(data.message || 'لا توجد مستودعات لعرضها.') + '</span>';
          return;
        }
        var html = '';
        data.repos.forEach(function(r) {
          html += '<div class="gh-repo-item" data-gh-full="' + escapeHtml(r.full_name) + '" data-gh-br="' + escapeHtml(r.default_branch) + '">' +
            '<div class="row" style="justify-content:space-between"><strong style="font-size:12.5px;color:var(--accent)">' + escapeHtml(r.full_name) + '</strong>' +
            '<span class="badge ' + (r.private ? 'b-cooldown' : 'b-ready') + '">' + (r.private ? 'خاص' : 'عام') + '</span></div>' +
            '<div class="small">' + escapeHtml(r.language || 'Code') + ' &bull; ' + escapeHtml(r.default_branch) + ' &bull; ' + formatBytes(r.size_kb * 1024) + '</div>' +
            (r.description ? ('<div class="small" style="color:#cbd5e1">' + escapeHtml(r.description.slice(0, 90)) + '</div>') : '') +
          '</div>';
        });
        list.innerHTML = html;
      } catch (e) { list.innerHTML = '<span class="small" style="color:#f87171">' + escapeHtml(e.message) + '</span>'; }
    }

    document.getElementById('ghReposList').addEventListener('click', function(e) {
      var item = e.target.closest('[data-gh-full]');
      if (!item) return;
      document.getElementById('ghRepoInput').value = item.getAttribute('data-gh-full');
      document.getElementById('ghBranchInput').value = item.getAttribute('data-gh-br') || '';
      loadGithubTree();
    });

    async function loadGithubTree() {
      var repo = document.getElementById('ghRepoInput').value.trim();
      var branch = document.getElementById('ghBranchInput').value.trim();
      if (!repo) return toast('أدخل رابط المستودع أو اختره من القائمة', true);

      var btn = document.getElementById('ghLoadTreeBtn'); btn.disabled = true; btn.textContent = '...';
      document.getElementById('ghFilesList').innerHTML = '<div class="small" style="padding:18px;text-align:center;direction:rtl">جاري جلب شجرة الملفات من GitHub...</div>';
      try {
        var data = await apiFetch('/v1/github/tree', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ repo: repo, branch: branch || undefined }),
        });
        ghTreeCache = data;
        ghSelectedPaths = {};
        document.getElementById('ghBranchInput').value = data.branch;
        document.getElementById('ghTreeTitle').textContent = data.full_name + ' (' + data.branch + ') — ' + data.files.length + ' ملف نصي';
        selectSmartGithubFiles();
        toast('تم جلب شجرة المشروع (' + data.files.length + ' ملف)');
      } catch (e) {
        document.getElementById('ghFilesList').innerHTML = '<div class="small" style="padding:16px;color:#f87171;direction:rtl">' + escapeHtml(e.message) + '</div>';
        toast(e.message, true);
      } finally { btn.disabled = false; btn.textContent = 'جلب الملفات'; }
    }

    function updateGithubSelectionUI() {
      var paths = Object.keys(ghSelectedPaths).filter(function(k) { return ghSelectedPaths[k]; });
      var totalSize = 0;
      if (ghTreeCache && ghTreeCache.files) {
        ghTreeCache.files.forEach(function(f) { if (ghSelectedPaths[f.path]) totalSize += f.size; });
      }
      document.getElementById('ghSelectionStats').textContent = 'المحدد: ' + paths.length + ' / 28 ملف (' + formatBytes(totalSize) + ' ~ ' + formatNum(Math.ceil(totalSize / 4)) + ' توكن)';
      document.getElementById('ghImportBtn').disabled = paths.length === 0;
    }

    function renderGithubFilesList() {
      if (!ghTreeCache || !ghTreeCache.files) return;
      var q = (document.getElementById('ghFileFilter').value || '').trim().toLowerCase();
      var box = document.getElementById('ghFilesList');
      var html = '';
      ghTreeCache.files.forEach(function(f) {
        if (q && f.path.toLowerCase().indexOf(q) === -1) return;
        var checked = ghSelectedPaths[f.path] ? ' checked' : '';
        html += '<label class="gh-file-row"><span class="row" style="min-width:0"><input type="checkbox" class="gh-file-cb" data-path="' + escapeHtml(f.path) + '"' + checked + ' /><span style="overflow:hidden;text-overflow:ellipsis">' + escapeHtml(f.path) + '</span></span><span class="small">' + formatBytes(f.size) + '</span></label>';
      });
      box.innerHTML = html || '<div class="small" style="padding:14px;text-align:center;direction:rtl">لا توجد ملفات مطابقة.</div>';
      updateGithubSelectionUI();
    }

    document.getElementById('ghFilesList').addEventListener('change', function(e) {
      var cb = e.target.closest('.gh-file-cb');
      if (!cb) return;
      var p = cb.getAttribute('data-path');
      if (cb.checked) {
        var count = Object.keys(ghSelectedPaths).filter(function(k) { return ghSelectedPaths[k]; }).length;
        if (count >= 28) { cb.checked = false; return toast('الحد الأقصى في الدفعة الواحدة هو 28 ملفاً', true); }
        ghSelectedPaths[p] = true;
      } else delete ghSelectedPaths[p];
      updateGithubSelectionUI();
    });

    function selectSmartGithubFiles() {
      if (!ghTreeCache || !ghTreeCache.files) return;
      ghSelectedPaths = {};
      var picked = 0, accSize = 0;
      for (var i = 0; i < ghTreeCache.files.length && picked < 15; i++) {
        var f = ghTreeCache.files[i];
        if (accSize + f.size > 120000 && picked >= 5) continue;
        ghSelectedPaths[f.path] = true; picked++; accSize += f.size;
      }
      renderGithubFilesList();
    }

    function selectAllGithubFiles() {
      if (!ghTreeCache || !ghTreeCache.files) return;
      var q = (document.getElementById('ghFileFilter').value || '').trim().toLowerCase();
      ghSelectedPaths = {};
      var picked = 0;
      for (var i = 0; i < ghTreeCache.files.length && picked < 28; i++) {
        var f = ghTreeCache.files[i];
        if (q && f.path.toLowerCase().indexOf(q) === -1) continue;
        ghSelectedPaths[f.path] = true; picked++;
      }
      renderGithubFilesList();
    }

    function clearGithubSelection() { ghSelectedPaths = {}; renderGithubFilesList(); }

    async function importSelectedGithubFiles() {
      if (!ghTreeCache) return;
      var paths = Object.keys(ghSelectedPaths).filter(function(k) { return ghSelectedPaths[k]; });
      if (!paths.length) return toast('اختر ملفات للاستيراد أولاً', true);

      var targetMode = document.getElementById('ghImportTarget').value;
      var useCurrent = targetMode === 'current' && Boolean(currentProjectId);
      var btn = document.getElementById('ghImportBtn'); btn.disabled = true; btn.textContent = 'جاري الاستيراد إلى R2...';
      try {
        var res = await apiFetch('/v1/github/import', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            owner: ghTreeCache.owner, repo: ghTreeCache.repo, branch: ghTreeCache.branch,
            paths: paths, project_id: useCurrent ? currentProjectId : undefined,
            create_new_project: !useCurrent,
          }),
        });
        currentProjectId = res.project_id;
        localStorage.setItem('gw_project_id', currentProjectId);
        currentProjectGithub = res.github_link;
        includeGithubInChat = true;
        setModeTab('chat', document.getElementById('tabChat'));
        await Promise.all([loadProjectMessages(currentProjectId), loadProjects(false)]);
        toast('تم استيراد ' + res.imported_count + ' ملفاً (~' + formatNum(res.estimated_tokens) + ' توكن) وحفظها في R2');
      } catch (e) { toast(e.message, true); }
      finally { btn.disabled = false; btn.textContent = 'استيراد إلى R2 وفتح المحادثة'; }
    }

    // ==================== إدارة المستخدمين ====================
    function onUserRoleChange() {
      var isAdminRole = document.getElementById('uRole').value === 'admin';
      document.getElementById('uPermsWrap').style.opacity = isAdminRole ? '0.45' : '1';
      document.querySelectorAll('.perm-cb').forEach(function(cb) { cb.disabled = isAdminRole; if (isAdminRole) cb.checked = true; });
    }
    function resetUserForm() {
      document.getElementById('editUserId').value = ''; document.getElementById('userFormTitle').textContent = 'إضافة حساب مستخدم جديد';
      document.getElementById('saveUserBtn').textContent = 'إنشاء الحساب'; document.getElementById('cancelEditUserBtn').classList.add('hidden');
      document.getElementById('uUsername').value = ''; document.getElementById('uUsername').disabled = false;
      document.getElementById('uDisplayName').value = ''; document.getElementById('uPassword').value = '';
      document.getElementById('uRole').value = 'user'; document.getElementById('uDailyLimit').value = '50';
      document.getElementById('uPermsWrap').style.opacity = '1';
      document.querySelectorAll('.perm-cb').forEach(function(cb) { cb.disabled = false; var k = cb.getAttribute('data-perm'); cb.checked = (k === 'chat' || k === 'vision' || k === 'skills'); });
    }
    function collectPermissionsFromForm() { var p = {}; document.querySelectorAll('.perm-cb').forEach(function(cb) { p[cb.getAttribute('data-perm')] = cb.checked; }); return p; }
    async function loadUsersPage() {
      var tbody = document.getElementById('usersTableBody');
      tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;padding:16px" class="small">جاري التحميل...</td></tr>';
      try {
        var data = await apiFetch('/v1/admin/users'); usersCache = data.users || [];
        if (!usersCache.length) { tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;padding:18px" class="small">لا توجد حسابات بعد.</td></tr>'; return; }
        var html = '';
        usersCache.forEach(function(u) {
          var permsHtml = u.role === 'admin' ? '<span class="badge b-admin">جميع الصلاحيات</span>' : Object.keys(PERM_LABELS).filter(function(k) { return u.permissions && u.permissions[k]; }).map(function(k) { return '<span class="perm-tag">' + PERM_LABELS[k] + '</span>'; }).join('') || '<span class="small">بدون</span>';
          var pct = Math.min(100, Math.round((u.used_today / Math.max(1, u.daily_limit)) * 100));
          html += '<tr><td><div style="font-weight:700">' + escapeHtml(u.display_name) + '</div><div class="small">@' + escapeHtml(u.username) + '</div></td>' +
            '<td><span class="badge ' + (u.enabled ? 'b-ready' : 'b-limit_reached') + '">' + (u.enabled ? 'مفعّل' : 'موقوف') + '</span> <span class="badge ' + (u.role === 'admin' ? 'b-admin' : 'b-missing_secret') + '">' + (u.role === 'admin' ? 'مدير' : 'مستخدم') + '</span><div class="small">جلسات: ' + u.active_sessions + '</div></td>' +
            '<td><strong>' + u.used_today + '</strong> / ' + u.daily_limit + '<div class="bar"><div style="width:' + pct + '%"></div></div></td>' +
            '<td style="max-width:250px">' + permsHtml + '</td>' +
            '<td><div class="row" style="flex-wrap:wrap"><button class="secondary xs" data-edit-user="' + escapeHtml(u.id) + '">تعديل</button><button class="secondary xs" data-toggle-user="' + escapeHtml(u.id) + '" data-next-en="' + (u.enabled ? '0' : '1') + '">' + (u.enabled ? 'إيقاف' : 'تفعيل') + '</button><button class="secondary xs" data-revoke-user="' + escapeHtml(u.id) + '">طرد</button><button class="danger" data-del-user="' + escapeHtml(u.id) + '">حذف</button></div></td></tr>';
        });
        tbody.innerHTML = html;
      } catch (e) { tbody.innerHTML = '<tr><td colspan="5" style="color:#f87171;padding:14px">' + escapeHtml(e.message) + '</td></tr>'; }
    }
    async function saveUserForm() {
      var editId = document.getElementById('editUserId').value.trim(), username = document.getElementById('uUsername').value.trim();
      var display_name = document.getElementById('uDisplayName').value.trim(), password = document.getElementById('uPassword').value;
      var role = document.getElementById('uRole').value, daily_limit = Number(document.getElementById('uDailyLimit').value || 50), permissions = collectPermissionsFromForm();
      try {
        if (editId) {
          var upd = { display_name: display_name, role: role, daily_limit: daily_limit, permissions: permissions };
          if (password.trim()) upd.password = password.trim();
          await apiFetch('/v1/admin/users/' + encodeURIComponent(editId), { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(upd) });
          toast('تم تحديث الحساب');
        } else {
          if (!username || !password) return toast('أدخل اسم المستخدم وكلمة المرور', true);
          await apiFetch('/v1/admin/users', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: username, display_name: display_name || username, password: password, role: role, daily_limit: daily_limit, permissions: permissions }) });
          toast('تم إنشاء الحساب');
        }
        resetUserForm(); await loadUsersPage();
      } catch (e) { toast(e.message, true); }
    }
    document.getElementById('usersTableBody').addEventListener('click', function(e) {
      var editBtn = e.target.closest('[data-edit-user]');
      if (editBtn) {
        var u = usersCache.find(function(x) { return x.id === editBtn.getAttribute('data-edit-user'); });
        if (!u) return;
        document.getElementById('editUserId').value = u.id; document.getElementById('userFormTitle').textContent = 'تعديل: @' + u.username;
        document.getElementById('saveUserBtn').textContent = 'حفظ التعديلات'; document.getElementById('cancelEditUserBtn').classList.remove('hidden');
        document.getElementById('uUsername').value = u.username; document.getElementById('uUsername').disabled = true;
        document.getElementById('uDisplayName').value = u.display_name; document.getElementById('uPassword').value = '';
        document.getElementById('uRole').value = u.role; document.getElementById('uDailyLimit').value = u.daily_limit;
        document.querySelectorAll('.perm-cb').forEach(function(cb) { cb.checked = Boolean(u.permissions && u.permissions[cb.getAttribute('data-perm')]); });
        onUserRoleChange(); document.getElementById('usersView').scrollTop = 0; return;
      }
      var togBtn = e.target.closest('[data-toggle-user]');
      if (togBtn) { apiFetch('/v1/admin/users/' + encodeURIComponent(togBtn.getAttribute('data-toggle-user')), { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ enabled: togBtn.getAttribute('data-next-en') === '1' }) }).then(function() { loadUsersPage(); }).catch(function(err) { toast(err.message, true); }); return; }
      var revBtn = e.target.closest('[data-revoke-user]');
      if (revBtn) { apiFetch('/v1/admin/users/' + encodeURIComponent(revBtn.getAttribute('data-revoke-user')) + '/revoke', { method: 'POST' }).then(function() { toast('تم إنهاء الجلسات'); loadUsersPage(); }).catch(function(err) { toast(err.message, true); }); return; }
      var delBtn = e.target.closest('[data-del-user]');
      if (delBtn && confirm('حذف هذا الحساب نهائياً؟')) { apiFetch('/v1/admin/users/' + encodeURIComponent(delBtn.getAttribute('data-del-user')), { method: 'DELETE' }).then(function() { toast('تم الحذف'); loadUsersPage(); }).catch(function(err) { toast(err.message, true); }); }
    });

    // ==================== الحالة والعدّادات والحصة ====================
    async function refreshStatus() {
      var data = await apiFetch('/status');
      lastStatusData = data; allProvidersCache = data.providers || [];
      document.getElementById('dateUtcLabel').textContent = 'UTC: ' + (data.date_utc || '');
      if (currentUser && data.user_usage) { currentUser.used_today = data.user_usage.used_today; currentUser.daily_limit = data.user_usage.daily_limit; applyUserPermissionsUI(); }
      if (data.summary) { document.getElementById('statReady').textContent = data.summary.ready_count; document.getElementById('statCooldown').textContent = data.summary.cooldown_count; document.getElementById('statReqs').textContent = data.summary.total_requests_today; }
      var sel = document.getElementById('manualModel'), prevVal = sel.value, opts = '';
      allProvidersCache.forEach(function(p) { if (p.configured && p.tasks && (p.tasks.indexOf('chat') !== -1 || p.tasks.indexOf('code') !== -1 || p.tasks.indexOf('vision') !== -1)) opts += '<option value="' + escapeHtml(p.id) + '">' + escapeHtml(p.name) + '</option>'; });
      sel.innerHTML = opts; if (prevVal) sel.value = prevVal;
      if (!data.restricted) { renderProvidersList(); if (document.getElementById('quotaModal').classList.contains('open')) renderQuotaModal(); }
    }
    function renderProvidersList() {
      var q = (document.getElementById('providerFilter').value || '').trim().toLowerCase(), html = '';
      allProvidersCache.forEach(function(p) {
        if (q && (p.name + ' ' + p.model + ' ' + p.id).toLowerCase().indexOf(q) === -1) return;
        var pct = p.safe_limit ? Math.min(100, Math.round((p.used_today / p.safe_limit) * 100)) : 0, extra = p.cooldown_remaining_sec > 0 ? (' ' + p.cooldown_remaining_sec + 's') : '';
        html += '<div class="provider-row"><div style="display:flex;justify-content:space-between;align-items:center;gap:6px"><strong style="font-size:12px">' + escapeHtml(p.name) + '</strong><span class="badge b-' + escapeHtml(p.status) + '">' + escapeHtml(p.status) + extra + '</span></div>' +
          '<div class="small" style="display:flex;justify-content:space-between;margin-top:3px"><span>' + escapeHtml(p.model) + '</span><span>' + (p.used_today || 0) + ' / ' + (p.safe_limit || 0) + '</span></div>' +
          '<div class="bar"><div style="width:' + pct + '%"></div></div>' + (p.last_error ? ('<div class="err-line">' + escapeHtml(p.last_error) + '</div>') : '') + '</div>';
      });
      document.getElementById('providersCounters').innerHTML = html || '<span class="small">لا توجد نتائج.</span>';
    }
    async function resetAllCooldowns() { try { await apiFetch('/v1/admin/reset-cooldown', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({}) }); await refreshStatus(); toast('تم فك التوقف المؤقت'); } catch (e) { toast(e.message, true); } }
    async function openQuotaModal() { document.getElementById('quotaModal').classList.add('open'); if (lastStatusData) renderQuotaModal(); await refreshQuotaModal(); }
    async function refreshQuotaModal() { try { await refreshStatus(); renderQuotaModal(); } catch (e) { toast(e.message, true); } }
    function setQuotaFilter(f, btn) { currentQuotaFilter = f; if (btn) { btn.parentNode.querySelectorAll('.tab').forEach(function(b) { b.classList.remove('active'); }); btn.classList.add('active'); } renderQuotaModal(); }
    function renderQuotaModal() {
      if (!lastStatusData || lastStatusData.restricted) return;
      var s = lastStatusData.summary || {}, providers = lastStatusData.providers || [];
      document.getElementById('quotaResetInfo').textContent = 'تاريخ UTC: ' + (lastStatusData.date_utc || '') + ' — التصفير بعد: ' + formatResetTime(s.reset_in_sec);
      document.getElementById('qReqRem').textContent = formatNum(s.total_requests_remaining || 0); document.getElementById('qReqSub').textContent = formatNum(s.total_requests_today || 0) + ' / ' + formatNum(s.total_requests_limit || 0);
      document.getElementById('qTokRem').textContent = formatNum(s.total_tokens_remaining || 0); document.getElementById('qTokSub').textContent = formatNum(s.total_tokens_today || 0) + ' / ' + formatNum(s.total_tokens_limit || 0);
      document.getElementById('qUsedToday').textContent = formatNum(s.total_requests_today || 0); document.getElementById('qTokUsedSub').textContent = formatNum(s.total_tokens_today || 0) + ' توكن';
      document.getElementById('qReadyCount').textContent = String(s.ready_count || 0); document.getElementById('qCoolSub').textContent = String(s.cooldown_count || 0) + ' متوقف';
      var filtered = providers.filter(function(p) {
        if (currentQuotaFilter === 'configured') return p.configured; if (currentQuotaFilter === 'custom') return p.is_custom;
        if (currentQuotaFilter === 'chat') return p.configured && p.tasks && (p.tasks.indexOf('chat') !== -1 || p.tasks.indexOf('code') !== -1);
        if (currentQuotaFilter === 'media') return p.configured && p.tasks && (p.tasks.indexOf('vision') !== -1 || p.tasks.indexOf('image') !== -1 || p.tasks.indexOf('video') !== -1 || p.tasks.indexOf('tts') !== -1);
        return true;
      });
      var rows = '';
      filtered.forEach(function(p) {
        var reqPct = p.safe_limit > 0 ? Math.min(100, Math.round((p.used_today / p.safe_limit) * 100)) : 0, extra = p.cooldown_remaining_sec > 0 ? (' ' + p.cooldown_remaining_sec + 's') : '';
        var tokCell = p.safe_token_limit > 0 ? ('<div style="display:flex;justify-content:space-between;gap:6px"><strong style="color:var(--accent)">' + formatNum(p.remaining_tokens) + '</strong><span class="small">' + formatNum(p.tokens_today) + ' / ' + formatNum(p.safe_token_limit) + '</span></div><div class="bar"><div style="width:' + Math.min(100, Math.round((p.tokens_today / p.safe_token_limit) * 100)) + '%"></div></div>') : '<span class="small">حسب الطلب فقط</span>';
        rows += '<tr><td><div style="font-weight:600">' + escapeHtml(p.name) + '</div><div class="small">' + escapeHtml(p.model) + '</div></td><td><span class="badge b-' + escapeHtml(p.status) + '">' + escapeHtml(p.status) + extra + '</span></td><td><div style="display:flex;justify-content:space-between;gap:6px"><strong style="color:#4ade80">' + formatNum(p.remaining) + '</strong><span class="small">' + formatNum(p.used_today) + ' / ' + formatNum(p.safe_limit) + '</span></div><div class="bar"><div style="width:' + reqPct + '%"></div></div></td><td>' + tokCell + '</td></tr>';
      });
      document.getElementById('quotaTableBody').innerHTML = rows || '<tr><td colspan="4" style="text-align:center;padding:16px" class="small">لا توجد نتائج.</td></tr>';
    }

    // ==================== السكيلز والموديلات المخصصة ====================
    async function loadSkills() {
      var data = await apiFetch('/v1/skills'); skillsCache = data.skills || [];
      var sel = document.getElementById('activeSkillSelect'), prev = sel.value, opts = '<option value="">بدون سكيل</option>';
      skillsCache.forEach(function(s) { opts += '<option value="' + escapeHtml(s.slug) + '">/' + escapeHtml(s.slug) + ' — ' + escapeHtml(s.name) + '</option>'; });
      sel.innerHTML = opts; if (prev) sel.value = prev; renderSkillsModalList();
    }
    function openSkillsModal() { document.getElementById('skillsModal').classList.add('open'); loadSkills(); }
    function renderSkillsModalList() {
      var list = document.getElementById('skillsList');
      if (!skillsCache.length) { list.innerHTML = '<span class="small">لا توجد سكيلز.</span>'; return; }
      list.innerHTML = skillsCache.map(function(s) {
        return '<div class="list-item-card"><div style="flex:1"><div><strong style="color:var(--accent)">/' + escapeHtml(s.slug) + '</strong> — <strong>' + escapeHtml(s.name) + '</strong></div><div class="small">' + escapeHtml(s.description || '') + '</div></div><div class="row"><button class="secondary xs" data-use-skill="' + escapeHtml(s.slug) + '">تفعيل</button><button class="secondary xs" data-edit-skill="' + escapeHtml(s.slug) + '">تعديل</button><button class="danger" data-del-skill="' + escapeHtml(s.slug) + '">حذف</button></div></div>';
      }).join('');
    }
    document.getElementById('skillsList').addEventListener('click', function(e) {
      var u = e.target.closest('[data-use-skill]'); if (u) { document.getElementById('activeSkillSelect').value = u.getAttribute('data-use-skill'); closeModal('skillsModal'); toast('تم التفعيل'); return; }
      var ed = e.target.closest('[data-edit-skill]'); if (ed) { var sk = skillsCache.find(function(x) { return x.slug === ed.getAttribute('data-edit-skill'); }); if (sk) { document.getElementById('skSlug').value = sk.slug; document.getElementById('skName').value = sk.name; document.getElementById('skDesc').value = sk.description || ''; document.getElementById('skPrompt').value = sk.system_prompt || ''; document.getElementById('skModel').value = sk.preferred_model || 'auto'; document.getElementById('skTemp').value = sk.temperature != null ? sk.temperature : 0.7; } return; }
      var dl = e.target.closest('[data-del-skill]'); if (dl && confirm('حذف هذا السكيل؟')) apiFetch('/v1/skills/' + encodeURIComponent(dl.getAttribute('data-del-skill')), { method: 'DELETE' }).then(function() { loadSkills(); toast('تم الحذف'); });
    });
    async function saveSkillForm() {
      var p = { slug: document.getElementById('skSlug').value.trim(), name: document.getElementById('skName').value.trim(), description: document.getElementById('skDesc').value.trim(), system_prompt: document.getElementById('skPrompt').value.trim(), preferred_model: document.getElementById('skModel').value, temperature: Number(document.getElementById('skTemp').value || 0.7) };
      if (!p.slug || !p.name || !p.system_prompt) return toast('أكمل الحقول المطلوبة', true);
      try { await apiFetch('/v1/skills', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(p) }); document.getElementById('skSlug').value = ''; document.getElementById('skName').value = ''; document.getElementById('skDesc').value = ''; document.getElementById('skPrompt').value = ''; await loadSkills(); toast('تم الحفظ'); } catch (e) { toast(e.message, true); }
    }

    function openModelsModal() { document.getElementById('modelsModal').classList.add('open'); loadCustomModels(); }
    async function loadCustomModels() {
      var list = document.getElementById('customModelsList'); list.innerHTML = '<span class="small">جاري التحميل...</span>';
      try {
        var arr = (await apiFetch('/v1/custom-models')).custom_models || [];
        list.innerHTML = arr.length ? arr.map(function(m) {
          return '<div class="list-item-card"><div style="flex:1"><div><strong>' + escapeHtml(m.name) + '</strong> <span class="badge ' + (m.enabled ? 'b-ready' : 'b-missing_secret') + '">' + (m.enabled ? 'مفعّل' : 'موقوف') + '</span></div><div class="small">' + escapeHtml(m.model) + ' &bull; ' + escapeHtml(m.endpoint) + '</div></div><div class="row"><button class="secondary xs" data-toggle-cm="' + escapeHtml(m.id) + '" data-next-en="' + (m.enabled ? '0' : '1') + '">' + (m.enabled ? 'إيقاف' : 'تفعيل') + '</button><button class="danger" data-del-cm="' + escapeHtml(m.id) + '">حذف</button></div></div>';
        }).join('') : '<span class="small">لا توجد موديلات مخصصة.</span>';
      } catch (e) { list.innerHTML = '<span class="small" style="color:#f87171">' + escapeHtml(e.message) + '</span>'; }
    }
    document.getElementById('customModelsList').addEventListener('click', function(e) {
      var tog = e.target.closest('[data-toggle-cm]'); if (tog) { apiFetch('/v1/custom-models/' + encodeURIComponent(tog.getAttribute('data-toggle-cm')), { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ enabled: tog.getAttribute('data-next-en') === '1' }) }).then(function() { loadCustomModels(); refreshStatus(); }); return; }
      var del = e.target.closest('[data-del-cm]'); if (del && confirm('حذف هذا الموديل؟')) apiFetch('/v1/custom-models/' + encodeURIComponent(del.getAttribute('data-del-cm')), { method: 'DELETE' }).then(function() { loadCustomModels(); refreshStatus(); toast('تم الحذف'); });
    });
    async function saveCustomModelForm() {
      var p = { name: document.getElementById('cmName').value.trim(), model: document.getElementById('cmModel').value.trim(), endpoint: document.getElementById('cmEndpoint').value.trim(), api_key: document.getElementById('cmKey').value.trim(), tasks: document.getElementById('cmTasks').value.trim() || 'chat,code', daily_limit: Number(document.getElementById('cmLimit').value || 500), daily_token_limit: Number(document.getElementById('cmTokLimit').value || 250000), include_in_auto: document.getElementById('cmInAuto').checked };
      if (!p.name || !p.model || !p.endpoint || !p.api_key) return toast('أكمل الحقول المطلوبة', true);
      try { await apiFetch('/v1/custom-models', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(p) }); document.getElementById('cmName').value = ''; document.getElementById('cmModel').value = ''; document.getElementById('cmEndpoint').value = ''; document.getElementById('cmKey').value = ''; await Promise.all([loadCustomModels(), refreshStatus()]); toast('تمت الإضافة'); } catch (e) { toast(e.message, true); }
    }

    // ==================== المشاريع والرسائل والوسائط ====================
    function openArtifactPreview(codeStr) { currentArtifactHtml = codeStr; var f = document.getElementById('artifactFrame'); f.style.width = '100%'; f.srcdoc = codeStr; document.getElementById('artifactModal').classList.add('open'); }
    function setArtifactSize(w) { document.getElementById('artifactFrame').style.width = w; }
    function downloadArtifactHtml() { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([currentArtifactHtml], { type: 'text/html;charset=utf-8' })); a.download = 'artifact_' + Date.now() + '.html'; a.click(); }

    async function loadProjects(reloadMessages) {
      var data = await apiFetch('/v1/projects'), list = document.getElementById('projectsList');
      if (!data.projects.length) { list.innerHTML = '<span class="small">لا توجد مشاريع بعد.</span>'; if (reloadMessages) { currentProjectGithub = null; renderGithubActiveBar(); renderEmptyState(); } return; }
      list.innerHTML = data.projects.map(function(p) {
        var ghBadge = p.gh_repo ? ' <span class="badge b-admin">GH</span>' : '';
        return '<div class="project-item' + (p.id === currentProjectId ? ' active' : '') + '" data-proj-id="' + escapeHtml(p.id) + '"><div style="min-width:0"><div class="project-name">' + escapeHtml(p.name) + ghBadge + '</div><div class="small">' + p.message_count + ' رسالة</div></div><div class="row"><button class="ghost" data-ren-id="' + escapeHtml(p.id) + '" data-ren-name="' + escapeHtml(p.name) + '">&#9998;</button><button class="danger" data-del-id="' + escapeHtml(p.id) + '">&times;</button></div></div>';
      }).join('');
      if (reloadMessages) { if (currentProjectId) await loadProjectMessages(currentProjectId); else { currentProjectGithub = null; renderGithubActiveBar(); renderEmptyState(); } }
    }

    function renderEmptyState() {
      document.getElementById('messages').innerHTML = '<div class="empty-state"><h2>مرحباً بك في AI Shami Gateway Pro</h2><div class="small">' +
        (currentProjectGithub ? ('هذا المشروع مرتبط بمستودع GitHub (' + escapeHtml(currentProjectGithub.owner + '/' + currentProjectGithub.repo) + '). اسأل أي سؤال عن الكود أو اطلب تعديلاً عليه مباشرة!') : 'اختر مشروعاً أو ابدأ محادثة جديدة الآن.') +
        '</div><div class="quick-prompts">' +
        (currentProjectGithub
          ? '<span class="chip" data-q="لخّص لي بنية هذا المشروع ووظيفة أهم الملفات فيه">تحليل بنية المشروع</span><span class="chip" data-q="راجع الكود واستخرج أي أخطاء محتملة أو تحسينات أمنية وأدائية">مراجعة الأخطاء والأمان</span>'
          : '<span class="chip" data-q="/artifact صمّم آلة حاسبة عربية عصرية بتصميم داكن">تجربة Artifact حي</span><span class="chip" data-q="/code اكتب دالة Python للتحقق من البريد الإلكتروني">سكيل /code</span>') +
        '</div></div>';
    }

    document.getElementById('projectsList').addEventListener('click', function(e) {
      var del = e.target.closest('[data-del-id]'); if (del) { e.stopPropagation(); deleteProject(del.getAttribute('data-del-id')); return; }
      var ren = e.target.closest('[data-ren-id]'); if (ren) { e.stopPropagation(); renameProject(ren.getAttribute('data-ren-id'), ren.getAttribute('data-ren-name')); return; }
      var item = e.target.closest('[data-proj-id]'); if (item) { selectProject(item.getAttribute('data-proj-id')); document.getElementById('sidebar').classList.remove('open'); }
    });
    document.getElementById('messages').addEventListener('click', function(e) {
      var chip = e.target.closest('[data-q]'); if (chip) { document.getElementById('promptInput').value = chip.getAttribute('data-q'); sendRequest(); return; }
      var art = e.target.closest('.preview-artifact-btn'); if (art) { openArtifactPreview(art.closest('.code-wrap').querySelector('code').textContent || ''); return; }
      var cc = e.target.closest('.copy-code-btn'); if (cc) { navigator.clipboard.writeText(cc.closest('.code-wrap').querySelector('code').textContent || '').then(function() { toast('تم نسخ الكود'); }); return; }
      var cm = e.target.closest('.copy-msg-btn'); if (cm) navigator.clipboard.writeText(cm.getAttribute('data-raw') || '').then(function() { toast('تم نسخ الرد'); });
    });

    async function createProject() { var name = prompt('اسم المشروع الجديد:', 'مشروع جديد'); if (!name) return; try { var c = await apiFetch('/v1/projects', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: name }) }); await selectProject(c.id); } catch (e) { toast(e.message, true); } }
    async function renameProject(id, oldName) { var name = prompt('الاسم الجديد:', oldName || ''); if (!name || name === oldName) return; try { await apiFetch('/v1/projects/' + encodeURIComponent(id), { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: name }) }); await loadProjects(false); } catch (e) { toast(e.message, true); } }
    async function clearCurrentProject() { if (!currentProjectId || !confirm('تفريغ رسائل المشروع الحالي؟')) return; try { await apiFetch('/v1/projects/' + encodeURIComponent(currentProjectId) + '/messages', { method: 'DELETE' }); currentProjectMessages = []; renderEmptyState(); await loadProjects(false); } catch (e) { toast(e.message, true); } }
    async function deleteProject(id) { if (!confirm('حذف هذا المشروع نهائياً؟')) return; try { await apiFetch('/v1/projects/' + encodeURIComponent(id), { method: 'DELETE' }); if (currentProjectId === id) { currentProjectId = ''; currentProjectMessages = []; currentProjectGithub = null; renderGithubActiveBar(); localStorage.removeItem('gw_project_id'); renderEmptyState(); } await loadProjects(false); } catch (e) { toast(e.message, true); } }
    async function selectProject(id) { currentProjectId = id; localStorage.setItem('gw_project_id', id); if (activeTab === 'users' || activeTab === 'gallery' || activeTab === 'github') setModeTab('chat', document.getElementById('tabChat')); await loadProjectMessages(id); await loadProjects(false); }
    async function loadProjectMessages(id) {
      try {
        var data = await apiFetch('/v1/projects/' + encodeURIComponent(id) + '/messages');
        currentProjectMessages = data.messages || [];
        currentProjectGithub = data.github_link || null;
        includeGithubInChat = true;
        renderGithubActiveBar();
        var box = document.getElementById('messages'); box.innerHTML = '';
        if (!currentProjectMessages.length) { renderEmptyState(); return; }
        currentProjectMessages.forEach(function(m) { appendMessage(m.role, m.content, { provider: m.provider, model: m.model, mediaId: m.media_id, mediaType: m.media_file_type }); });
      } catch (e) { currentProjectId = ''; currentProjectGithub = null; renderGithubActiveBar(); localStorage.removeItem('gw_project_id'); renderEmptyState(); }
    }
    function exportCurrentProject() {
      if (!currentProjectMessages.length) return toast('لا توجد رسائل للتصدير', true);
      var md = '# تصدير محادثة (' + currentProjectId + ')' + NL + NL;
      currentProjectMessages.forEach(function(m) { md += '### ' + (m.role === 'user' ? 'المستخدم' : ('المساعد (' + (m.model || 'AI') + ')')) + NL + m.content + NL + NL + '---' + NL + NL; });
      var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([md], { type: 'text/markdown;charset=utf-8' })); a.download = (currentProjectId || 'chat') + '.md'; a.click();
    }

  function appendMessage(role, text, info) {
      info = info || {};
      var box = document.getElementById('messages'), empty = box.querySelector('.empty-state'); if (empty) empty.remove();
      var div = document.createElement('div'); div.className = 'msg ' + role;
      var inner = '<div class="msg-body">' + (role === 'assistant' ? renderMarkdown(text) : renderInlineMarkdown(text)) + '</div>';
      if (info.mediaId) {
        var src = API_BASE + '/v1/media/' + encodeURIComponent(info.mediaId) + '?key=' + encodeURIComponent(getKey());
        if (info.mediaType === 'image') inner += '<img class="preview" src="' + src + '" alt="image" />';
        else if (info.mediaType === 'video') inner += '<video class="preview" controls src="' + src + '"></video>';
        else if (info.mediaType === 'audio') inner += '<audio class="preview" controls src="' + src + '"></audio>';
        else inner += '<div class="small" style="margin-top:6px"><a href="' + src + '" target="_blank" style="color:var(--accent)">فتح المرفق</a></div>';
      }
      if (role === 'assistant') {
        var skippedText = (info.skipped || []).map(function(s) { return s.provider + ' (' + s.reason + ')'; }).join(' | ');
        var pluginsText = (info.pluginsUsed && info.pluginsUsed.length) ? info.pluginsUsed.join(', ') : '';
        inner += '<div class="meta"><div class="meta-tags">' +
          (info.provider ? ('<span class="meta-pill">' + escapeHtml(info.provider) + '</span>') : '') +
          (info.model ? ('<span class="meta-pill">' + escapeHtml(info.model) + '</span>') : '') +
          (info.skillName ? ('<span class="meta-pill skill-pill">Skill: ' + escapeHtml(info.skillName) + '</span>') : '') +
          (pluginsText ? ('<span class="meta-pill">Plugins: ' + escapeHtml(pluginsText) + '</span>') : '') +
          (info.latencyMs ? ('<span class="meta-pill">' + (info.latencyMs / 1000).toFixed(2) + 's</span>') : '') +
          '</div><button class="ghost copy-msg-btn" type="button" data-raw="' + escapeHtml(text) + '">نسخ</button>' +
          (skippedText ? ('<div class="skipped-box">تم تخطّي: ' + escapeHtml(skippedText) + '</div>') : '') + '</div>';
      }
      div.innerHTML = inner; box.appendChild(div); box.scrollTop = box.scrollHeight;
      return div;
    }

    function renderAttachChip() {
      var wrap = document.getElementById('attachChipWrap');
      if (!wrap) return;
      if (!attachedMedia) { wrap.innerHTML = ''; return; }
      wrap.innerHTML = '<span class="attach-chip"><span>' + escapeHtml(attachedMedia.file_name || attachedMedia.media_id) + '</span><button class="ghost" style="padding:0 4px;color:#fff" onclick="clearAttachment()">&times;</button></span>';
    }

    function clearAttachment() {
      attachedMedia = null;
      var fi = document.getElementById('fileInput'); if (fi) fi.value = '';
      renderAttachChip();
    }

    async function uploadFileObject(file) {
      if (!file) return;
      var wrap = document.getElementById('attachChipWrap');
      if (wrap) wrap.innerHTML = '<span class="small">جاري الرفع...</span>';
      try {
        var form = new FormData(); form.append('file', file);
        if (currentProjectId) form.append('project_id', currentProjectId);
        attachedMedia = await apiFetch('/v1/media/upload', { method: 'POST', body: form });
        renderAttachChip(); toast('تم رفع الملف');
      } catch (e) { if (wrap) wrap.innerHTML = ''; toast(e.message, true); }
    }

    function uploadAttachment() {
      var fi = document.getElementById('fileInput');
      if (fi && fi.files && fi.files[0]) uploadFileObject(fi.files[0]);
    }

    async function enhanceCurrentPrompt() {
      var input = document.getElementById('promptInput'), text = input.value.trim();
      if (!text) return toast('اكتب فكرة أولاً', true);
      var btn = document.getElementById('enhanceBtn'); btn.disabled = true; btn.textContent = '...';
      try {
        var data = await apiFetch('/v1/tools/enhance', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: text, mode: activeTab }) });
        input.value = data.enhanced_prompt || text; toast('تم تحسين الأمر'); await refreshStatus();
      } catch (e) { toast(e.message, true); } finally { btn.disabled = false; btn.textContent = 'تحسين'; }
    }

    var composerBox = document.getElementById('composerBox');
    if (composerBox) {
      composerBox.addEventListener('dragover', function(e) { e.preventDefault(); composerBox.classList.add('dragover'); });
      composerBox.addEventListener('dragleave', function() { composerBox.classList.remove('dragover'); });
      composerBox.addEventListener('drop', function(e) { e.preventDefault(); composerBox.classList.remove('dragover'); if (e.dataTransfer.files && e.dataTransfer.files[0]) uploadFileObject(e.dataTransfer.files[0]); });
    }
    var promptEl = document.getElementById('promptInput');
    if (promptEl) {
      promptEl.addEventListener('paste', function(e) {
        var items = (e.clipboardData || {}).items || [];
        for (var i = 0; i < items.length; i++) if (items[i].kind === 'file') { var f = items[i].getAsFile(); if (f) { uploadFileObject(f); break; } }
      });
      promptEl.addEventListener('keydown', function(e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendRequest(); } });
    }
    var keyEl = document.getElementById('keyInput');
    if (keyEl) keyEl.addEventListener('keydown', function(e) { if (e.key === 'Enter') submitKey(); });
    var passEl = document.getElementById('loginPassword');
    if (passEl) passEl.addEventListener('keydown', function(e) { if (e.key === 'Enter') submitUserLogin(); });

    async function sendRequest() {
      var input = document.getElementById('promptInput'), text = input.value.trim();
      if (!text && !attachedMedia) return;
      var btn = document.getElementById('sendBtn'); btn.disabled = true;
      var t0 = Date.now(), timerEl = appendMessage('assistant', 'جاري المعالجة...');
      var tick = setInterval(function() { timerEl.querySelector('.msg-body').textContent = 'جاري الانتظار (' + ((Date.now() - t0) / 1000).toFixed(1) + ' ثانية)...'; }, 200);

      try {
        if (activeTab === 'chat') {
          var modeVal = document.getElementById('routingMode').value;
          var model = modeVal === 'manual' ? document.getElementById('manualModel').value : modeVal;
          var sysPrompt = document.getElementById('systemPromptInput').value.trim();
          timerEl.remove();
          appendMessage('user', text || '[مرفق]', { mediaId: attachedMedia ? attachedMedia.media_id : null, mediaType: attachedMedia ? attachedMedia.file_type : null });
          document.getElementById('messages').appendChild(timerEl);

          var payload = {
            model: model,
            temperature: Number(document.getElementById('tempInput').value || 0.7),
            max_tokens: Number(document.getElementById('maxTokensInput').value || 2048),
            skill: document.getElementById('activeSkillSelect').value || undefined,
            plugins: activePlugins,
            project_id: currentProjectId || undefined,
            media_ids: attachedMedia ? [attachedMedia.media_id] : [],
            messages: [{ role: 'user', content: text }],
          };
          if (sysPrompt) payload.system_prompt = sysPrompt;

          var data = await apiFetch('/v1/chat/completions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
          clearInterval(tick); timerEl.remove();
          currentProjectId = data.gateway.project_id; localStorage.setItem('gw_project_id', currentProjectId); clearAttachment();
          var replyText = data.choices[0].message.content;
          currentProjectMessages.push({ role: 'user', content: text }, { role: 'assistant', content: replyText, model: data.gateway.model });
          appendMessage('assistant', replyText, { provider: data.gateway.provider_name, model: data.gateway.model, skillName: data.gateway.skill ? data.gateway.skill.name : '', pluginsUsed: data.gateway.plugins_used || [], latencyMs: data.gateway.latency_ms, skipped: data.gateway.skipped });
        } else if (activeTab === 'image') {
          timerEl.remove();
          appendMessage('user', '[صورة]: ' + text);
          document.getElementById('messages').appendChild(timerEl);
          var imgData = await apiFetch('/v1/images/generations', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              prompt: text,
              engine: document.getElementById('imgEngine') ? document.getElementById('imgEngine').value : 'auto',
              aspect_ratio: document.getElementById('imgAspect') ? document.getElementById('imgAspect').value : '1:1',
              steps: Number((document.getElementById('fluxSteps') && document.getElementById('fluxSteps').value) || 4),
              project_id: currentProjectId || undefined,
            }),
          });
          clearInterval(tick);
          timerEl.remove();
          appendMessage('assistant', 'تم توليد الصورة وحفظها في R2:', {
            provider: imgData.gateway.provider_name,
            model: imgData.gateway.model,
            latencyMs: imgData.gateway.latency_ms,
            skipped: imgData.gateway.skipped,
            mediaId: imgData.data[0].media_id,
            mediaType: 'image',
          });
        } else if (activeTab === 'video') {
          timerEl.remove(); appendMessage('user', '[LTX-Video]: ' + text); document.getElementById('messages').appendChild(timerEl);
          var vidData = await apiFetch('/v1/videos/generations', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prompt: text, project_id: currentProjectId || undefined }) });
          clearInterval(tick); timerEl.remove();
          appendMessage('assistant', 'تم توليد الفيديو عبر LTX-Video وحفظه في R2:', { provider: vidData.gateway.provider_name, model: vidData.gateway.model, latencyMs: vidData.gateway.latency_ms, skipped: vidData.gateway.skipped, mediaId: vidData.media_id, mediaType: 'video' });
        } else if (activeTab === 'tts') {
          var voice = document.getElementById('ttsVoice').value;
          timerEl.remove(); appendMessage('user', '[Gemini TTS - ' + voice + ']: ' + text); document.getElementById('messages').appendChild(timerEl);
          var ttsData = await apiFetch('/v1/audio/speech', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ input: text, voice: voice, style: document.getElementById('ttsStyle').value.trim() || undefined, project_id: currentProjectId || undefined }) });
          clearInterval(tick); timerEl.remove();
          appendMessage('assistant', 'تم توليد التعليق الصوتي وحفظه في R2:', { provider: ttsData.gateway.provider_name, model: ttsData.gateway.model, latencyMs: ttsData.gateway.latency_ms, skipped: ttsData.gateway.skipped, mediaId: ttsData.media_id, mediaType: 'audio' });
        }
        input.value = '';
        await Promise.all([refreshStatus(), loadProjects(false)]);
      } catch (e) {
        clearInterval(tick); timerEl.remove(); toast(e.message, true); await refreshStatus().catch(function() {});
      } finally { btn.disabled = false; }
    }

    async function loadGallery() {
      var grid = document.getElementById('galleryGrid');
      if (!grid) return;
      grid.innerHTML = '<span class="small">جاري التحميل...</span>';
      try {
        var t = document.getElementById('galleryFilter').value;
        var data = await apiFetch('/v1/media' + (t ? ('?type=' + encodeURIComponent(t)) : ''));
        if (!data.media.length) { grid.innerHTML = '<span class="small">لا توجد ملفات محفوظة في R2.</span>'; return; }
        var html = '';
        data.media.forEach(function(m) {
          var src = API_BASE + '/v1/media/' + encodeURIComponent(m.id) + '?key=' + encodeURIComponent(getKey());
          var preview = '<div class="small">' + escapeHtml(m.file_type.toUpperCase()) + '</div>';
          if (m.file_type === 'image') preview = '<img src="' + src + '" loading="lazy" />';
          else if (m.file_type === 'video') preview = '<video src="' + src + '" controls></video>';
          else if (m.file_type === 'audio') preview = '<audio src="' + src + '" controls style="width:92%"></audio>';
          html += '<div class="media-card"><div class="media-thumb">' + preview + '</div><div class="media-info"><div style="font-size:12px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + escapeHtml(m.file_name || m.id) + '</div><div class="small">' + formatBytes(m.size_bytes) + '</div><div class="row" style="justify-content:space-between;margin-top:4px"><a href="' + src + '" target="_blank" style="color:var(--accent);font-size:11.5px;text-decoration:none">فتح</a><button class="danger" data-del-media="' + escapeHtml(m.id) + '">حذف</button></div></div></div>';
        });
        grid.innerHTML = html;
      } catch (e) { grid.innerHTML = '<span class="small" style="color:#f87171">' + escapeHtml(e.message) + '</span>'; }
    }
    var gGrid = document.getElementById('galleryGrid');
    if (gGrid) {
      gGrid.addEventListener('click', function(e) {
        var d = e.target.closest('[data-del-media]');
        if (d && confirm('حذف هذا الملف نهائياً؟')) {
          apiFetch('/v1/media/' + encodeURIComponent(d.getAttribute('data-del-media')), { method: 'DELETE' }).then(function() { toast('تم الحذف'); loadGallery(); }).catch(function(err) { toast(err.message, true); });
        }
      });
    }

    function openApiModal() { document.getElementById('apiModal').classList.add('open'); showSnippet(currentSnippetKey, null); }
    function showSnippet(kind, btn) {
      currentSnippetKey = kind;
      if (btn) { btn.parentNode.querySelectorAll('.tab').forEach(function(b) { b.classList.remove('active'); }); btn.classList.add('active'); }
      var _NL = String.fromCharCode(10), _SQ = String.fromCharCode(39), _BS = String.fromCharCode(92);
      var base = API_BASE + '/v1', code = '';
      if (kind === 'curl') {
        document.getElementById('snippetLang').textContent = 'cURL';
        code = 'curl -X POST "' + base + '/chat/completions" ' + _BS + _NL + '  -H "Authorization: Bearer YOUR_GATEWAY_KEY" ' + _BS + _NL + '  -H "Content-Type: application/json" ' + _BS + _NL + '  -d ' + _SQ + '{"model":"auto","messages":[{"role":"user","content":"مرحبا"}]}' + _SQ;
      } else if (kind === 'python') {
        document.getElementById('snippetLang').textContent = 'Python (openai SDK)';
        code = 'from openai import OpenAI' + _NL + 'client = OpenAI(base_url="' + base + '", api_key="YOUR_GATEWAY_KEY")' + _NL + 'res = client.chat.completions.create(model="auto", messages=[{"role":"user","content":"مرحبا"}])' + _NL + 'print(res.choices[0].message.content)';
      } else if (kind === 'js') {
        document.getElementById('snippetLang').textContent = 'JavaScript';
        code = 'const res = await fetch("' + base + '/chat/completions", { method:"POST", headers:{"Authorization":"Bearer YOUR_GATEWAY_KEY","Content-Type":"application/json"}, body:JSON.stringify({model:"auto",messages:[{role:"user","content":"مرحبا"}]}) });' + _NL + 'console.log((await res.json()).choices[0].message.content);';
      } else if (kind === 'flutter') {
        document.getElementById('snippetLang').textContent = 'Flutter (Dio)';
        code = 'final dio = Dio(BaseOptions(baseUrl: "' + base + '", headers: {"Authorization": "Bearer YOUR_GATEWAY_KEY"}));' + _NL + 'final res = await dio.post("/chat/completions", data: {"model":"auto","messages":[{"role":"user","content":"مرحبا"}]});';
      }
      document.getElementById('snippetCode').textContent = code;
    }
    function copySnippet() { navigator.clipboard.writeText(document.getElementById('snippetCode').textContent || '').then(function() { toast('تم النسخ'); }); }

    (async function init() {
      if (getKey()) {
        try { await bootstrapSession(); } catch (e) { showAuthOverlay(''); }
      } else {
        showAuthOverlay('');
      }
    })();
  </script>
</body>
</html>`;