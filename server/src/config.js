import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Chargement minimal du fichier .env (sans dépendance)
function loadEnv(file) {
  if (!fs.existsSync(file)) return;
  for (const raw of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const m = line.match(/^([A-Za-z0-9_]+)\s*=\s*(.*)$/);
    if (!m) continue;
    let value = m[2].trim();
    if (/^(['"]).*\1$/.test(value)) value = value.slice(1, -1);
    if (process.env[m[1]] === undefined) process.env[m[1]] = value;
  }
}
loadEnv(path.join(root, '.env'));

const env = process.env;
const port = Number(env.PORT || 3001);

function prettify(id) {
  const name = id.split('/').pop().replace(/[-_:]+/g, ' ');
  return name.replace(/\b\w/g, (c) => c.toUpperCase());
}

const provider = (env.AI_PROVIDER || (env.NVIDIA_API_KEY ? 'nvidia' : 'openrouter')).trim().toLowerCase();
const defaultModels = provider === 'nvidia'
  ? 'minimaxai/minimax-m3.1-flash|MiniMax Flash'
  : 'anthropic/claude-sonnet-4.5|Claude Sonnet 4.5,openai/gpt-5-mini|GPT-5 mini,google/gemini-2.5-flash|Gemini 2.5 Flash';

const models = (env.MODELS || defaultModels)
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean)
  .map((entry) => {
    const [id, label] = entry.split('|').map((x) => x.trim());
    return { id, label: label || prettify(id), supportsImages: id === 'minimaxai/minimax-m3.1-flash' || /^google\/gemini-/i.test(id) || /^openai\/gpt-(?:4o|5)/i.test(id) };
  });

const reasoningEffortOptions = new Set(['low', 'medium', 'high', 'xhigh', 'max']);
const reasoningEffort = reasoningEffortOptions.has(String(env.NVIDIA_REASONING_EFFORT || '').trim().toLowerCase())
  ? String(env.NVIDIA_REASONING_EFFORT).trim().toLowerCase()
  : 'low';

const appUrl = (env.APP_URL || `http://localhost:${port}`).replace(/\/$/, '');

export const config = {
  root,
  port,
  host: env.HOST || '0.0.0.0',
  appUrl,
  frontendUrl: (env.FRONTEND_URL || (env.NODE_ENV === 'production' ? '' : 'http://localhost:3000')).replace(/\/$/, ''),
  nodeEnv: env.NODE_ENV || 'development',
  devEmailLinks: env.DEV_EMAIL_LINKS === 'true',
  smtpHost: env.SMTP_HOST || '',
  smtpPort: Number(env.SMTP_PORT || 587),
  smtpSecure: env.SMTP_SECURE === 'true',
  smtpUser: env.SMTP_USER || '',
  smtpPassword: env.SMTP_PASSWORD || '',
  smtpFrom: env.SMTP_FROM || '',
  aiProvider: provider,
  reasoningEffort,
  aiKey: provider === 'nvidia' ? (env.NVIDIA_API_KEY || '') : (env.OPENROUTER_API_KEY || ''),
  aiEndpoint: provider === 'nvidia'
    ? (env.NVIDIA_API_URL || 'https://integrate.api.nvidia.com/v1/chat/completions')
    : (env.OPENROUTER_API_URL || 'https://openrouter.ai/api/v1/chat/completions'),
  models,
  maxTokens: Number(env.MAX_TOKENS || 16000),
  rateLimitPerHour: Number(env.RATE_LIMIT_PER_HOUR || 30),
  allowSignup: env.ALLOW_SIGNUP !== 'false',
  dataDir: path.resolve(root, env.DATA_DIR || 'data'),
  trustProxy: env.TRUST_PROXY === 'true',
  allowedOrigins: (env.ALLOWED_ORIGINS || '*').split(',').map((s) => s.trim().replace(/\/$/, '')).filter(Boolean),
  secureCookies: appUrl.startsWith('https://'),
  sessionDays: 30,
  maxVersions: 30,
};
