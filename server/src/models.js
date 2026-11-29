import { config } from './config.js';

const codingCatalogUrl = 'https://build.nvidia.com/models?label=coding';
const verifiedFallbackIds = [
  'minimaxai/minimax-m3.1-flash',
  'moonshotai/kimi-k3.1-pro',
  'poolside/laguna-xs-2.1',
];
const preferredOrder = new Map(verifiedFallbackIds.map((id, index) => [id, index]));
const knownLabels = new Map([
  ['minimaxai/minimax-m3.1-flash', 'MiniMax Flash'],
  ['moonshotai/kimi-k3.1-pro', 'Kimi Pro'],
  ['poolside/laguna-xs-2.1', 'Poolside Laguna XS'],
]);
let checkedAt = 0;
let refreshPromise = null;
const cacheMs = 10 * 60 * 1000;

function modelEndpoint() {
  const url = new URL(config.aiEndpoint);
  url.pathname = url.pathname.replace(/\/chat\/completions\/?$/, '/models');
  url.search = '';
  return url;
}

export function extractCodingCatalogIds(html) {
  const ids = [];
  for (const tag of html.match(/<a\b[^>]*>/gi) || []) {
    if (!/data-nvtrack-nav-object="artifact-card"/i.test(tag)) continue;
    const href = tag.match(/\bhref="\/([^"?#]+)"/i)?.[1];
    if (href && /^[\w.-]+\/[\w.-]+$/.test(href)) ids.push(href.toLowerCase());
  }
  return [...new Set(ids)];
}

function prettify(id) {
  return id.split('/').at(-1).replace(/[-_:]+/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
}

async function readJson(url, headers = {}) {
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(5000) });
  if (!response.ok) throw new Error(`Catalog returned ${response.status}`);
  return response.json();
}

async function readCodingCatalog() {
  const response = await fetch(codingCatalogUrl, { signal: AbortSignal.timeout(5000) });
  if (!response.ok) throw new Error(`NVIDIA catalog returned ${response.status}`);
  return extractCodingCatalogIds(await response.text());
}

export async function refreshModels({ force = false } = {}) {
  if (config.aiProvider !== 'nvidia' || !config.aiKey) return config.models;
  if (!force && Date.now() - checkedAt < cacheMs) return config.models;
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    try {
      const [catalogResult, endpointResult] = await Promise.allSettled([
        readCodingCatalog(),
        readJson(modelEndpoint(), { Authorization: `Bearer ${config.aiKey}` }),
      ]);
      const endpointModels = endpointResult.status === 'fulfilled' && Array.isArray(endpointResult.value?.data)
        ? endpointResult.value.data.map((model) => String(model.id || '').toLowerCase()).filter(Boolean)
        : [];
      if (!endpointModels.length) return config.models;

      const catalogIds = catalogResult.status === 'fulfilled' && catalogResult.value.length
        ? catalogResult.value
        : verifiedFallbackIds;
      const availableByNormalizedId = new Map(endpointModels.map((id) => [id.replace(/_/g, '.'), id]));
      const ids = [...new Set(catalogIds.map((id) => availableByNormalizedId.get(id.replace(/_/g, '.'))).filter(Boolean))];
      if (!ids.length) return config.models;

      ids.sort((a, b) => (preferredOrder.get(a) ?? 999) - (preferredOrder.get(b) ?? 999));
      config.models = ids.slice(0, 2).map((id) => ({ id, label: knownLabels.get(id) || prettify(id), supportsImages: modelSupportsImages(id) }));
      config.defaultModel = ids.includes('minimaxai/minimax-m3.1-flash')
        ? 'minimaxai/minimax-m3.1-flash'
        : ids[0];
      checkedAt = Date.now();
      return config.models;
    } catch {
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

export function modelSupportsImages(id) {
  return id === 'minimaxai/minimax-m3.1-flash' || /^google\/gemini-/i.test(id) || /^openai\/gpt-(?:4o|5)/i.test(id);
}

export function modelForImages(candidate) {
  const selected = config.models.find((model) => model.id === candidate);
  if (selected?.supportsImages || modelSupportsImages(candidate)) return candidate;
  return config.models.find((model) => model.supportsImages || modelSupportsImages(model.id))?.id || null;
}
