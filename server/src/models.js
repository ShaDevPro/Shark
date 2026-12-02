import { config } from './config.js';
import { discoverModels } from './providers/models.js';
import { getProvider } from './providers/registry.js';

let checkedAt = 0;
let refreshPromise = null;
let checkedConnection = '';
const cacheMs = 5 * 60 * 1000;
const preferredProviderModels = {
  nvidia: ['minimaxai/minimax-m3.1-flash', 'nvidia/nemotron-3-ultra-550b-a55b', 'nvidia/nemotron-3.5-bolt-e4b'],
  openrouter: ['anthropic/claude-sonnet-4.5', 'openai/gpt-5-mini', 'google/gemini-2.5-flash'],
};

export function rememberModels(models) {
  const preferredDefault = config.defaultModel;
  config.models = models;
  config.defaultModel = models.some((model) => model.id === preferredDefault)
    ? preferredDefault
    : (preferredProviderModels[config.aiProvider] || []).find((id) => models.some((model) => model.id === id))
      || models[0]?.id || null;
  checkedConnection = `${config.aiProvider}:${config.aiBaseUrl}`;
  checkedAt = Date.now();
}

export async function refreshModels({ force = false } = {}) {
  const provider = getProvider(config.aiProvider);
  if (!provider || (provider.apiKeyRequired && !config.aiKey)) return config.models;
  const connection = `${provider.id}:${config.aiBaseUrl}`;
  const apiKey = config.aiKey;
  const baseUrl = config.aiBaseUrl;
  if (!force && connection === checkedConnection && Date.now() - checkedAt < cacheMs) return config.models;
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    try {
      const models = await discoverModels({ provider: provider.id, apiKey, baseUrl });
      if (`${config.aiProvider}:${config.aiBaseUrl}` !== connection || config.aiKey !== apiKey) return config.models;
      rememberModels(models);
      return models;
    } catch {
      // La configuration initiale ou les modèles précédemment chargés restent utilisables si le catalogue est momentanément inaccessible.
      return config.models;
    } finally {
      refreshPromise = null;
    }
  })();
  return refreshPromise;
}

export function selectedModel(candidate) {
  return config.models.some((model) => model.id === candidate)
    ? candidate
    : (config.defaultModel || config.models[0]?.id);
}

export function resolveSelectedModel(candidate, { imageInput = false } = {}) {
  const submitted = typeof candidate === 'string' ? candidate.trim() : '';
  const available = !submitted || config.models.some((model) => model.id === submitted);
  const catalogSelection = selectedModel(submitted);
  const model = imageInput ? modelForImages(catalogSelection) : catalogSelection;
  return {
    model,
    adjustment: submitted && !available ? 'unavailable' : imageInput && model !== catalogSelection ? 'images' : '',
  };
}

export function modelSupportsImages(id) {
  return /(?:gemini|gemma-3|vision|(?:^|-)vl(?:-|$)|\bomni\b|nemotron-3-nano-omni|llava|pixtral|mistral-large-4|claude-(?:3|4|sonnet|opus|haiku)|gpt-(?:4o|4\.1|5)|m3\.1)/i.test(String(id || ''));
}

export function modelForImages(candidate) {
  const selected = config.models.find((model) => model.id === candidate);
  if (selected?.supportsImages || modelSupportsImages(candidate)) return candidate;
  return config.models.find((model) => model.supportsImages || modelSupportsImages(model.id))?.id || null;
}
