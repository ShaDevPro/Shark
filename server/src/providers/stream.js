import { config } from '../config.js';
import { getProvider } from './registry.js';
import { AIError } from './errors.js';
import { streamOpenAI } from './protocols/openai.js';
import { streamAnthropic } from './protocols/anthropic.js';
import { streamGemini } from './protocols/gemini.js';
import { streamXai } from './protocols/xai.js';

export { AIError };

export async function* streamChat({ model, messages, signal, maxTokens = config.maxTokens }) {
  const provider = getProvider(config.aiProvider);
  if (!provider) throw new AIError('Fournisseur IA non pris en charge.', 503);
  if (provider.apiKeyRequired && !config.aiKey) {
    throw new AIError(`La clé ${provider.envKey || 'API'} n'est pas configurée sur le serveur.`, 503);
  }
  const options = {
    provider, baseUrl: config.aiBaseUrl, apiKey: config.aiKey, model, messages, signal, maxTokens,
    appUrl: config.appUrl, reasoningEffort: config.reasoningEffort,
  };
  if (provider.protocol === 'anthropic') yield* streamAnthropic(options);
  else if (provider.protocol === 'gemini') yield* streamGemini(options);
  else if (provider.protocol === 'xai') yield* streamXai(options);
  else if (provider.protocol === 'openai') yield* streamOpenAI(options);
  else throw new AIError(`Protocole ${provider.protocol} non pris en charge.`, 503);
}
