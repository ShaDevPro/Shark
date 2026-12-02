import { getProvider, providerHeaders, providerUrl } from './registry.js';
import { modelToolSupport } from './model-capabilities.js';

function imageCapable(model, id) {
  const modalities = [
    ...(Array.isArray(model?.architecture?.input_modalities) ? model.architecture.input_modalities : []),
    ...(Array.isArray(model?.input_modalities) ? model.input_modalities : []),
    ...(Array.isArray(model?.supportedInputTypes) ? model.supportedInputTypes : []),
  ].map((value) => String(value).toLowerCase());
  return modalities.includes('image') || /(?:gemini|gemma-3|vision|(?:^|-)vl(?:-|$)|\bomni\b|nemotron-3-nano-omni|llava|pixtral|mistral-large-4|claude-(?:3|4|sonnet|opus|haiku)|gpt-(?:4o|4\.1|5)|m3\.1)/i.test(id);
}

function modelId(model) {
  return String(model?.id || model?.name || '').replace(/^models\//, '').trim();
}

function usable(model, id, provider) {
  if (modelToolSupport(id, provider.id, model) === 'unsupported') return false;
  if (provider.protocol === 'gemini') {
    return !Array.isArray(model?.supportedGenerationMethods) || model.supportedGenerationMethods.includes('generateContent');
  }
  const outputModalities = [
    ...(Array.isArray(model?.architecture?.output_modalities) ? model.architecture.output_modalities : []),
    ...(Array.isArray(model?.output_modalities) ? model.output_modalities : []),
  ].map((value) => String(value).toLowerCase());
  if (outputModalities.length && !outputModalities.includes('text')) return false;
  if (model?.type && !['chat', 'language', 'text-generation', 'text_generation'].includes(String(model.type).toLowerCase())) return false;
  return true;
}

function normalizeModels(items, provider) {
  const byId = new Map();
  for (const model of items) {
    const id = modelId(model);
    if (!usable(model, id, provider)) continue;
    const label = String(model.displayName || model.name || model.label || id).replace(/^models\//, '');
    byId.set(id, { id, label, supportsImages: imageCapable(model, id), toolSupport: modelToolSupport(id, provider.id, model) });
  }
  return [...byId.values()];
}

async function readJson(url, headers, signal) {
  const response = await fetch(url, { headers, signal });
  if (!response.ok) {
    let detail = '';
    try {
      const body = await response.json();
      detail = body?.error?.message || body?.message || body?.detail || '';
    } catch { /* réponse non JSON */ }
    const message = [401, 403].includes(response.status)
      ? 'La clé API a été refusée par le fournisseur. Vérifiez-la puis réessayez.'
      : response.status === 429
        ? 'Limite de requêtes atteinte chez le fournisseur. Réessayez plus tard.'
        : response.status >= 500
          ? 'Le fournisseur IA est temporairement indisponible.'
          : detail || `Le fournisseur a répondu ${response.status}.`;
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }
  return response.json();
}

function appendQuery(url, values) {
  for (const [key, value] of Object.entries(values)) if (value) url.searchParams.set(key, value);
  return url;
}

export async function discoverModels({ provider: providerId, apiKey = '', baseUrl, timeoutMs = 10000 }) {
  const provider = getProvider(providerId);
  if (!provider) throw new Error('Fournisseur IA non pris en charge.');
  if (provider.apiKeyRequired && !apiKey) throw new Error('Une clé API est requise pour ce fournisseur.');
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(new Error('Délai de connexion dépassé.')), timeoutMs);
  const headers = providerHeaders(provider, apiKey);
  const models = [];
  try {
    if (provider.protocol === 'gemini') {
      let pageToken = '';
      for (let page = 0; page < 10; page += 1) {
        const url = appendQuery(providerUrl(provider, baseUrl, provider.modelsPath || 'models'), { pageSize: '100', pageToken });
        const body = await readJson(url, headers, controller.signal);
        models.push(...(Array.isArray(body.models) ? body.models : []));
        pageToken = body.nextPageToken || '';
        if (!pageToken) break;
      }
    } else if (provider.protocol === 'anthropic') {
      let afterId = '';
      for (let page = 0; page < 10; page += 1) {
        const url = appendQuery(providerUrl(provider, baseUrl, provider.modelsPath || 'models'), { limit: '100', after_id: afterId });
        const body = await readJson(url, headers, controller.signal);
        models.push(...(Array.isArray(body.data) ? body.data : []));
        afterId = body.has_more ? body.last_id || '' : '';
        if (!afterId) break;
      }
    } else {
      let after = '';
      for (let page = 0; page < 10; page += 1) {
        const url = appendQuery(providerUrl(provider, baseUrl, provider.modelsPath || 'models'), { after });
        const body = await readJson(url, headers, controller.signal);
        const data = Array.isArray(body) ? body : Array.isArray(body.data) ? body.data : Array.isArray(body.models) ? body.models : [];
        models.push(...data);
        const next = body.has_more ? String(body.last_id || data.at(-1)?.id || '') : '';
        if (!next || next === after) break;
        after = next;
      }
    }
    const normalized = normalizeModels(models, provider);
    if (!normalized.length) throw new Error('Aucun modèle de conversation compatible n’a été trouvé.');
    return normalized;
  } catch (error) {
    if (error.name === 'AbortError') throw new Error('Le délai de connexion au fournisseur est dépassé.');
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}
