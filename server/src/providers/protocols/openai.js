import { providerHeaders, providerUrl } from '../registry.js';
import { providerError, AIError } from '../errors.js';
import { readSseJson } from './sse.js';

function deltaText(content) {
  if (typeof content === 'string') return content;
  if (!Array.isArray(content)) return '';
  return content.map((part) => typeof part === 'string' ? part : part?.text || '').join('');
}

export async function* streamOpenAI({ provider, baseUrl, apiKey, model, messages, signal, maxTokens, appUrl, reasoningEffort }) {
  const isNvidia = provider.id === 'nvidia';
  const isOpenAIReasoning = provider.id === 'openai' && /^(?:gpt-5|o[1-9])/i.test(model);
  const useReasoningEffort = isNvidia && /^(?:minimaxai\/minimax-m3\.1-flash|moonshotai\/kimi-k3\.1-pro)$/i.test(model);
  let response;
  try {
    response = await fetch(providerUrl(provider, baseUrl, 'chat/completions'), {
      method: 'POST', signal,
      headers: providerHeaders(provider, apiKey, appUrl),
      body: JSON.stringify({
        model, messages, stream: true,
        ...(isOpenAIReasoning ? { max_completion_tokens: maxTokens } : { max_tokens: maxTokens }),
        ...(!isOpenAIReasoning ? { temperature: isNvidia ? 1 : 0.4 } : {}),
        ...(isNvidia ? { top_p: 0.95 } : {}),
        ...(useReasoningEffort ? { reasoning_effort: reasoningEffort || 'low' } : {}),
      }),
    });
  } catch (error) {
    if (error.name === 'AbortError') return;
    throw new AIError(`Impossible de joindre ${provider.label}.`);
  }
  if (!response.ok) throw await providerError(response, provider);
  try {
    for await (const item of readSseJson(response)) {
      if (item.error) throw new AIError(item.error.message || 'Erreur du modèle.');
      const text = deltaText(item.choices?.[0]?.delta?.content);
      if (text) yield text;
    }
  } catch (error) {
    if (error.name === 'AbortError') return;
    throw error;
  }
}
