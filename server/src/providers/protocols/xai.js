import { providerHeaders, providerUrl } from '../registry.js';
import { providerError, AIError } from '../errors.js';
import { readSseJson } from './sse.js';

function inputContent(content) {
  if (typeof content === 'string') return content;
  if (!Array.isArray(content)) return String(content ?? '');
  return content.map((part) => {
    if (part?.type === 'text') return { type: 'input_text', text: String(part.text || '') };
    const imageUrl = part?.image_url?.url || part?.url || '';
    if (/^data:image\/[\w.+-]+;base64,[A-Za-z0-9+/=]+$/i.test(imageUrl) || /^https:\/\//i.test(imageUrl)) {
      return { type: 'input_image', image_url: imageUrl };
    }
    return null;
  }).filter(Boolean);
}

export async function* streamXai({ provider, baseUrl, apiKey, model, messages, signal, maxTokens }) {
  const instructions = messages.filter((message) => message.role === 'system').map((message) => inputContent(message.content)).join('\n\n');
  const input = messages.filter((message) => message.role !== 'system').map((message) => ({
    role: message.role === 'assistant' ? 'assistant' : 'user',
    content: inputContent(message.content),
  }));
  let response;
  try {
    response = await fetch(providerUrl(provider, baseUrl, 'responses'), {
      method: 'POST', signal,
      headers: providerHeaders(provider, apiKey),
      body: JSON.stringify({
        model, input, stream: true, max_output_tokens: maxTokens,
        ...(instructions ? { instructions } : {}),
      }),
    });
  } catch (error) {
    if (error.name === 'AbortError') return;
    throw new AIError(`Impossible de joindre ${provider.label}.`);
  }
  if (!response.ok) throw await providerError(response, provider);
  try {
    for await (const item of readSseJson(response)) {
      if (item.type === 'error' || item.type === 'response.failed') {
        throw new AIError(item.error?.message || item.response?.error?.message || 'Erreur du modèle.');
      }
      if (item.type === 'response.output_text.delta' && item.delta) yield item.delta;
    }
  } catch (error) {
    if (error.name === 'AbortError') return;
    throw error;
  }
}
