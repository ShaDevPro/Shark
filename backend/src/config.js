const env = process.env;

function prettify(id) {
  const name = id.split('/').pop().replace(/[-_:]+/g, ' ');
  return name.replace(/\b\w/g, (c) => c.toUpperCase());
}

const provider = (env.AI_PROVIDER || 'openrouter').trim().toLowerCase();
const DEFAULT_MODELS = provider === 'nvidia' ? [
  'minimaxai/minimax-m3.1-flash|MiniMax Flash',
] : [
  'anthropic/claude-sonnet-4.5|Claude Sonnet 4.5',
  'openai/gpt-5-mini|GPT-5 mini',
  'google/gemini-2.5-flash|Gemini 2.5 Flash',
  'deepseek/deepseek-chat-v3.1|DeepSeek V3.1',
].join(',');

const models = (env.MODELS || DEFAULT_MODELS)
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean)
  .map((entry) => {
    const [id, label] = entry.split('|').map((x) => x.trim());
    return { id, label: label || prettify(id), supportsImages: id === 'minimaxai/minimax-m3.1-flash' || /^google\/gemini-/i.test(id) || /^openai\/gpt-(?:4o|5)/i.test(id) };
  });
if (provider === 'nvidia') models.splice(2);
const reasoningEffortOptions = new Set(['low', 'medium', 'high', 'xhigh', 'max']);
const reasoningEffort = reasoningEffortOptions.has(String(env.NVIDIA_REASONING_EFFORT || '').trim().toLowerCase())
  ? String(env.NVIDIA_REASONING_EFFORT).trim().toLowerCase()
  : 'low';

const vercelUrl = env.VERCEL_PROJECT_PRODUCTION_URL || env.VERCEL_URL;
function secureWorkerUrl(value) {
  try {
    const parsed = new URL(String(value || ''));
    const localHttp = env.NODE_ENV !== 'production' && parsed.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(parsed.hostname);
    return parsed.protocol === 'https:' || localHttp ? parsed.toString().replace(/\/+$/, '') : '';
  } catch { return ''; }
}
const defaultMobileBuildWorkerUrl = secureWorkerUrl(env.MOBILE_BUILD_WORKER_URL);
const mobileBuildWorkerUrls = {
  android: secureWorkerUrl(env.MOBILE_BUILD_ANDROID_WORKER_URL) || defaultMobileBuildWorkerUrl,
  ios: secureWorkerUrl(env.MOBILE_BUILD_IOS_WORKER_URL) || defaultMobileBuildWorkerUrl,
};
const mobileBuildTokenSecret = env.MOBILE_BUILD_TOKEN_SECRET || '';
const requestedMobileBuildPlatforms = [...new Set((env.MOBILE_BUILD_PLATFORMS || '').split(',').map((platform) => platform.trim().toLowerCase()).filter((platform) => ['android', 'ios'].includes(platform)))];
const mobileBuildPlatforms = Buffer.byteLength(mobileBuildTokenSecret) >= 32
  ? requestedMobileBuildPlatforms.filter((platform) => mobileBuildWorkerUrls[platform])
  : [];
function secureServiceUrl(value) {
  try {
    const parsed = new URL(String(value || ''));
    const localHttp = env.NODE_ENV !== 'production' && parsed.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(parsed.hostname);
    return parsed.protocol === 'https:' || localHttp ? parsed.toString().replace(/\/+$/, '') : '';
  } catch { return ''; }
}

export const config = {
  appName: env.APP_NAME || 'Shark',
  publicUrl: (env.PUBLIC_URL || (vercelUrl ? `https://${vercelUrl}` : 'http://localhost:3001')).replace(/\/$/, ''),
  frontendUrl: (env.FRONTEND_URL || '').replace(/\/$/, ''),
  nodeEnv: env.NODE_ENV || 'development',
  devEmailLinks: env.DEV_EMAIL_LINKS === 'true',
  smtpHost: env.SMTP_HOST || '',
  smtpPort: Number(env.SMTP_PORT || 587),
  smtpSecure: env.SMTP_SECURE === 'true',
  smtpUser: env.SMTP_USER || '',
  smtpPassword: env.SMTP_PASSWORD || '',
  smtpFrom: env.SMTP_FROM || '',
  databaseUrl: env.DATABASE_URL || env.POSTGRES_URL || '',
  databaseSsl: env.DATABASE_SSL || '', // "no-verify" pour les certificats auto-signés (Supabase, etc.)
  mobileBuildWorkerUrls,
  mobileBuildTokenSecret,
  mobileBuildPlatforms,
  aiProvider: provider,
  reasoningEffort,
  aiKey: provider === 'nvidia' ? (env.NVIDIA_API_KEY || '') : (env.OPENROUTER_API_KEY || ''),
  aiEndpoint: provider === 'nvidia'
    ? (env.NVIDIA_API_URL || 'https://integrate.api.nvidia.com/v1/chat/completions')
    : (env.OPENROUTER_API_URL || 'https://openrouter.ai/api/v1/chat/completions'),
  speechTranscriptionUrl: secureServiceUrl(env.SPEECH_TRANSCRIPTION_URL),
  speechTranscriptionApiKey: env.SPEECH_TRANSCRIPTION_API_KEY || '',
  speechTranscriptionModel: env.SPEECH_TRANSCRIPTION_MODEL || 'whisper-1',
  models,
  maxTokens: Number(env.MAX_TOKENS || 16000),
  rateLimitPerHour: Number(env.RATE_LIMIT_PER_HOUR || 30),
  allowSignup: env.ALLOW_SIGNUP !== 'false',
  allowedOrigins: (env.ALLOWED_ORIGINS || '*')
    .split(',')
    .map((s) => s.trim().replace(/\/$/, ''))
    .filter(Boolean),
  sessionDays: 30,
  maxVersions: 30,
  maxMessages: 200,
  maxMessages: 200,
  // Verrou de génération : un peu plus long que la durée max d'une fonction Vercel
  lockMs: 330 * 1000,
};
