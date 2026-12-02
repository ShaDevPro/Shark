import { createOpenAI } from '@ai-sdk/openai';
import { createAnthropic } from '@ai-sdk/anthropic';
import { createGoogle } from '@ai-sdk/google';
import { createOpenAICompatible } from '@ai-sdk/openai-compatible';
import { createXai } from '@ai-sdk/xai';
import { config } from '../config.js';
import { getProvider } from './registry.js';

function credentials(provider) {
  if (provider.apiKeyRequired && !config.aiKey) {
    throw new Error(`La clé ${provider.envKey || 'API'} n'est pas configurée sur le serveur.`);
  }
  return config.aiKey ? { apiKey: config.aiKey } : {};
}

export function createAgentModel(modelId) {
  const provider = getProvider(config.aiProvider);
  if (!provider) throw new Error('Fournisseur IA non pris en charge.');
  const common = { ...credentials(provider), baseURL: config.aiBaseUrl };

  if (provider.protocol === 'anthropic') return createAnthropic(common).messages(modelId);
  if (provider.protocol === 'gemini') return createGoogle(common).chat(modelId);
  if (provider.protocol === 'xai') {
    return createXai({ ...common, headers: { 'HTTP-Referer': config.appUrl, 'X-Title': 'Shark' } }).responses(modelId);
  }
  if (provider.id === 'openai') {
    return createOpenAI({ ...common, headers: { 'HTTP-Referer': config.appUrl, 'X-Title': 'Shark' } }).responses(modelId);
  }

  const headers = provider.id === 'openrouter'
    ? { 'HTTP-Referer': config.appUrl, 'X-Title': 'Shark' }
    : {};
  return createOpenAICompatible({
    name: provider.id,
    ...common,
    headers,
  }).chatModel(modelId);
}

export function createProviderWebSearchTools() {
  const provider = getProvider(config.aiProvider);
  if (provider?.id === 'openai') {
    const openai = createOpenAI({ ...credentials(provider), baseURL: config.aiBaseUrl });
    return { web_search: openai.tools.webSearch({}) };
  }
  if (provider?.protocol === 'anthropic') {
    const anthropic = createAnthropic({ ...credentials(provider), baseURL: config.aiBaseUrl });
    return { web_search: anthropic.tools.webSearch_20260318({ maxUses: 4 }) };
  }
  if (provider?.protocol === 'gemini') {
    const google = createGoogle({ ...credentials(provider), baseURL: config.aiBaseUrl });
    return { google_search: google.tools.googleSearch({}) };
  }
  if (provider?.protocol === 'xai') {
    const xai = createXai({ ...credentials(provider), baseURL: config.aiBaseUrl });
    return { web_search: xai.tools.webSearch({}) };
  }
  return {};
}
