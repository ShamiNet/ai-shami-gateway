export const INDEX_HTML = `<!DOCTYPE html>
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

  <!-- نافذة رفع ملف إلى GitHub -->
  <div id="ghPushModal" class="overlay" onclick="if(event.target===this) closeModal('ghPushModal')">
    <div class="modal-box" style="max-width:740px">
      <div class="row" style="justify-content:space-between;flex-wrap:wrap">
        <div><strong style="color:var(--accent);font-size:15px">رفع تعديل إلى GitHub (Commit &amp; Push)</strong><div class="small" id="ghPushRepoInfo"></div></div>
        <button class="secondary xs" onclick="closeModal('ghPushModal')">إغلاق</button>
      </div>
      <div class="grid-2">
        <input id="ghPushPath" placeholder="مسار الملف (مثال: src/worker.js)" dir="ltr" />
        <input id="ghPushMessage" placeholder="رسالة الـ Commit" value="Update via AI Shami Gateway" />
      </div>
      <textarea id="ghPushContent" rows="13" dir="ltr" style="font-family:ui-monospace,Consolas,monospace;font-size:12.5px" placeholder="محتوى الملف الكامل..."></textarea>
      <div class="row" style="justify-content:space-between;flex-wrap:wrap">
        <label class="row small" style="cursor:pointer"><input id="ghPushSyncAfter" type="checkbox" checked /><span>تحديث سياق المشروع (Sync) بعد الرفع تلقائياً</span></label>
        <button id="ghPushSubmitBtn" onclick="submitGithubPush()" style="background:linear-gradient(135deg,#16a34a,#0d9488)">رفع إلى GitHub</button>
      </div>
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
          <button class="xs" type="button" style="background:linear-gradient(135deg,#16a34a,#0d9488)" onclick="openGithubPushModal('')">رفع ملف (Push)</button><button id="ghSyncBtn" class="secondary xs" type="button" onclick="syncCurrentGithubRepo()">تحديث (Sync)</button>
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
            ((currentUser && currentUser.is_admin && currentProjectGithub) ? '<button class="xs push-gh-btn" type="button" style="background:linear-gradient(135deg,#16a34a,#0d9488)">رفع لـ GitHub</button>' : '') +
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

    function openGithubPushModal(codeStr) {
      if (!currentProjectGithub) { toast('هذا المشروع غير مرتبط بمستودع GitHub', true); return; }
      document.getElementById('ghPushRepoInfo').textContent = currentProjectGithub.owner + '/' + currentProjectGithub.repo + ' (' + currentProjectGithub.branch + ')';
      document.getElementById('ghPushContent').value = codeStr || '';
      var guessed = '';
      var firstLine = String(codeStr || '').split(NL)[0] || '';
      var t = firstLine.trim();
      if (t.indexOf('//') === 0 || t.indexOf('/*') === 0) t = t.slice(2).trim();
      else if (t.indexOf('#') === 0) t = t.slice(1).trim();
      if (t.toLowerCase().indexOf('file:') === 0) t = t.slice(5).trim();
      var cand = t.split(' ')[0] || '';
      if (cand.indexOf('.') > 0 && cand.indexOf('..') === -1 && cand.length < 120) guessed = cand;
      var saved = localStorage.getItem('gw_last_push_path_' + currentProjectId) || '';
      document.getElementById('ghPushPath').value = guessed || saved;
      document.getElementById('ghPushMessage').value = 'Update via AI Shami Gateway';
      document.getElementById('ghPushModal').classList.add('open');
    }

    async function submitGithubPush() {
      if (!currentProjectGithub) return;
      var path = document.getElementById('ghPushPath').value.trim();
      var message = document.getElementById('ghPushMessage').value.trim() || ('Update ' + path);
      var content = document.getElementById('ghPushContent').value;
      var syncAfter = document.getElementById('ghPushSyncAfter').checked;
      if (!path) return toast('أدخل مسار الملف أولاً (مثل: src/worker.js)', true);
      var btn = document.getElementById('ghPushSubmitBtn');
      btn.disabled = true; btn.textContent = 'جاري الرفع...';
      try {
        var res = await apiFetch('/v1/github/push', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            project_id: currentProjectId,
            owner: currentProjectGithub.owner,
            repo: currentProjectGithub.repo,
            branch: currentProjectGithub.branch,
            path: path,
            message: message,
            content: content
          })
        });
        localStorage.setItem('gw_last_push_path_' + currentProjectId, res.path);
        closeModal('ghPushModal');
        toast((res.action === 'created' ? 'تم إنشاء ورفع ' : 'تم تحديث ') + res.path + ' على GitHub');
        if (syncAfter) await syncCurrentGithubRepo();
      } catch (e) { toast(e.message, true); }
      finally { btn.disabled = false; btn.textContent = 'رفع إلى GitHub'; }
    }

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
      var pg = e.target.closest('.push-gh-btn'); if (pg) { openGithubPushModal(pg.closest('.code-wrap').querySelector('code').textContent || ''); return; }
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
            include_github: includeGithubInChat,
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