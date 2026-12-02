import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { configuredBaseUrl, getProvider, normalizeBaseUrl, providerUrl } from './providers/registry.js';
import { isAgentModelCandidate, modelToolSupport } from './providers/model-capabilities.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Chargement minimal du fichier .env (sans dépendance)
function loadEnv(file) {
  if (!fs.existsSync(file)) return;
  for (const raw of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const match = line.match(/^([A-Za-z0-9_]+)\s*=\s*(.*)$/);
    if (!match) continue;
    let value = match[2].trim();
    if (/^(['"]).*\1$/.test(value)) value = value.slice(1, -1);
    if (process.env[match[1]] === undefined) process.env[match[1]] = value;
  }
}
loadEnv(path.join(root, '.env'));

const env = process.env;
const useEnvironmentAIConfig = env.SHARK_USE_ENV_AI_CONFIG === 'true';
const port = Number(env.PORT || 3001);
const dataDir = path.resolve(root, env.DATA_DIR || 'data');
const localAISettingsFile = path.join(dataDir, 'local-ai-settings.json');
function loadLocalAISettings() {
  try {
    const value = JSON.parse(fs.readFileSync(localAISettingsFile, 'utf8'));
    const savedProvider = getProvider(value.provider);
    if (savedProvider && typeof value.apiKey === 'string') {
      const providers = value.providers && typeof value.providers === 'object' ? value.providers : {};
      if (!providers[value.provider]) providers[value.provider] = { apiKey: value.apiKey, baseUrl: value.baseUrl || savedProvider.baseUrl };
      return { ...value, providers };
    }
  } catch { /* première exécution ou fichier absent */ }
  return null;
}
let localAISettings = loadLocalAISettings();

function prettify(id) {
  return String(id).split('/').at(-1).replace(/[-_:]+/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
}

const environmentProvider = useEnvironmentAIConfig ? String(env.AI_PROVIDER || '').trim().toLowerCase() : '';
const requestedProvider = String(localAISettings?.provider || environmentProvider || 'openai').trim().toLowerCase();
const provider = getProvider(requestedProvider) || getProvider('openai');
function envKey(selectedProvider) {
  if (!useEnvironmentAIConfig) return '';
  const configuredProvider = environmentProvider || selectedProvider.id;
  if (configuredProvider !== selectedProvider.id) return '';
  return (env.AI_API_KEY || (selectedProvider.envKey ? env[selectedProvider.envKey] : '')) || '';
}

const initialBaseUrl = localAISettings?.providers?.[provider.id]?.baseUrl
  || (useEnvironmentAIConfig ? configuredBaseUrl(provider) : provider.baseUrl);
const configuredModels = String(useEnvironmentAIConfig ? env.MODELS || '' : '').split(',').map((entry) => {
  const [id, label] = entry.trim().split('|').map((value) => value.trim());
  if (!id) return null;
  return {
    id,
    label: label || prettify(id),
    supportsImages: /(?:gemini|gemma-3|vision|(?:^|-)vl(?:-|$)|\bomni\b|llava|pixtral|mistral-large-4|claude-(?:3|4)|gpt-(?:4o|4\.1|5)|m3\.1)/i.test(id),
    toolSupport: modelToolSupport(id, provider.id),
  };
}).filter((model) => model && isAgentModelCandidate(model.id, provider.id));

const reasoningEffortOptions = new Set(['low', 'medium', 'high', 'xhigh', 'max']);
const reasoningEffort = reasoningEffortOptions.has(String(env.NVIDIA_REASONING_EFFORT || '').trim().toLowerCase())
  ? String(env.NVIDIA_REASONING_EFFORT).trim().toLowerCase()
  : 'low';

const appUrl = (env.APP_URL || `http://localhost:${port}`).replace(/\/$/, '');
function secureServiceUrl(value) {
  try {
    const url = new URL(String(value || ''));
    const localHttp = env.NODE_ENV !== 'production' && url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname);
    return url.protocol === 'https:' || localHttp ? url.toString().replace(/\/+$/, '') : '';
  } catch { return ''; }
}

const config = {
  root,
  port,
  host: env.HOST || (env.NODE_ENV === 'production' ? '0.0.0.0' : '127.0.0.1'),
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
  aiProvider: provider.id,
  aiProtocol: provider.protocol,
  aiBaseUrl: initialBaseUrl,
  aiKey: envKey(provider) || localAISettings?.providers?.[provider.id]?.apiKey || '',
  aiEndpoint: '',
  aiProviderLabel: provider.label,
  reasoningEffort,
  speechTranscriptionUrl: secureServiceUrl(env.SPEECH_TRANSCRIPTION_URL),
  speechTranscriptionApiKey: env.SPEECH_TRANSCRIPTION_API_KEY || '',
  speechTranscriptionModel: env.SPEECH_TRANSCRIPTION_MODEL || 'whisper-1',
  models: configuredModels,
  defaultModel: configuredModels[0]?.id || null,
  maxTokens: Number(env.MAX_TOKENS || 16000),
  agentMaxSteps: Number.isInteger(Number(env.AGENT_MAX_STEPS)) && Number(env.AGENT_MAX_STEPS) >= 8 && Number(env.AGENT_MAX_STEPS) <= 80
    ? Number(env.AGENT_MAX_STEPS)
    : 40,
  rateLimitPerHour: Number(env.RATE_LIMIT_PER_HOUR || 30),
  allowSignup: env.ALLOW_SIGNUP !== 'false',
  dataDir,
  trustProxy: env.TRUST_PROXY === 'true',
  allowedOrigins: (env.ALLOWED_ORIGINS || `http://localhost:${port},http://127.0.0.1:${port}`).split(',').map((value) => value.trim().replace(/\/$/, '')).filter(Boolean),
  secureCookies: appUrl.startsWith('https://'),
  sessionDays: 30,
  maxVersions: 30,
};

function syncProviderConfig() {
  const selected = getProvider(config.aiProvider);
  config.aiProtocol = selected.protocol;
  config.aiProviderLabel = selected.label;
  config.aiEndpoint = selected.protocol === 'anthropic'
    ? providerUrl(selected, config.aiBaseUrl, 'messages').toString()
    : selected.protocol === 'gemini'
      ? providerUrl(selected, config.aiBaseUrl, 'models').toString()
      : selected.protocol === 'xai'
        ? providerUrl(selected, config.aiBaseUrl, 'responses').toString()
      : providerUrl(selected, config.aiBaseUrl, 'chat/completions').toString();
}
syncProviderConfig();

export { config };

export function resolveLocalAIKey(providerName, suppliedKey = '') {
  const selected = getProvider(providerName);
  if (!selected) return '';
  return String(suppliedKey || '').trim()
    || envKey(selected)
    || localAISettings?.providers?.[selected.id]?.apiKey
    || (config.aiProvider === selected.id ? config.aiKey : '')
    || (localAISettings?.provider === selected.id ? localAISettings.apiKey : '');
}

export function publicAIProviders(providers) {
  return providers.map((provider) => ({
    ...provider,
    configured: provider.apiKeyRequired ? Boolean(resolveLocalAIKey(provider.id)) : Boolean(localAISettings?.providers?.[provider.id]),
    baseUrl: localAISettings?.providers?.[provider.id]?.baseUrl || (provider.id === config.aiProvider ? config.aiBaseUrl : provider.baseUrl),
  }));
}

export async function saveLocalAISettings({ provider: nextProvider, apiKey, baseUrl }) {
  const providerName = String(nextProvider || '').trim().toLowerCase();
  const selected = getProvider(providerName);
  if (!selected) throw new Error('Fournisseur IA non pris en charge.');
  const key = resolveLocalAIKey(providerName, apiKey);
  if (key && (key.length < 8 || key.length > 512 || /[\r\n]/.test(key))) throw new Error('La clé API semble invalide.');
  if (selected.apiKeyRequired && !key) throw new Error('Une clé API est requise pour ce fournisseur.');

  const endpoint = normalizeBaseUrl(baseUrl || selected.baseUrl);
  await fs.promises.mkdir(dataDir, { recursive: true });
  const temporary = `${localAISettingsFile}.${process.pid}.tmp`;
  const savedProviders = { ...(localAISettings?.providers || {}) };
  savedProviders[providerName] = { apiKey: key, baseUrl: endpoint };
  const nextSettings = { provider: providerName, apiKey: key, baseUrl: endpoint, providers: savedProviders, updatedAt: Date.now() };
  try {
    await fs.promises.writeFile(temporary, JSON.stringify(nextSettings), { encoding: 'utf8', mode: 0o600 });
    await fs.promises.rename(temporary, localAISettingsFile);
  } catch (error) {
    await fs.promises.rm(temporary, { force: true }).catch(() => {});
    throw error;
  }

  localAISettings = nextSettings;
  config.aiProvider = providerName;
  config.aiProtocol = selected.protocol;
  config.aiProviderLabel = selected.label;
  config.aiKey = key;
  config.aiBaseUrl = endpoint;
  syncProviderConfig();
  config.models = [];
  config.defaultModel = null;
}
