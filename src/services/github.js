// @ts-nocheck
import { GATEWAY_CONFIG } from '../config/providers.js';
import { jsonResponse, arrayBufferToBase64 } from '../utils/helpers.js';
import {
  ensureProject,
  storeMediaInR2,
  fetchWithTimeout,
  extractReadableError,
} from './db.js';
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

export function githubHeaders(env, extra = {}) {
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

export function parseGithubRepoInput(rawInput, explicitBranch) {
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

export function isAllowedCodeFile(filePath, sizeBytes) {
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

export function scoreFilePriority(filePath) {
  const lower = filePath.toLowerCase();
  const base = lower.split('/').pop();
  if (base === 'readme.md') return 100;
  if (['package.json', 'pubspec.yaml', 'wrangler.toml', 'requirements.txt', 'pyproject.toml', 'dockerfile', 'schema.sql'].includes(base)) return 95;
  if (['worker.js', 'index.js', 'index.ts', 'main.dart', 'main.py', 'app.py', 'app.js', 'app.tsx', 'server.js'].includes(base)) return 90;
  if (lower.startsWith('lib/') || lower.startsWith('src/') || lower.startsWith('app/')) return 70;
  if (/\.(js|ts|tsx|jsx|py|dart|sql|html|css|json|yaml|yml|toml|md|sh)$/.test(lower)) return 50;
  return 20;
}

export async function handleGithubRepos(url, env) {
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

export async function handleGithubTree(request, env) {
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

export async function buildAndStoreGithubBundle(env, { owner, repo, branch, paths, projectId }) {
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

export async function handleGithubImport(request, env, auth) {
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

export async function handleGithubSync(projectId, env, auth) {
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

export async function handleGithubUnlink(projectId, env) {
  const link = await env.DB.prepare('SELECT media_id FROM project_github WHERE project_id = ?').bind(projectId).first();
  if (link?.media_id) {
    const meta = await env.DB.prepare('SELECT r2_key FROM media_files WHERE id = ?').bind(link.media_id).first();
    if (meta?.r2_key) await env.MEDIA.delete(meta.r2_key).catch(() => {});
    await env.DB.prepare('DELETE FROM media_files WHERE id = ?').bind(link.media_id).run();
  }
  await env.DB.prepare('DELETE FROM project_github WHERE project_id = ?').bind(projectId).run();
  return jsonResponse({ unlinked: true, project_id: projectId });
}

export async function handleGithubPush(request, env, auth) {
  if (!env.GITHUB_TOKEN || !String(env.GITHUB_TOKEN).trim()) {
    return jsonResponse({ error: { message: 'يجب إضافة GITHUB_TOKEN بصلاحية Contents (Read and write) في Cloudflare Secrets.' } }, 400);
  }
  const body = await request.json().catch(() => ({}));
  let owner = String(body.owner || '').trim();
  let repo = String(body.repo || '').trim();
  let branch = String(body.branch || '').trim();
  const projectId = String(body.project_id || '').trim();

  if ((!owner || !repo) && projectId) {
    const link = await env.DB.prepare('SELECT owner, repo, branch FROM project_github WHERE project_id = ?').bind(projectId).first();
    if (link) {
      owner = owner || link.owner;
      repo = repo || link.repo;
      branch = branch || link.branch;
    }
  }
  branch = branch || 'main';
  const filePath = String(body.path || '').trim().replace(/^\/+/, '');
  const content = typeof body.content === "string" ? body.content : "";
  const commitMsg = String(body.message || ('Update ' + filePath + ' via AI Shami Gateway')).trim().slice(0, 200);

  if (!owner || !repo || !filePath) {
    return jsonResponse({ error: { message: 'المستودع ومسار الملف (path) مطلوبان.' } }, 400);
  }
  if (filePath.includes('..')) {
    return jsonResponse({ error: { message: 'مسار الملف غير صالح.' } }, 400);
  }

  const encodedPath = filePath.split('/').map(encodeURIComponent).join('/');
  const baseUrl = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${encodedPath}`;

  let sha = null;
  const getRes = await fetchWithTimeout(`${baseUrl}?ref=${encodeURIComponent(branch)}`, { headers: githubHeaders(env) }, 15_000);
  if (getRes.ok) {
    const existing = await getRes.json().catch(() => ({}));
    sha = existing?.sha || null;
  } else if (getRes.status !== 404) {
    const errTxt = await getRes.text().catch(() => '');
    return jsonResponse({ error: { message: `تعذّر فحص الملف (${getRes.status}): ${extractReadableError(errTxt, getRes.status)}` } }, getRes.status);
  }

  const b64 = arrayBufferToBase64(new TextEncoder().encode(content));
  const payload = { message: commitMsg, content: b64, branch };
  if (sha) payload.sha = sha;

  const putRes = await fetchWithTimeout(baseUrl, {
    method: 'PUT',
    headers: githubHeaders(env, { 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload),
  }, 20_000);

  if (!putRes.ok) {
    const errTxt = await putRes.text().catch(() => '');
    const hint = putRes.status === 403 ? ' (تأكد أن GITHUB_TOKEN يملك صلاحية Contents: Read and write)' : '';
    return jsonResponse({ error: { message: `فشل الرفع إلى GitHub (${putRes.status}): ${extractReadableError(errTxt, putRes.status)}${hint}` } }, putRes.status);
  }

  const putData = await putRes.json().catch(() => ({}));
  return jsonResponse({
    ok: true,
    action: sha ? 'updated' : 'created',
    path: filePath,
    branch,
    commit_sha: putData?.commit?.sha || '',
    commit_url: putData?.commit?.html_url || '',
    file_url: putData?.content?.html_url || '',
  });
}
