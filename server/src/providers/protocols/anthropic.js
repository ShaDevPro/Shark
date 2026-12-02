import { providerHeaders, providerUrl } from '../registry.js';
import { providerError, AIError } from '../errors.js';
import { readSseJson } from './sse.js';

function toAnthropicContent(content) {
  if (typeof content === 'string') return content;
  if (!Array.isArray(content)) return String(content ?? '');
  return content.map((part) => {
    if (part?.type === 'text') return { type: 'text', text: String(part.text || '') };
    const imageUrl = part?.image_url?.url || part?.url || '';
    const data = imageUrl.match(/^data:(image\/[\w.+-]+);base64,([A-Za-z0-9+/=]+)$/i);
    if (data) return { type: 'image', source: { type: 'base64', media_type: data[1], data: data[2] } };
    if (/^https:\/\//i.test(imageUrl)) return { type: 'image', source: { type: 'url', url: imageUrl } };
    return null;
  }).filter(Boolean);
}

export async function* streamAnthropic({ provider, baseUrl, apiKey, model, messages, signal, maxTokens }) {
  const system = messages.filter((message) => message.role === 'system').map((message) => toAnthropicContent(message.content)).flat().join('\n\n');
  const conversation = messages.filter((message) => message.role !== 'system').map((message) => ({
    role: message.role === 'assistant' ? 'assistant' : 'user',
    content: toAnthropicContent(message.content),
  }));
  let response;
  try {
    response = await fetch(providerUrl(provider, baseUrl, 'messages'), {
      method: 'POST', signal,
      headers: providerHeaders(provider, apiKey),
      body: JSON.stringify({ model, messages: conversation, stream: true, max_tokens: maxTokens, temperature: 0.4, ...(system ? { system } : {}) }),
    });
  } catch (error) {
    if (error.name === 'AbortError') return;
    throw new AIError(`Impossible de joindre ${provider.label}.`);
  }
  if (!response.ok) throw await providerError(response, provider);
  try {
    for await (const item of readSseJson(response)) {
      if (item.type === 'error') throw new AIError(item.error?.message || 'Erreur du modèle.');
      if (item.type === 'content_block_delta' && item.delta?.type === 'text_delta' && item.delta.text) yield item.delta.text;
    }
  } catch (error) {
    if (error.name === 'AbortError') return;
    throw error;
  }
}
