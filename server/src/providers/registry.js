const providers = [
  { id: 'openai', label: 'OpenAI', group: 'popular', protocol: 'openai', baseUrl: 'https://api.openai.com/v1', envKey: 'OPENAI_API_KEY', credentialPlaceholder: 'sk-…' },
  { id: 'anthropic', label: 'Anthropic Claude', group: 'popular', protocol: 'anthropic', baseUrl: 'https://api.anthropic.com/v1', envKey: 'ANTHROPIC_API_KEY', credentialPlaceholder: 'sk-ant-…' },
  { id: 'google', label: 'Google Gemini', group: 'popular', protocol: 'gemini', baseUrl: 'https://generativelanguage.googleapis.com/v1beta', envKey: 'GEMINI_API_KEY', credentialPlaceholder: 'AIza…' },
  { id: 'openrouter', label: 'OpenRouter', group: 'popular', protocol: 'openai', baseUrl: 'https://openrouter.ai/api/v1', envKey: 'OPENROUTER_API_KEY', credentialPlaceholder: 'sk-or-v1-…' },
  { id: 'nvidia', label: 'NVIDIA NIM', group: 'popular', protocol: 'openai', baseUrl: 'https://integrate.api.nvidia.com/v1', envKey: 'NVIDIA_API_KEY', credentialPlaceholder: 'nvapi-…' },
  { id: 'groq', label: 'Groq', group: 'popular', protocol: 'openai', baseUrl: 'https://api.groq.com/openai/v1', envKey: 'GROQ_API_KEY', credentialPlaceholder: 'gsk_…' },
  { id: 'mistral', label: 'Mistral AI', group: 'popular', protocol: 'openai', baseUrl: 'https://api.mistral.ai/v1', envKey: 'MISTRAL_API_KEY', credentialPlaceholder: '…' },
  { id: 'deepseek', label: 'DeepSeek', group: 'popular', protocol: 'openai', baseUrl: 'https://api.deepseek.com', envKey: 'DEEPSEEK_API_KEY', credentialPlaceholder: 'sk-…' },
  { id: 'xai', label: 'xAI', group: 'popular', protocol: 'xai', baseUrl: 'https://api.x.ai/v1', modelsPath: 'language-models', envKey: 'XAI_API_KEY', credentialPlaceholder: 'xai-…' },
  { id: 'together', label: 'Together AI', group: 'more', protocol: 'openai', baseUrl: 'https://api.together.xyz/v1', envKey: 'TOGETHER_API_KEY', credentialPlaceholder: '…' },
  { id: 'fireworks', label: 'Fireworks AI', group: 'more', protocol: 'openai', baseUrl: 'https://api.fireworks.ai/inference/v1', envKey: 'FIREWORKS_API_KEY', credentialPlaceholder: '…' },
  { id: 'cerebras', label: 'Cerebras', group: 'more', protocol: 'openai', baseUrl: 'https://api.cerebras.ai/v1', envKey: 'CEREBRAS_API_KEY', credentialPlaceholder: 'csk-…' },
  { id: 'sambanova', label: 'SambaNova', group: 'more', protocol: 'openai', baseUrl: 'https://api.sambanova.ai/v1', envKey: 'SAMBANOVA_API_KEY', credentialPlaceholder: '…' },
  { id: 'perplexity', label: 'Perplexity', group: 'more', protocol: 'openai', baseUrl: 'https://api.perplexity.ai', envKey: 'PERPLEXITY_API_KEY', credentialPlaceholder: 'pplx-…' },
  { id: 'deepinfra', label: 'DeepInfra', group: 'more', protocol: 'openai', baseUrl: 'https://api.deepinfra.com/v1/openai', envKey: 'DEEPINFRA_API_KEY', credentialPlaceholder: '…' },
  { id: 'huggingface', label: 'Hugging Face', group: 'more', protocol: 'openai', baseUrl: 'https://router.huggingface.co/v1', envKey: 'HF_TOKEN', credentialPlaceholder: 'hf_…' },
  { id: 'ollama', label: 'Ollama (local)', group: 'local', protocol: 'openai', baseUrl: 'http://localhost:11434/v1', apiKeyRequired: false, credentialPlaceholder: '' },
  { id: 'lmstudio', label: 'LM Studio (local)', group: 'local', protocol: 'openai', baseUrl: 'http://localhost:1234/v1', apiKeyRequired: false, credentialPlaceholder: '' },
  { id: 'custom', label: 'OpenAI compatible (custom)', group: 'custom', protocol: 'openai', baseUrl: '', apiKeyRequired: false, credentialPlaceholder: 'Clé API facultative' },
];

const byId = new Map(providers.map((provider) => [provider.id, Object.freeze({ apiKeyRequired: true, ...provider })]));

export function getProvider(id) {
  return byId.get(String(id || '').trim().toLowerCase()) || null;
}

export function listProviders() {
  return [...byId.values()].map(({ id, label, group, protocol, baseUrl, apiKeyRequired, credentialPlaceholder }) => ({
    id, label, group, protocol, baseUrl, apiKeyRequired, credentialPlaceholder,
  }));
}

export function normalizeBaseUrl(value) {
  let url;
  try { url = new URL(String(value || '').trim()); }
  catch { throw new Error('Adresse du fournisseur invalide.'); }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash) {
    throw new Error('Utilisez une adresse HTTP ou HTTPS sans identifiants ni paramètres.');
  }
  return url.toString().replace(/\/+$/, '');
}

export function providerUrl(provider, baseUrl, path = '') {
  const base = normalizeBaseUrl(baseUrl || provider?.baseUrl);
  return new URL(String(path || '').replace(/^\/+/, ''), `${base}/`);
}

export function providerHeaders(provider, apiKey, appUrl = '') {
  const headers = { 'Content-Type': 'application/json' };
  if (apiKey) {
    if (provider.protocol === 'anthropic') {
      headers['x-api-key'] = apiKey;
      headers['anthropic-version'] = '2023-06-01';
    } else if (provider.protocol === 'gemini') {
      headers['x-goog-api-key'] = apiKey;
    } else {
      headers.Authorization = `Bearer ${apiKey}`;
    }
  }
  if (provider.id === 'openrouter') {
    if (appUrl) headers['HTTP-Referer'] = appUrl;
    headers['X-Title'] = 'Shark';
  }
  return headers;
}

export function configuredBaseUrl(provider) {
  const env = process.env;
  if (env.AI_BASE_URL) return env.AI_BASE_URL;
  const legacyEndpoint = provider.id === 'nvidia' ? env.NVIDIA_API_URL : provider.id === 'openrouter' ? env.OPENROUTER_API_URL : '';
  if (legacyEndpoint) return String(legacyEndpoint).replace(/\/(?:chat\/completions|messages)\/?(?:\?.*)?$/i, '');
  return provider.baseUrl;
}
