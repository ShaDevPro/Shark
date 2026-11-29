// Client de l'API Shark. Authentification par jeton « Bearer ».
const K_SERVER = 'atelier:server';
const K_TOKEN = 'atelier:token';

const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* stockage indisponible */ } },
};

export class ApiError extends Error {
  constructor(message, status, code) { super(message); this.status = status; this.code = code; }
}

const clean = (u) => String(u || '').trim().replace(/\/+$/, '');

export const api = {
  get base() { return clean(window.SHARK_API_URL || window.ATELIER_API_URL) || clean(store.get(K_SERVER)); },
  get fixedBase() { return Boolean(clean(window.SHARK_API_URL || window.ATELIER_API_URL)); },
  setBase(url) { store.set(K_SERVER, clean(url) || null); },
  get token() { return store.get(K_TOKEN); },
  setToken(t) { store.set(K_TOKEN, t || null); },

  async request(path, { method = 'GET', body, signal, raw } = {}) {
    if (!this.base) throw new ApiError("Aucun serveur n'est configuré.", 0);
    const headers = {};
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (this.token) headers.Authorization = `Bearer ${this.token}`;
    let res;
    try {
      res = await fetch(this.base + path, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined, signal });
    } catch (e) {
      if (e.name === 'AbortError') throw e;
      throw new ApiError('Impossible de joindre le serveur.', 0);
    }
    if (raw && res.ok) return res;
    let data = null;
    try { data = await res.json(); } catch { /* corps vide */ }
    if (!res.ok) {
      if (res.status === 401 && this.token && !path.startsWith('/api/auth/login')) this.setToken(null);
      throw new ApiError(data?.error || `Erreur ${res.status}`, res.status, data?.code);
    }
    return data;
  },

  // Teste une adresse de serveur sans l'enregistrer
  async probe(url) {
    const res = await fetch(clean(url) + '/api/config').catch(() => null);
    if (!res) throw new ApiError("Serveur injoignable (adresse incorrecte ou CORS non autorisé).", 0);
    let data = null;
    try { data = await res.json(); } catch { /* pas du JSON */ }
    if (!res.ok) throw new ApiError(data?.error || `Le serveur a répondu ${res.status}.`, res.status);
    if (!data?.models) throw new ApiError("Cette adresse ne correspond pas au backend Shark.", 0);
    return data;
  },

  config() { return this.request('/api/config'); },
  me() { return this.request('/api/auth/me'); },
  login(email, password) { return this.request('/api/auth/login', { method: 'POST', body: { email, password } }); },
  signup(name, email, password) { return this.request('/api/auth/signup', { method: 'POST', body: { name, email, password } }); },
  verifyEmail(token) { return this.request('/api/auth/verify-email', { method: 'POST', body: { token } }); },
  resendVerification(email) { return this.request('/api/auth/resend-verification', { method: 'POST', body: { email } }); },
  logout() { return this.request('/api/auth/logout', { method: 'POST', body: {} }).catch(() => {}); },
  updateMe(body) { return this.request('/api/auth/me', { method: 'PATCH', body }); },
  deleteMe(password) { return this.request('/api/auth/me', { method: 'DELETE', body: { password } }); },

  listProjects() { return this.request('/api/projects'); },
  createProject(name) { return this.request('/api/projects', { method: 'POST', body: { name } }); },
  getProject(id) { return this.request(`/api/projects/${encodeURIComponent(id)}`); },
  async buildMobileProject(id, platform, project) {
    const response = await this.request(`/api/projects/${encodeURIComponent(id)}/build/${encodeURIComponent(platform)}`, {
      method: 'POST', body: {}, raw: true,
    });
    const contentType = (response.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    if (contentType !== 'application/json') return response;

    let ticket;
    try { ticket = await response.json(); } catch { throw new ApiError('Le ticket de compilation est invalide.', 502); }
    if (!ticket?.workerUrl || !ticket?.token) throw new ApiError('Le service de compilation n’est pas configuré.', 503);
    let artifact;
    try {
      artifact = await fetch(clean(ticket.workerUrl) + `/build/${encodeURIComponent(platform)}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${ticket.token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ project: { id: project.id, name: project.name, html: project.html, files: project.files } }),
      });
    } catch (error) {
      if (error.name === 'AbortError') throw error;
      throw new ApiError('Impossible de joindre le service de compilation.', 0);
    }
    if (artifact.ok) return artifact;
    let details = null;
    try { details = await artifact.json(); } catch { /* erreur de compilation sans détail JSON */ }
    throw new ApiError(details?.error || `La compilation a échoué (${artifact.status}).`, artifact.status);
  },
  updateProject(id, body) { return this.request(`/api/projects/${encodeURIComponent(id)}`, { method: 'PATCH', body }); },
  deleteProject(id) { return this.request(`/api/projects/${encodeURIComponent(id)}`, { method: 'DELETE' }); },
  duplicateProject(id) { return this.request(`/api/projects/${encodeURIComponent(id)}/duplicate`, { method: 'POST', body: {} }); },
  restoreVersion(id, vid) { return this.request(`/api/projects/${encodeURIComponent(id)}/versions/${encodeURIComponent(vid)}/restore`, { method: 'POST', body: {} }); },
  shareUrl(id) { return `${this.base}/share/${id}`; },

  // Génération en flux NDJSON : appelle onEvent pour chaque événement
  async generate(id, prompt, model, { signal, onEvent, attachments = [] }) {
    const res = await this.request(`/api/projects/${encodeURIComponent(id)}/generate`, {
      method: 'POST', body: { prompt, model, attachments }, signal, raw: true,
    });
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let nl;
      while ((nl = buffer.indexOf('\n')) !== -1) {
        const line = buffer.slice(0, nl).trim();
        buffer = buffer.slice(nl + 1);
        if (!line) continue;
        try { onEvent(JSON.parse(line)); } catch { /* ligne invalide */ }
      }
    }
    if (buffer.trim()) { try { onEvent(JSON.parse(buffer)); } catch { /* ignore */ } }
  },

  async chat(prompt, model, { projectId, history, signal, onEvent, attachments = [] }) {
    const res = await this.request('/api/chat', {
      method: 'POST', body: { prompt, model, projectId, history, attachments }, signal, raw: true,
    });
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let nl;
      while ((nl = buffer.indexOf('\n')) !== -1) {
        const line = buffer.slice(0, nl).trim();
        buffer = buffer.slice(nl + 1);
        if (!line) continue;
        try { onEvent(JSON.parse(line)); } catch { /* ligne invalide */ }
      }
    }
    if (buffer.trim()) { try { onEvent(JSON.parse(buffer)); } catch { /* ignore */ } }
  },
};
