// @ts-nocheck
export const GATEWAY_CONFIG = {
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

export const DAILY_TOKEN_LIMITS = {
  groq_gpt_oss: 200_000,
  openrouter_nemotron: 100_000,
  nvidia_nemotron_lightning: 500_000,
  cf_chat: 250_000,
  cf_vision: 100_000,
  google_gemma4: 1_000_000,
  google_flash_lite: 1_000_000,
};

export const DEFAULT_USER_PERMISSIONS = {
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

export const ADMIN_PERMISSIONS = {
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
export const GEMINI_KEYS = [
  { suffix: '_6', label: 'SHAMIWOORK', secret: 'GEMINI_KEY_SHAMIWOORK', tier: 'pro',  dailyLimit: 10000, dailyTokenLimit: 10_000_000, ttsLimit: 1000 },
  { suffix: '_2', label: 'SHAMNETP',   secret: 'GEMINI_KEY_SHAMNETP',   tier: 'pro',  dailyLimit: 10000, dailyTokenLimit: 10_000_000, ttsLimit: 1000 },
  { suffix: '_3', label: 'BAYNANCISH', secret: 'GEMINI_KEY_BAYNANCISH', tier: 'pro',  dailyLimit: 10000, dailyTokenLimit: 10_000_000, ttsLimit: 1000 },
  { suffix: '_5', label: 'KLOKLOP6',   secret: 'GEMINI_KEY_KLOKLOP6',   tier: 'pro',  dailyLimit: 10000, dailyTokenLimit: 10_000_000, ttsLimit: 1000 },
  { suffix: '',   label: 'SHAMI313P',  secret: 'GEMINI_KEY_SHAMI313P',  tier: 'free', dailyLimit: 1500,  dailyTokenLimit: 1_000_000,  ttsLimit: 100  },
  { suffix: '_4', label: 'KLOKLOP8',   secret: 'GEMINI_KEY_KLOKLOP8',   tier: 'free', dailyLimit: 1500,  dailyTokenLimit: 1_000_000,  ttsLimit: 100  },
];

export const BASE_PROVIDERS = {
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

export const GEMMA4_IDS = GEMINI_KEYS.map((k) => `google_gemma4${k.suffix}`);
export const FLASH_LITE_IDS = GEMINI_KEYS.map((k) => `google_flash_lite${k.suffix}`);
export const TTS_IDS = GEMINI_KEYS.map((k) => `google_tts${k.suffix}`);
export const NANO_BANANA_IDS = GEMINI_KEYS.filter((k) => k.tier === 'pro').map((k) => `google_nano_banana${k.suffix}`);
export const NANO_BANANA_PRO_IDS = GEMINI_KEYS.filter((k) => k.tier === 'pro').map((k) => `google_nano_banana_pro${k.suffix}`);

export const BASE_ROUTING = {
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
  video: ['ltx_video_api', 'ltx_video_hf'],
  tts: [...TTS_IDS],
};

export const DEFAULT_SKILLS = [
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
