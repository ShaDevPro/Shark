export class AIError extends Error {
  constructor(message, status = 502) {
    super(message);
    this.status = status;
    this.expose = true;
  }
}

export async function providerError(response, provider) {
  let message = `${provider.label} a répondu ${response.status}.`;
  try {
    const body = await response.json();
    message = body?.error?.message || body?.error?.type || body?.message || body?.detail || message;
  } catch { /* réponse non JSON */ }
  if (response.status === 401 || response.status === 403) message = `La clé ou l’accès à ${provider.label} a été refusé.`;
  else if (response.status === 402) message = `Crédits ou facturation insuffisants chez ${provider.label}.`;
  else if (response.status === 429) message = `Limite de requêtes atteinte chez ${provider.label}. Réessayez plus tard.`;
  return new AIError(message, response.status === 401 || response.status === 402 ? 503 : 502);
}
