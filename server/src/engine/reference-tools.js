import { z } from 'zod';
import { tool } from 'ai';
import dns from 'node:dns/promises';
import { isIP } from 'node:net';

const GITHUB_API = 'https://api.github.com';
const githubTreeCache = new Map();
const githubFileCache = new Map();
let githubFileCacheBytes = 0;
const maxGithubFileCacheBytes = 16 * 1024 * 1024;
const searchableExtensions = new Set([
  '.c', '.cc', '.cpp', '.cs', '.css', '.go', '.gradle', '.html', '.java', '.js', '.jsx', '.kt', '.kts',
  '.m', '.md', '.php', '.py', '.rb', '.rs', '.scss', '.sh', '.sql', '.swift', '.ts', '.tsx', '.vue', '.xml', '.yaml', '.yml',
]);
const skippedSegments = new Set(['.git', '.gradle', 'build', 'dist', 'node_modules', 'vendor', 'third_party', 'third-party']);

function boundedSignal(signal, timeoutMs) {
  const timeout = AbortSignal.timeout(timeoutMs);
  return signal ? AbortSignal.any([signal, timeout]) : timeout;
}

function decodeHtml(value) {
  return String(value || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&#(\d+);/g, (_match, number) => safeCodePoint(Number(number)))
    .replace(/&#x([\da-f]+);/gi, (_match, number) => safeCodePoint(parseInt(number, 16)))
    .replace(/\s+/g, ' ')
    .trim();
}

function safeCodePoint(value) {
  try { return Number.isInteger(value) && value >= 0 && value <= 0x10ffff ? String.fromCodePoint(value) : ' '; }
  catch { return ' '; }
}

function isPublicIPv4(address) {
  const parts = address.split('.').map(Number);
  if (parts.length !== 4 || parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) return false;
  const [a, b] = parts;
  return !(a === 0 || a === 10 || a === 127 || a >= 224
    || (a === 100 && b >= 64 && b <= 127)
    || (a === 169 && b === 254)
    || (a === 172 && b >= 16 && b <= 31)
    || (a === 192 && (b === 0 || b === 168))
    || (a === 198 && (b === 18 || b === 19)));
}

function isPublicIP(address) {
  const version = isIP(address);
  if (version === 4) return isPublicIPv4(address);
  if (version !== 6) return false;
  const normalized = address.toLowerCase().split('%')[0];
  if (normalized === '::' || normalized === '::1' || normalized.startsWith('fc') || normalized.startsWith('fd')
    || /^fe[89ab]/i.test(normalized) || normalized.startsWith('ff') || normalized.startsWith('2001:db8:')) return false;
  const mapped = normalized.match(/::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/i);
  if (mapped) return isPublicIPv4(mapped[1]);
  const hexMapped = normalized.match(/::ffff:([\da-f]{1,4}):([\da-f]{1,4})$/i);
  if (hexMapped) {
    const first = parseInt(hexMapped[1], 16);
    const second = parseInt(hexMapped[2], 16);
    return isPublicIPv4(`${first >> 8}.${first & 255}.${second >> 8}.${second & 255}`);
  }
  return normalized.startsWith('2') || normalized.startsWith('3');
}

async function assertPublicHttpsUrl(value) {
  let url;
  try { url = new URL(value); } catch { throw new Error('Adresse Web invalide.'); }
  const hostname = url.hostname.toLowerCase().replace(/\.$/, '');
  const secretQueryKey = [...url.searchParams.keys()].some((key) => /^(?:token|access_token|api_?key|key|auth|password|signature|sig|secret)$/i.test(key));
  if (url.protocol !== 'https:' || url.username || url.password || url.hash || secretQueryKey || (url.port && url.port !== '443')
    || !hostname || hostname === 'localhost' || hostname.endsWith('.localhost')
    || hostname.endsWith('.local') || hostname.endsWith('.internal') || hostname.endsWith('.test')
    || hostname.endsWith('.invalid') || hostname.endsWith('.example')) {
    throw new Error('La lecture est limitée aux pages HTTPS publiques.');
  }
  const literalVersion = isIP(hostname);
  const addresses = literalVersion ? [{ address: hostname }] : await dns.lookup(hostname, { all: true, verbatim: true }).catch(() => []);
  if (!addresses.length || addresses.some(({ address }) => !isPublicIP(address))) throw new Error('Cette adresse ne correspond pas à un hôte Internet public.');
  return url;
}

async function fetchPublicPage(rawUrl, signal) {
  let url = await assertPublicHttpsUrl(rawUrl);
  let response;
  for (let redirect = 0; redirect <= 4; redirect += 1) {
    response = await fetch(url, {
      redirect: 'manual',
      signal: boundedSignal(signal, 15000),
      headers: { Accept: 'text/html,application/xhtml+xml,text/plain;q=0.9', 'User-Agent': 'Mozilla/5.0 Shark-Local-IDE' },
    });
    if (![301, 302, 303, 307, 308].includes(response.status)) break;
    const location = response.headers.get('location');
    if (!location || redirect === 4) throw new Error('La page comporte trop de redirections ou une redirection invalide.');
    await response.body?.cancel().catch(() => {});
    url = await assertPublicHttpsUrl(new URL(location, url).toString());
  }
  if (!response?.ok) throw new Error(`La page Web a répondu ${response?.status || 'sans réponse'}.`);
  const contentType = response.headers.get('content-type') || '';
  if (!/(?:text\/html|application\/xhtml\+xml|text\/plain)/i.test(contentType)) {
    await response.body?.cancel().catch(() => {});
    throw new Error('Cette page n’est pas du HTML ou du texte lisible.');
  }
  const reader = response.body?.getReader();
  if (!reader) throw new Error('La page Web ne contient aucun texte lisible.');
  const chunks = [];
  let bytes = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    bytes += value.byteLength;
    if (bytes > 2_000_000) {
      await reader.cancel().catch(() => {});
      throw new Error('La page dépasse la limite de lecture de 2 Mo. Lis une version plus légère ou la documentation associée.');
    }
    chunks.push(Buffer.from(value));
  }
  const source = Buffer.concat(chunks).toString('utf8');
  const title = decodeHtml(source.match(/<title\b[^>]*>([\s\S]*?)<\/title\s*>/i)?.[1] || '');
  const text = contentType.toLowerCase().includes('text/plain') ? source : source
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(script|style|svg|noscript|iframe|canvas|template|nav|footer|header|form|aside)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, ' ')
    .replace(/<(?:br|hr)\b[^>]*>/gi, '\n')
    .replace(/<\/(?:p|div|li|section|article|h[1-6]|tr|pre|blockquote)\s*>/gi, '\n')
    .replace(/<[^>]+>/g, ' ');
  const readable = decodeHtml(text).replace(/[\t\u00a0 ]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  if (!readable) throw new Error('La page ne contient pas de texte exploitable.');
  return { url: url.toString(), title, content: readable.slice(0, 24000), truncated: readable.length > 24000 };
}

function publicRepoName(value) {
  const text = String(value || '').trim().replace(/^https?:\/\/(?:www\.)?github\.com\//i, '').replace(/\.git$/i, '').replace(/\/$/, '');
  const [owner, repo, ...rest] = text.split('/');
  if (!/^[A-Za-z0-9_.-]{1,100}$/.test(owner || '') || !/^[A-Za-z0-9_.-]{1,100}$/.test(repo || '') || rest.length) {
    throw new Error('Indique un dépôt GitHub public au format propriétaire/dépôt.');
  }
  return { owner, repo, name: `${owner}/${repo}` };
}

function safeRepoPath(value) {
  const filePath = String(value || '').replace(/\\/g, '/').replace(/^\/+/, '');
  const basename = filePath.split('/').at(-1)?.toLowerCase() || '';
  const sensitive = /^(?:local\.properties|credentials?(?:\..*)?|secrets?(?:\..*)?)$/i.test(basename)
    || /\.(?:jks|keystore|p12|pfx|pem|key)$/i.test(basename);
  if (!filePath || filePath.length > 500 || sensitive
    || filePath.split('/').some((part) => !part || part === '.' || part === '..' || part.toLowerCase().startsWith('.env'))) {
    throw new Error('Chemin de fichier GitHub invalide.');
  }
  return filePath;
}

async function githubJson(url, signal) {
  const response = await fetch(url, {
    signal: boundedSignal(signal, 12000),
    headers: { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'Shark-Local-IDE' },
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    const suffix = response.status === 403 || response.status === 429 ? ' La limite de GitHub est peut-être atteinte.' : '';
    throw new Error(`GitHub a répondu ${response.status}.${suffix}${detail ? ` ${detail.slice(0, 260)}` : ''}`);
  }
  return response.json();
}

async function repositoryTree(repository, ref = '', signal) {
  const { owner, repo, name } = publicRepoName(repository);
  const cacheKey = `${name}:${ref || 'default'}`;
  const cached = githubTreeCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) return cached.value;

  const base = `${GITHUB_API}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
  const details = await githubJson(base, signal);
  const requestedRef = String(ref || details.default_branch || '').trim();
  if (!requestedRef || requestedRef.length > 180 || requestedRef.startsWith('-')) throw new Error('Référence GitHub invalide.');
  const commit = await githubJson(`${base}/commits/${encodeURIComponent(requestedRef)}`, signal);
  const tree = await githubJson(`${base}/git/trees/${encodeURIComponent(commit.sha)}?recursive=1`, signal);
  const value = {
    name,
    url: details.html_url,
    ref: requestedRef,
    sha: commit.sha,
    truncated: Boolean(tree.truncated),
    files: (tree.tree || []).filter((entry) => entry.type === 'blob' && typeof entry.path === 'string'),
  };
  githubTreeCache.set(cacheKey, { value, expiresAt: Date.now() + 5 * 60 * 1000 });
  while (githubTreeCache.size > 32) githubTreeCache.delete(githubTreeCache.keys().next().value);
  return value;
}

async function readPublicGitHubFile(tree, filePath, signal) {
  const target = safeRepoPath(filePath);
  const entry = tree.files.find((item) => item.path === target);
  if (!entry) throw new Error(`Fichier absent de ${tree.name}@${tree.ref} : ${target}`);
  if (entry.size > 900_000) throw new Error(`Le fichier fait ${(entry.size / 1024).toFixed(0)} Ko. Les fichiers de plus de 900 Ko ne sont pas chargés dans le contexte de l’agent.`);
  const cacheKey = `${tree.name}:${tree.sha}:${target}`;
  const cached = githubFileCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) return cached.content;

  const { owner, repo } = publicRepoName(tree.name);
  const apiPath = target.split('/').map(encodeURIComponent).join('/');
  const url = `${GITHUB_API}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${apiPath}?ref=${encodeURIComponent(tree.ref)}`;
  const body = await githubJson(url, signal);
  if (Array.isArray(body) || body.type !== 'file' || typeof body.content !== 'string') throw new Error(`GitHub n’a pas renvoyé le contenu du fichier ${target}.`);
  const content = Buffer.from(body.content.replace(/\s/g, ''), 'base64').toString('utf8');
  if (content.includes('\u0000')) throw new Error('Le fichier demandé est binaire; son contenu n’est pas injecté dans le prompt.');
  const bytes = Buffer.byteLength(content);
  if (bytes <= maxGithubFileCacheBytes) {
    const previous = githubFileCache.get(cacheKey);
    if (previous) githubFileCacheBytes -= previous.bytes;
    githubFileCache.set(cacheKey, { content, bytes, expiresAt: Date.now() + 5 * 60 * 1000 });
    githubFileCacheBytes += bytes;
    while (githubFileCacheBytes > maxGithubFileCacheBytes) {
      const oldestKey = githubFileCache.keys().next().value;
      const oldest = githubFileCache.get(oldestKey);
      githubFileCache.delete(oldestKey);
      githubFileCacheBytes -= oldest?.bytes || 0;
    }
  }
  return content;
}

function candidateScore(filePath, query) {
  const normalized = filePath.toLowerCase();
  const tokens = String(query || '').toLowerCase().split(/[^\p{L}\p{N}_-]+/u).filter((token) => token.length >= 3);
  let score = 0;
  for (const token of tokens) if (normalized.includes(token)) score += 8;
  if (/(?:^|\/)(?:src|app|core|feature|lib|packages)(?:\/|$)/i.test(filePath)) score += 3;
  if (/(?:test|spec|sample|example)/i.test(filePath)) score += 1;
  return score;
}

function excerptAround(value, offset, width = 360) {
  const text = String(value || '').trim();
  const start = Math.max(0, Math.min(Math.max(0, text.length - width), offset - Math.floor(width / 3)));
  return `${start ? '…' : ''}${text.slice(start, start + width)}${start + width < text.length ? '…' : ''}`;
}

function githubBlobUrl(tree, filePath) {
  return `${tree.url}/blob/${encodeURIComponent(tree.ref)}/${filePath.split('/').map(encodeURIComponent).join('/')}`;
}

async function searchPublicWeb(query, signal) {
  const url = new URL('https://html.duckduckgo.com/html/');
  url.searchParams.set('q', String(query).slice(0, 240));
  const response = await fetch(url, { signal: boundedSignal(signal, 12000), headers: { Accept: 'text/html', 'User-Agent': 'Mozilla/5.0 Shark-Local-IDE' } });
  if (!response.ok) throw new Error(`La recherche Internet a répondu ${response.status}.`);
  const html = (await response.text()).slice(0, 2_000_000);
  const resultBlocks = [...html.matchAll(/<div[^>]*class=["'][^"']*result[^"']*["'][^>]*>([\s\S]*?)(?=<div[^>]*class=["'][^"']*result[^"']*["']|$)/gi)];
  const results = [];
  for (const block of resultBlocks) {
    const title = block[1].match(/<a[^>]*class=["'][^"']*result__a[^"']*["'][^>]*>([\s\S]*?)<\/a>/i)?.[1];
    const rawUrl = block[1].match(/<a[^>]*class=["'][^"']*result__a[^"']*["'][^>]*href=["']([^"']+)/i)?.[1]
      || block[1].match(/<a[^>]*href=["']([^"']+)["'][^>]*class=["'][^"']*result__a/i)?.[1];
    const snippet = block[1].match(/class=["'][^"']*result__snippet[^"']*["'][^>]*>([\s\S]*?)<\/[^>]+>/i)?.[1];
    if (!title || !rawUrl) continue;
    let target;
    try {
      const href = decodeHtml(rawUrl);
      const parsed = new URL(href.startsWith('//') ? `https:${href}` : href, 'https://duckduckgo.com');
      target = parsed.hostname.endsWith('duckduckgo.com') ? parsed.searchParams.get('uddg') || '' : parsed.toString();
      if (!/^https:\/\//i.test(target)) continue;
    } catch { continue; }
    results.push({ title: decodeHtml(title), url: target, snippet: decodeHtml(snippet) });
    if (results.length >= 8) break;
  }
  if (!results.length) throw new Error('Aucun résultat exploitable. Le moteur de recherche peut limiter les requêtes; essaie la recherche Web native ou les outils GitHub.');
  return results;
}

export function createReferenceTools() {
  return {
    internet_search: tool({
      description: 'Recherche sur le Web des sources actuelles, documentation officielle, dépôts, exemples de code et corrections d’erreurs. Utilise des requêtes précises et privilégie la documentation officielle.',
      inputSchema: z.object({ query: z.string().min(2).max(240) }),
      execute: async ({ query }, { abortSignal }) => ({ query, results: await searchPublicWeb(query, abortSignal) }),
    }),
    read_web_page: tool({
      description: 'Ouvre et lit une page de documentation ou un article Internet public en HTTPS après une recherche. Renvoie le titre, l’URL finale et le texte utile. Ne lis pas de pages de connexion, privées ou locales.',
      inputSchema: z.object({ url: z.string().url().max(1800) }),
      execute: async ({ url }, { abortSignal }) => fetchPublicPage(url, abortSignal),
    }),
    github_search_repositories: tool({
      description: 'Trouve des dépôts GitHub publics correspondant à une technologie, une architecture, une bibliothèque ou un exemple.',
      inputSchema: z.object({ query: z.string().min(2).max(180), language: z.string().max(40).optional() }),
      execute: async ({ query, language }, { abortSignal }) => {
        const search = `${query}${language ? ` language:${language}` : ''}`;
        const url = new URL(`${GITHUB_API}/search/repositories`);
        url.searchParams.set('q', search);
        url.searchParams.set('sort', 'stars');
        url.searchParams.set('per_page', '8');
        const body = await githubJson(url, abortSignal);
        return (body.items || []).map((item) => ({ repository: item.full_name, description: item.description, stars: item.stargazers_count, language: item.language, url: item.html_url, defaultBranch: item.default_branch }));
      },
    }),
    list_github_repository_files: tool({
      description: 'Explore l’arborescence d’un dépôt GitHub public sans le cloner. Retourne les chemins filtrés par dossier et type de source.',
      inputSchema: z.object({ repository: z.string().min(3).max(220), pathPrefix: z.string().max(220).optional(), ref: z.string().max(180).optional(), limit: z.number().int().min(1).max(200).optional() }),
      execute: async ({ repository, pathPrefix = '', ref = '', limit = 120 }, { abortSignal }) => {
        const tree = await repositoryTree(repository, ref, abortSignal);
        const prefix = String(pathPrefix).replace(/^\/+|\/+$/g, '');
        const files = tree.files.filter((item) => (!prefix || item.path.startsWith(`${prefix}/`) || item.path === prefix)
          && item.path.split('/').every((part) => !skippedSegments.has(part.toLowerCase())))
          .slice(0, limit)
          .map((item) => ({ path: item.path, bytes: item.size, language: searchableExtensions.has(`.${item.path.split('.').at(-1)?.toLowerCase()}`) ? item.path.split('.').at(-1) : '' }));
        return { repository: tree.name, ref: tree.ref, url: tree.url, totalFiles: tree.files.length, truncatedByGitHub: tree.truncated, shown: files.length, files };
      },
    }),
    read_github_repository_file: tool({
      description: 'Lit un fichier source précis d’un dépôt GitHub public. Consulte les dépôts comme références; vérifie leur licence et ne copie pas un grand fichier entier dans le projet Shark.',
      inputSchema: z.object({ repository: z.string().min(3).max(220), path: z.string().min(1).max(500), ref: z.string().max(180).optional(), startLine: z.number().int().min(1).optional(), endLine: z.number().int().min(1).optional() }),
      execute: async ({ repository, path: filePath, ref = '', startLine = 1, endLine = 240 }, { abortSignal }) => {
        const tree = await repositoryTree(repository, ref, abortSignal);
        const content = await readPublicGitHubFile(tree, filePath, abortSignal);
        const lines = content.split(/\r?\n/);
        const first = Math.min(startLine, lines.length);
        const last = Math.min(Math.max(endLine, first), first + 99, lines.length);
        return {
          repository: tree.name, ref: tree.ref, path: filePath, url: githubBlobUrl(tree, filePath), totalLines: lines.length, shownLines: `${first}-${last}`,
          content: lines.slice(first - 1, last).map((line, index) => `${first + index}: ${line.length > 600 ? `${line.slice(0, 600)} … [ligne tronquée]` : line}`).join('\n'),
        };
      },
    }),
    search_github_repository_code: tool({
      description: 'Recherche du texte ou d’un symbole dans le code d’un dépôt GitHub public en inspectant ses fichiers sources. Commence par lister les fichiers lorsque le dépôt est grand ou que la recherche est vague.',
      inputSchema: z.object({ repository: z.string().min(3).max(220), query: z.string().min(2).max(140), pathPrefix: z.string().max(220).optional(), ref: z.string().max(180).optional(), maxResults: z.number().int().min(1).max(30).optional() }),
      execute: async ({ repository, query, pathPrefix = '', ref = '', maxResults = 16 }, { abortSignal }) => {
        const tree = await repositoryTree(repository, ref, abortSignal);
        const prefix = String(pathPrefix).replace(/^\/+|\/+$/g, '');
        const candidates = tree.files.filter((item) => searchableExtensions.has(`.${item.path.split('.').at(-1)?.toLowerCase()}`)
          && item.size > 0 && item.size <= 180_000
          && (!prefix || item.path.startsWith(`${prefix}/`) || item.path === prefix)
          && item.path.split('/').every((part) => !skippedSegments.has(part.toLowerCase())))
          .map((entry) => ({ entry, score: candidateScore(entry.path, query) }))
          .sort((a, b) => b.score - a.score || a.entry.path.localeCompare(b.entry.path))
          .slice(0, 48);
        const normalizedQuery = query.toLocaleLowerCase();
        const resultLimit = Math.min(maxResults, 30);
        const results = [];
        let inspectedBytes = 0;
        for (let offset = 0; offset < candidates.length && results.length < resultLimit && inspectedBytes < 2_000_000; offset += 6) {
          const batch = candidates.slice(offset, offset + 6);
          const contents = await Promise.all(batch.map(async ({ entry }) => {
            try {
              const text = await readPublicGitHubFile(tree, entry.path, abortSignal);
              inspectedBytes += Buffer.byteLength(text);
              return { entry, text };
            } catch { return null; }
          }));
          for (const result of contents.filter(Boolean)) {
            const lines = result.text.split(/\r?\n/);
            for (let index = 0; index < lines.length; index += 1) {
              const matchAt = lines[index].toLocaleLowerCase().indexOf(normalizedQuery);
              if (matchAt < 0) continue;
              results.push({ path: result.entry.path, line: index + 1, text: excerptAround(lines[index], matchAt), url: githubBlobUrl(tree, result.entry.path) });
              if (results.length >= resultLimit) break;
            }
            if (results.length >= resultLimit) break;
          }
        }
        return { repository: tree.name, ref: tree.ref, query, candidateFiles: candidates.length, inspectedBytes, results };
      },
    }),
  };
}

export function getProviderSearchInstructions(providerId) {
  if (['openai', 'anthropic', 'google', 'xai'].includes(providerId)) {
    return 'Pour les informations actuelles du Web, utilise la recherche Internet native du fournisseur lorsqu’elle est disponible; pour explorer du code, utilise aussi les outils GitHub de Shark.';
  }
  return 'Pour les informations actuelles, utilise internet_search. Pour examiner des bibliothèques et exemples réels, recherche un dépôt public, explore son arborescence, puis lis ou recherches ses fichiers source avec les outils GitHub.';
}
