import { createHash, randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import { log } from '../logger.js';

const sessionsByProject = new Map();
const sessionsCreating = new Map();
const sessionIdleMs = 30 * 60 * 1000;
const maxSessions = 6;
const maxSessionBytes = 64 * 1024 * 1024;
const blockedSegments = new Set(['.git', 'node_modules']);

const mimeTypes = {
  '.avif': 'image/avif', '.css': 'text/css; charset=utf-8', '.csv': 'text/csv; charset=utf-8',
  '.gif': 'image/gif', '.html': 'text/html; charset=utf-8', '.ico': 'image/x-icon',
  '.jpeg': 'image/jpeg', '.jpg': 'image/jpeg', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.map': 'application/json; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.pdf': 'application/pdf', '.png': 'image/png',
  '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8', '.wasm': 'application/wasm',
  '.webmanifest': 'application/manifest+json; charset=utf-8', '.webm': 'video/webm',
  '.webp': 'image/webp', '.woff': 'font/woff', '.woff2': 'font/woff2', '.xml': 'application/xml; charset=utf-8',
};

function normalizeProjectPath(value) {
  const normalized = String(value || '').replace(/\\/g, '/').replace(/^\/+/, '');
  if (!normalized || normalized.includes('\0')) return '';
  const segments = normalized.split('/');
  if (segments.some((segment) => !segment || segment === '.' || segment === '..'
    || segment.toLowerCase().startsWith('.env') || blockedSegments.has(segment.toLowerCase()))) return '';
  return segments.join('/');
}

function collectProjectFiles(files) {
  const result = new Map();
  let bytes = 0;
  for (const [rawPath, content] of Object.entries(files || {})) {
    const path = normalizeProjectPath(rawPath);
    if (!path || !(typeof content === 'string' || content instanceof Uint8Array)) continue;
    bytes += typeof content === 'string' ? Buffer.byteLength(content) : content.byteLength;
    if (bytes > maxSessionBytes) throw new Error('Les fichiers du projet dépassent la limite locale de prévisualisation (64 Mo).');
    result.set(path, content);
  }
  return result;
}

function resolveProjectFile(files, requestedPath) {
  const cleanPath = normalizeProjectPath(requestedPath);
  if (!cleanPath) return '';
  const candidates = [cleanPath];
  if (cleanPath.startsWith('public/')) candidates.push(cleanPath.slice('public/'.length));
  else candidates.push(`public/${cleanPath}`);
  if (cleanPath.startsWith('dist/')) candidates.push(cleanPath.slice('dist/'.length));
  else candidates.push(`dist/${cleanPath}`);
  return candidates.find((candidate) => files.has(candidate)) || '';
}

function encodeProjectPath(value) {
  return String(value).split('/').map((segment) => encodeURIComponent(segment)).join('/');
}

function rewriteReference(value, files) {
  const source = String(value || '').trim();
  if (!source.startsWith('/') || source.startsWith('//') || /^\/(?:api)(?:\/|$)/i.test(source)) return source;
  const suffixAt = source.search(/[?#]/);
  const pathname = suffixAt < 0 ? source.slice(1) : source.slice(1, suffixAt);
  const suffix = suffixAt < 0 ? '' : source.slice(suffixAt);
  if (!pathname) return `/${suffix}`;
  let decoded;
  try { decoded = decodeURIComponent(pathname); } catch { return source; }
  const resolved = resolveProjectFile(files, decoded);
  return resolved ? `/${encodeProjectPath(resolved)}${suffix}` : source;
}

function rewriteQuotedRootPaths(text, files) {
  return String(text).replace(/(["'`])\/(?!\/)([^"'`?#\s]+)([?#][^"'`"\s]*)?\1/g, (match, quote, pathname, suffix = '') => {
    const path = rewriteReference(`/${pathname}${suffix}`, files);
    return path === `/${pathname}${suffix}` ? match : `${quote}${path}${quote}`;
  });
}

function rewriteCssUrls(text, files) {
  return String(text).replace(/url\(\s*(["']?)([^)"']+)\1\s*\)/gi, (match, quote, value) => {
    const rewritten = rewriteReference(value, files);
    return rewritten === value ? match : `url(${quote}${rewritten}${quote})`;
  });
}

function prepareHtml(html, session) {
  let result = String(html).replace(/<base\b[^>]*>/gi, '');
  const base = '<base href="/">';
  if (/<head\b[^>]*>/i.test(result)) result = result.replace(/<head\b[^>]*>/i, (head) => `${head}${base}`);
  else result = `${base}${result}`;
  result = result.replace(/\b(src|href|poster|action|data)=(['"])([^'"]*)\2/gi, (match, attribute, quote, value) => {
    const rewritten = rewriteReference(value, session.files);
    return rewritten === value ? match : `${attribute}=${quote}${rewritten}${quote}`;
  });
  result = result.replace(/<style\b([^>]*)>([\s\S]*?)<\/style>/gi, (_match, attributes, css) => `<style${attributes}>${rewriteCssUrls(css, session.files)}</style>`);
  return rewriteQuotedRootPaths(result, session.files);
}

function contentFor(session, path) {
  if (!path || path === 'index.html') return { content: session.html, contentType: 'text/html; charset=utf-8', isHtml: true };
  const resolvedPath = resolveProjectFile(session.files, path);
  if (!resolvedPath) {
    if (!/\.[a-z\d]{1,10}$/i.test(path)) return { content: session.html, contentType: 'text/html; charset=utf-8', isHtml: true };
    return null;
  }
  const content = session.files.get(resolvedPath);
  if (typeof content === 'string' && content.startsWith('data:')) {
    const match = content.match(/^data:([^;,]+)?(;base64)?,([\s\S]*)$/i);
    if (!match) return null;
    const data = match[2] ? Buffer.from(match[3], 'base64') : Buffer.from(decodeURIComponent(match[3]));
    return { content: data, contentType: match[1] || mimeTypes[`.${resolvedPath.split('.').at(-1).toLowerCase()}`] || 'application/octet-stream', isHtml: false };
  }
  const extension = `.${resolvedPath.split('.').at(-1).toLowerCase()}`;
  let data = content;
  if (typeof data === 'string') {
    if (extension === '.css') data = rewriteCssUrls(data, session.files);
    data = rewriteQuotedRootPaths(data, session.files);
  }
  return { content: data, contentType: mimeTypes[extension] || 'application/octet-stream', isHtml: extension === '.html' };
}

function previewHeaders(session) {
  return {
    'Cache-Control': 'no-store, no-cache, must-revalidate',
    'Content-Security-Policy': [
      `default-src 'self' ${session.builderOrigin} data: blob: https:`,
      `script-src 'self' 'unsafe-inline' 'unsafe-eval' https: data: blob:`,
      `style-src 'self' 'unsafe-inline' https: data: blob:`,
      `img-src 'self' ${session.builderOrigin} data: blob: https:`,
      `font-src 'self' data: https:`,
      `connect-src 'self' ${session.builderOrigin} https: wss: data: blob:`,
      `frame-src 'self' ${session.builderOrigin} https: data: blob:`,
      `form-action 'self' https:`,
      `frame-ancestors ${session.builderOrigin}`,
      `base-uri 'self'`,
    ].join('; '),
    'Cross-Origin-Resource-Policy': 'cross-origin',
    'Referrer-Policy': 'no-referrer',
    'X-Content-Type-Options': 'nosniff',
  };
}

function closeSession(session) {
  if (!session) return;
  clearTimeout(session.expiryTimer);
  if (sessionsByProject.get(session.projectId) === session) sessionsByProject.delete(session.projectId);
  session.server.closeAllConnections?.();
  session.server.close();
}

function scheduleExpiry(session) {
  clearTimeout(session.expiryTimer);
  session.expiryTimer = setTimeout(() => {
    const remaining = session.lastUsedAt + sessionIdleMs - Date.now();
    if (remaining > 0) return scheduleExpiry(session);
    closeSession(session);
  }, sessionIdleMs);
  session.expiryTimer.unref?.();
}

function touch(session) {
  session.lastUsedAt = Date.now();
  scheduleExpiry(session);
}

function requestPath(request) {
  let pathname;
  try { pathname = new URL(request.url || '/', 'http://preview.local').pathname; }
  catch { return null; }
  try { return pathname.split('/').map((part) => decodeURIComponent(part)).join('/'); }
  catch { return null; }
}

function createPreviewServer(session) {
  return createServer((request, response) => {
    const pathname = requestPath(request);
    if (pathname === null) {
      response.writeHead(400, { 'Cache-Control': 'no-store', 'Content-Type': 'text/plain; charset=utf-8' }).end('Invalid preview URL.');
      return;
    }
    const blockedPath = /^\/(?:api|\.env(?:\.|\/|$)|\.git(?:\/|$)|node_modules(?:\/|$))/i.test(pathname);
    if (blockedPath) {
      response.writeHead(404, { 'Cache-Control': 'no-store', 'Content-Type': 'text/plain; charset=utf-8' }).end('This project preview has no backend or private files.');
      return;
    }
    if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method || '')) {
      response.writeHead(405, { Allow: 'GET, HEAD, OPTIONS', 'Cache-Control': 'no-store' }).end();
      return;
    }
    const expectedHost = `${session.previewHost}:${session.previewPort}`;
    if (String(request.headers.host || '').toLowerCase() !== expectedHost.toLowerCase()) {
      response.writeHead(421, { 'Cache-Control': 'no-store', 'Content-Type': 'text/plain; charset=utf-8' }).end('Preview host mismatch.');
      return;
    }
    response.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    response.setHeader('X-Content-Type-Options', 'nosniff');
    if (request.method === 'OPTIONS') {
      response.setHeader('Access-Control-Allow-Origin', '*');
      response.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
      response.setHeader('Access-Control-Allow-Headers', 'Content-Type');
      response.writeHead(204).end();
      return;
    }
    const normalizedPath = normalizeProjectPath(pathname);
    if (pathname !== '/' && !normalizedPath) {
      response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end(request.method === 'HEAD' ? undefined : 'Project file not found.');
      return;
    }
    const file = contentFor(session, normalizedPath);
    if (!file) {
      log('warn', 'project.preview.asset.missing', { projectId: session.projectId, path: normalizedPath.slice(0, 240) });
      response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end(request.method === 'HEAD' ? undefined : 'Project asset not found.');
      return;
    }
    touch(session);
    response.setHeader('Access-Control-Allow-Origin', '*');
    response.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    response.setHeader('Referrer-Policy', 'no-referrer');
    response.setHeader('Content-Type', file.contentType);
    if (file.isHtml) Object.entries(previewHeaders(session)).forEach(([name, value]) => response.setHeader(name, value));
    if (!session.initialDocumentRequested && file.isHtml) {
      session.initialDocumentRequested = true;
      log('info', 'project.preview.document.requested', { projectId: session.projectId, engine: 'isolated-loopback-session', port: session.previewPort, path: normalizedPath || '/' });
    }
    response.writeHead(200);
    response.end(request.method === 'HEAD' ? undefined : file.content);
  });
}

async function createOrUpdateSession(projectId, html, { previewToken, files = {}, builderOrigin = 'http://localhost' } = {}) {
  const source = String(html || '');
  if (!projectId || !source.trim()) throw new Error('Impossible de préparer un aperçu vide.');
  if (!/^[a-f\d-]{36}$/i.test(String(previewToken || ''))) throw new Error('Canal local d’aperçu invalide.');
  const origin = new URL(builderOrigin);
  if (!['http:', 'https:'].includes(origin.protocol) || !['localhost', '127.0.0.1', '::1'].includes(origin.hostname)) {
    throw new Error('Le moteur d’aperçu isolé doit être ouvert depuis ce PC (localhost).');
  }
  const fileMap = collectProjectFiles(files);
  const bytes = Buffer.byteLength(source) + [...fileMap.values()].reduce((sum, file) => sum + (typeof file === 'string' ? Buffer.byteLength(file) : file.byteLength), 0);
  if (bytes > maxSessionBytes) throw new Error('Le projet dépasse la limite locale de prévisualisation (64 Mo).');

  let session = sessionsByProject.get(projectId);
  if (!session) {
    const previewHost = origin.hostname === 'localhost' ? '127.0.0.1' : 'localhost';
    if (sessionsByProject.size >= maxSessions) {
      const oldest = [...sessionsByProject.values()].sort((a, b) => a.lastUsedAt - b.lastUsedAt)[0];
      closeSession(oldest);
    }
    session = {
      projectId, token: randomUUID(), previewToken: String(previewToken), files: fileMap,
      html: '', bytes, builderOrigin: origin.origin, previewHost, previewPort: 0,
      previewOrigin: '', server: null, initialDocumentRequested: false, lastUsedAt: Date.now(), expiryTimer: null,
    };
    session.server = createPreviewServer(session);
    await new Promise((resolve, reject) => {
      session.server.once('error', reject);
      session.server.listen(0, '127.0.0.1', resolve);
    });
    session.server.unref();
    session.previewPort = session.server.address().port;
    session.previewOrigin = `http://${session.previewHost}:${session.previewPort}`;
    sessionsByProject.set(projectId, session);
  }

  session.previewToken = String(previewToken);
  session.files = fileMap;
  session.bytes = bytes;
  session.builderOrigin = origin.origin;
  session.html = prepareHtml(source, session);
  session.initialDocumentRequested = false;
  touch(session);
  const fingerprint = createHash('sha256').update(source).digest('hex').slice(0, 12);
  return {
    previewUrl: `${session.previewOrigin}/?v=${fingerprint}`,
    previewToken: session.previewToken,
    bytes,
    fileCount: fileMap.size,
    updated: session.lastUsedAt,
  };
}

export async function createLocalPreviewSession(projectId, html, options = {}) {
  const pending = sessionsCreating.get(projectId);
  if (pending) await pending.catch(() => {});
  const job = Promise.resolve().then(() => createOrUpdateSession(projectId, html, options));
  sessionsCreating.set(projectId, job);
  try { return await job; }
  finally { if (sessionsCreating.get(projectId) === job) sessionsCreating.delete(projectId); }
}

export function removeLocalPreviewSession(projectId) {
  const session = sessionsByProject.get(projectId);
  if (!session) return false;
  closeSession(session);
  return true;
}

export function closeAllLocalPreviewSessions() {
  for (const session of sessionsByProject.values()) closeSession(session);
  sessionsByProject.clear();
  sessionsCreating.clear();
}
