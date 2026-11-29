import { config } from '../config.js';

export class AIError extends Error {
  constructor(message, status = 502) { super(message); this.status = status; this.expose = true; }
}

/**
 * Appelle le fournisseur IA configuré en streaming.
 * @param {{model:string, messages:Array, signal?:AbortSignal}} opts
 */
export async function* streamChat({ model, messages, signal, maxTokens = config.maxTokens }) {
  if (!config.aiKey) {
    const keyName = config.aiProvider === 'nvidia' ? 'NVIDIA_API_KEY' : 'OPENROUTER_API_KEY';
    throw new AIError(`La clé ${keyName} n'est pas configurée sur le serveur.`, 503);
  }

  let res;
  const useReasoningEffort = config.aiProvider === 'nvidia' && /^(?:minimaxai\/minimax-m3\.1-flash|moonshotai\/kimi-k3\.1-pro)$/i.test(model);
  const configuredEffort = config.reasoningEffort || 'low';
  const reasoningEffort = model.startsWith('moonshotai/') && !['low', 'high', 'max'].includes(configuredEffort) ? 'low' : configuredEffort;
  try {
    res = await fetch(config.aiEndpoint, {
      method: 'POST',
      signal,
      headers: {
        Authorization: `Bearer ${config.aiKey}`,
        'Content-Type': 'application/json',
        ...(config.aiProvider === 'openrouter' ? { 'HTTP-Referer': config.publicUrl, 'X-Title': config.appName } : {}),
      },
      body: JSON.stringify({
        model,
        messages,
        stream: true,
        max_tokens: maxTokens,
        temperature: config.aiProvider === 'nvidia' ? 1 : 0.4,
        ...(config.aiProvider === 'nvidia' ? { top_p: 0.95 } : {}),
        ...(useReasoningEffort ? { reasoning_effort: reasoningEffort } : {}),
      }),
    });
  } catch (e) {
    if (e.name === 'AbortError') return;
    throw new AIError(`Impossible de joindre ${config.aiProvider === 'nvidia' ? 'NVIDIA NIM' : 'OpenRouter'}.`);
  }

  if (!res.ok) {
    const providerName = config.aiProvider === 'nvidia' ? 'NVIDIA NIM' : 'OpenRouter';
    let msg = `${providerName} a répondu ${res.status}`;
    try {
      const body = await res.json();
      if (body?.error?.message || body?.detail) msg = body.error?.message || body.detail;
    } catch { /* corps non JSON */ }
    if (res.status === 401) msg = `Clé ${config.aiProvider === 'nvidia' ? 'NVIDIA' : 'OpenRouter'} invalide.`;
    if (res.status === 402) msg = config.aiProvider === 'nvidia' ? 'Limite de l’accès de prototypage NVIDIA atteinte.' : 'Crédits OpenRouter insuffisants.';
    if (res.status === 429) msg = 'Le modèle est saturé ou la limite gratuite est atteinte. Réessayez un peu plus tard.';
    throw new AIError(msg, res.status === 401 || res.status === 402 ? 503 : 502);
  }

  const decoder = new TextDecoder();
  let buffer = '';
  try {
    for await (const chunk of res.body) {
      buffer += decoder.decode(chunk, { stream: true });
      let nl;
      while ((nl = buffer.indexOf('\n')) !== -1) {
        const line = buffer.slice(0, nl).trim();
        buffer = buffer.slice(nl + 1);
        if (!line || line.startsWith(':')) continue; // commentaires « keep-alive »
        if (!line.startsWith('data:')) continue;
        const data = line.slice(5).trim();
        if (data === '[DONE]') return;
        let json;
        try { json = JSON.parse(data); } catch { continue; }
        if (json.error) throw new AIError(json.error.message || 'Erreur du modèle.');
        const text = json.choices?.[0]?.delta?.content;
        if (text) yield text;
      }
    }
  } catch (e) {
    if (e.name === 'AbortError') return;
    throw e;
  }
}
