import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { config } from './config.js';

const logDirectory = path.join(config.dataDir, 'logs');
const logFile = path.join(logDirectory, 'server.log');
const maxLogBytes = 8 * 1024 * 1024;
const maxEntryLength = 12_000;
const projectsRemovedDuringProcess = new Set();

function redact(value) {
  return String(value)
    .replace(/\b(Bearer\s+)[^\s,;]+/gi, '$1[redacted]')
    .replace(/\b((?:api[_-]?key|access[_-]?token|refresh[_-]?token|password|secret)\s*[:=]\s*)[^\s,;]+/gi, '$1[redacted]')
    .replace(/([?&](?:token|key|code|password|secret)=)[^&#\s]*/gi, '$1[redacted]')
    .replace(/([A-Z]:\\Users\\)[^\\\s]+/gi, '$1[redacted]')
    .slice(0, maxEntryLength);
}

const privateField = /^(?:prompt|content|source|files?|filecontents?|attachments?|messages|history|output|buildlog|logs|referencecontext|referencetext|token|secret|password|authorization|cookie)$/i;

function sanitize(value, depth = 0, key = '') {
  if (privateField.test(key)) {
    if (typeof value === 'string') return `[omitted; ${value.length} characters]`;
    if (Array.isArray(value)) return `[omitted; ${value.length} items]`;
    if (value && typeof value === 'object') return '[omitted]';
  }
  if (typeof value === 'string') return redact(value);
  if (value === null || typeof value !== 'object' || depth >= 4) return value;
  if (Array.isArray(value)) return value.slice(0, 100).map((entry) => sanitize(entry, depth + 1));
  return Object.fromEntries(Object.entries(value).slice(0, 100).map(([entryKey, item]) => [entryKey, sanitize(item, depth + 1, entryKey)]));
}

function rotateIfNeeded(incomingBytes) {
  try {
    fs.mkdirSync(logDirectory, { recursive: true });
    if (!fs.existsSync(logFile) || fs.statSync(logFile).size + incomingBytes <= maxLogBytes) return;
    const previous = `${logFile}.1`;
    fs.rmSync(previous, { force: true });
    fs.renameSync(logFile, previous);
  } catch (error) {
    console.error('[shark-logger] unable to rotate server log:', error.message);
  }
}

export function log(level, event, fields = {}) {
  if (fields.projectId && projectsRemovedDuringProcess.has(fields.projectId)) return;
  const record = sanitize({
    time: new Date().toISOString(),
    level: ['debug', 'info', 'warn', 'error'].includes(level) ? level : 'info',
    event: String(event).slice(0, 100),
    ...fields,
  });
  const line = `${JSON.stringify(record)}\n`;
  const bytes = Buffer.byteLength(line);
  rotateIfNeeded(bytes);
  try { fs.appendFileSync(logFile, line, { encoding: 'utf8', mode: 0o600 }); }
  catch (error) { console.error('[shark-logger] unable to write server log:', error.message); }
  const consoleMethod = record.level === 'error' ? 'error' : record.level === 'warn' ? 'warn' : 'log';
  console[consoleMethod](`[shark] ${record.level} ${record.event}${record.requestId ? ` requestId=${record.requestId}` : ''}`);
}

export function safeError(error) {
  const firstLine = String(error?.message || 'Unknown error').split(/\r?\n/u, 1)[0];
  return {
    errorName: String(error?.name || 'Error').slice(0, 100),
    ...(error?.code ? { errorCode: String(error.code).slice(0, 100) } : {}),
    ...(Number.isFinite(error?.status) ? { errorStatus: error.status } : {}),
    errorMessage: redact(firstLine).slice(0, 600),
  };
}

export function attachRequestLogging(app) {
  app.use((req, res, next) => {
    const requestId = randomUUID();
    const startedAt = Date.now();
    req.requestId = requestId;
    res.setHeader('X-Request-ID', requestId);
    res.once('finish', () => {
      if (!req.path.startsWith('/api')) return;
      const projectMatch = req.path.match(/^\/api\/projects\/([0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})(?:\/|$)/i);
      log(res.statusCode >= 500 ? 'error' : res.statusCode >= 400 ? 'warn' : 'info', 'http.request.finished', {
        requestId,
        method: req.method,
        path: req.path.replace(/^\/api\/projects\/[^/]+/u, '/api/projects/:projectId'),
        status: res.statusCode,
        durationMs: Date.now() - startedAt,
        ...(req.user?.id ? { userId: req.user.id } : {}),
        ...(req.method !== 'DELETE' && projectMatch ? { projectId: projectMatch[1] } : {}),
      });
    });
    next();
  });
}

export function purgeProjectLogs(projectId) {
  if (!projectId) return 0;
  projectsRemovedDuringProcess.add(projectId);
  let removed = 0;
  for (const file of [logFile, `${logFile}.1`]) {
    try {
      if (!fs.existsSync(file)) continue;
      const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/u);
      const kept = lines.filter((line) => {
        if (!line) return false;
        let record;
        try { record = JSON.parse(line); } catch { return true; }
        const matched = record.projectId === projectId
          || (typeof record.path === 'string' && record.path.includes(`/api/projects/${projectId}`));
        if (matched) removed++;
        return !matched;
      });
      const temp = `${file}.${randomUUID()}.tmp`;
      fs.writeFileSync(temp, kept.length ? `${kept.join('\n')}\n` : '', { encoding: 'utf8', mode: 0o600 });
      fs.renameSync(temp, file);
    } catch (error) {
      console.error('[shark-logger] unable to purge project log entries:', error.message);
    }
  }
  return removed;
}
