import { providerHeaders, providerUrl } from '../registry.js';
import { providerError, AIError } from '../errors.js';
import { readSseJson } from './sse.js';

function geminiParts(content) {
  if (typeof content === 'string') return [{ text: content }];
  if (!Array.isArray(content)) return [{ text: String(content ?? '') }];
  return content.map((part) => {
    if (part?.type === 'text') return { text: String(part.text || '') };
    const imageUrl = part?.image_url?.url || part?.url || '';
    const data = imageUrl.match(/^data:(image\/[\w.+-]+);base64,([A-Za-z0-9+/=]+)$/i);
    if (data) return { inlineData: { mimeType: data[1], data: data[2] } };
    if (/^https:\/\//i.test(imageUrl)) return { fileData: { fileUri: imageUrl, mimeType: 'image/jpeg' } };
    return null;
  }).filter(Boolean);
}

export async function* streamGemini({ provider, baseUrl, apiKey, model, messages, signal, maxTokens }) {
  const modelId = String(model).replace(/^models\//, '');
  const systemParts = messages.filter((message) => message.role === 'system').flatMap((message) => geminiParts(message.content));
  const contents = messages.filter((message) => message.role !== 'system').map((message) => ({
    role: message.role === 'assistant' ? 'model' : 'user',
    parts: geminiParts(message.content),
  }));
  const url = providerUrl(provider, baseUrl, `models/${encodeURIComponent(modelId)}:streamGenerateContent`);
  url.searchParams.set('alt', 'sse');
  let response;
  try {
    response = await fetch(url, {
      method: 'POST', signal,
      headers: providerHeaders(provider, apiKey),
      body: JSON.stringify({
        contents,
        ...(systemParts.length ? { systemInstruction: { parts: systemParts } } : {}),
        generationConfig: { maxOutputTokens: maxTokens, temperature: 0.4 },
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
      const text = item.candidates?.[0]?.content?.parts?.map((part) => part.text || '').join('') || '';
      if (text) yield text;
    }
  } catch (error) {
    if (error.name === 'AbortError') return;
    throw error;
  }
}
