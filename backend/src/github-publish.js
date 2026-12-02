import { HttpError } from './errors.js';

const API = 'https://api.github.com';
const API_VERSION = '2022-11-28';
const MAX_FILES = 80;
const MAX_TOTAL_BYTES = 20 * 1024 * 1024;

async function githubRequest(path, token, body, method = body === undefined ? 'GET' : 'POST') {
  let response;
  try {
    response = await fetch(`${API}${path}`, {
      method,
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${token}`,
        'X-GitHub-Api-Version': API_VERSION,
        'User-Agent': 'Shark-App-Builder',
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      signal: AbortSignal.timeout(25000),
    });
  } catch {
    throw new HttpError(502, 'GitHub ne répond pas. Vérifiez votre connexion et réessayez.');
  }
  let data = null;
  try { data = await response.json(); } catch { /* réponse sans JSON */ }
  if (!response.ok) {
    if (response.status === 401) throw new HttpError(401, 'GitHub a refusé ce jeton. Vérifiez-le ou révoquez-le depuis vos paramètres GitHub.');
    if (response.status === 403) throw new HttpError(403, 'GitHub refuse cette action. Le jeton doit avoir l’autorisation Contents en écriture.');
    if (response.status === 404) throw new HttpError(404, 'Dépôt ou branche introuvable, ou accès absent pour ce jeton.');
    if (response.status === 409 || response.status === 422) throw new HttpError(409, 'GitHub n’a pas accepté ce commit. Vérifiez la branche et les règles de protection du dépôt.');
    throw new HttpError(502, `La publication GitHub a échoué (${response.status}).`);
  }
  return data;
}

function blobContent(value) {
  const content = String(value ?? '');
  const match = content.match(/^data:([^;,]*)(;base64)?,([\s\S]*)$/i);
  if (!match) return { content, encoding: 'utf-8', size: Buffer.byteLength(content) };
  if (match[2]) {
    const data = Buffer.from(match[3], 'base64');
    return { content: data.toString('base64'), encoding: 'base64', size: data.length };
  }
  const data = Buffer.from(decodeURIComponent(match[3]));
  return { content: data.toString('base64'), encoding: 'base64', size: data.length };
}

async function mapLimit(items, concurrency, run) {
  const output = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    for (;;) {
      const index = next++;
      if (index >= items.length) return;
      output[index] = await run(items[index], index);
    }
  }));
  return output;
}

export async function publishProjectToGitHub(project, input = {}) {
  const token = String(input.token || '').trim();
  const owner = String(input.owner || '').trim();
  const repository = String(input.repository || '').trim().replace(/\.git$/i, '');
  const requestedBranch = String(input.branch || '').trim();
  if (token.length < 20 || token.length > 300 || /\s/.test(token)) throw new HttpError(400, 'Saisissez un jeton GitHub valide.');
  if (!/^[A-Za-z0-9-]{1,39}$/.test(owner) || !/^[A-Za-z0-9._-]{1,100}$/.test(repository)) throw new HttpError(400, 'Indiquez le propriétaire et le nom du dépôt GitHub.');
  if (requestedBranch && !/^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/.test(requestedBranch)) throw new HttpError(400, 'Le nom de branche contient des caractères non autorisés.');

  const sourceFiles = project.files && Object.keys(project.files).length ? project.files : (project.html ? { 'index.html': project.html } : {});
  const entries = Object.entries(sourceFiles);
  if (!entries.length || entries.length > MAX_FILES) throw new HttpError(400, 'Le projet est vide ou contient trop de fichiers pour GitHub.');
  const files = entries.map(([filePath, value]) => {
    const normalized = String(filePath).replace(/\\/g, '/');
    if (!normalized || normalized.startsWith('/') || normalized.split('/').some((part) => !part || part === '.' || part === '..') || !/^[\w./-]+$/.test(normalized)) {
      throw new HttpError(400, 'Le projet contient un chemin de fichier invalide.');
    }
    return { path: normalized, ...blobContent(value) };
  });
  if (files.reduce((sum, file) => sum + file.size, 0) > MAX_TOTAL_BYTES) throw new HttpError(413, 'Le projet dépasse la limite de 20 Mo pour la publication GitHub.');
  if (!files.some((file) => file.path === 'index.html' || file.path.endsWith('/index.html'))) throw new HttpError(400, 'Le projet ne contient pas de fichier index.html.');

  const basePath = `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repository)}`;
  const repo = await githubRequest(basePath, token);
  const branch = requestedBranch || repo.default_branch;
  if (!branch) throw new HttpError(409, 'Le dépôt GitHub ne possède pas encore de branche initialisée.');
  const ref = await githubRequest(`${basePath}/git/ref/heads/${encodeURIComponent(branch)}`, token);
  const parentSha = ref?.object?.sha;
  if (!parentSha) throw new HttpError(409, 'La branche GitHub ne possède pas de commit de départ.');
  const parent = await githubRequest(`${basePath}/git/commits/${encodeURIComponent(parentSha)}`, token);
  const blobs = await mapLimit(files, 4, async (file) => {
    const blob = await githubRequest(`${basePath}/git/blobs`, token, { content: file.content, encoding: file.encoding });
    return { path: file.path, mode: '100644', type: 'blob', sha: blob.sha };
  });
  const tree = await githubRequest(`${basePath}/git/trees`, token, { base_tree: parent.tree.sha, tree: blobs });
  const appName = String(project.name || 'Shark project').replace(/[\r\n]+/g, ' ').slice(0, 80);
  const commit = await githubRequest(`${basePath}/git/commits`, token, {
    message: `Publish ${appName} from Shark`, tree: tree.sha, parents: [parentSha],
  });
  await githubRequest(`${basePath}/git/refs/heads/${encodeURIComponent(branch)}`, token, { sha: commit.sha, force: false }, 'PATCH');
  return {
    commitUrl: commit.html_url || `https://github.com/${owner}/${repository}/commit/${commit.sha}`,
    repositoryUrl: `https://github.com/${owner}/${repository}`,
    branch,
    commitSha: commit.sha,
  };
}
