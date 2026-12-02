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
  localDiagnostics() { return this.request('/api/local/diagnostics'); },
  configureLocalAI(provider, apiKey, baseUrl) { return this.request('/api/local/ai', { method: 'POST', body: { provider, apiKey, baseUrl } }); },
  androidToolchainStatus() { return this.request('/api/local/toolchain/status'); },
  installAndroidToolchain(acceptAndroidLicenses) { return this.request('/api/local/toolchain/install', { method: 'POST', body: { acceptAndroidLicenses } }); },
  androidToolchainInstallStatus(id) { return this.request(`/api/local/toolchain/install/${encodeURIComponent(id)}`); },
  androidEmulatorStatus(id) { return this.request(`/api/projects/${encodeURIComponent(id)}/emulator`); },
  startAndroidEmulator(id, acceptLicenses = false) { return this.request(`/api/projects/${encodeURIComponent(id)}/emulator/start`, { method: 'POST', body: { acceptLicenses } }); },
  stopAndroidEmulator(id) { return this.request(`/api/projects/${encodeURIComponent(id)}/emulator/stop`, { method: 'POST', body: {} }); },
  installProjectOnAndroidEmulator(id) { return this.request(`/api/projects/${encodeURIComponent(id)}/emulator/install`, { method: 'POST', body: {} }); },
  androidEmulatorAction(id, action) { return this.request(`/api/projects/${encodeURIComponent(id)}/emulator/actions`, { method: 'POST', body: { action } }); },
  androidEmulatorLogcat(id, tag = '', signal) { return this.request(`/api/projects/${encodeURIComponent(id)}/emulator/logcat?tag=${encodeURIComponent(tag)}`, { signal }); },
  androidEmulatorJob(id, jobId) { return this.request(`/api/projects/${encodeURIComponent(id)}/emulator/jobs/${encodeURIComponent(jobId)}`); },
  androidEmulatorScreenshot(id) { return this.request(`/api/projects/${encodeURIComponent(id)}/emulator/screenshot`, { raw: true }); },
  androidEmulatorInput(id, input) { return this.request(`/api/projects/${encodeURIComponent(id)}/emulator/input`, { method: 'POST', body: input }); },
  androidEmulatorDisplay(id, display) { return this.request(`/api/projects/${encodeURIComponent(id)}/emulator/display`, { method: 'POST', body: display }); },
  selectAndroidEmulatorElement(id, x, y) { return this.request(`/api/projects/${encodeURIComponent(id)}/emulator/select`, { method: 'POST', body: { x, y } }); },
  me() { return this.request('/api/auth/me'); },
  login(email, password) { return this.request('/api/auth/login', { method: 'POST', body: { email, password } }); },
  signup(name, email, password) { return this.request('/api/auth/signup', { method: 'POST', body: { name, email, password } }); },
  verifyEmail(token) { return this.request('/api/auth/verify-email', { method: 'POST', body: { token } }); },
  resendVerification(email) { return this.request('/api/auth/resend-verification', { method: 'POST', body: { email } }); },
  logout() { return this.request('/api/auth/logout', { method: 'POST', body: {} }).catch(() => {}); },
  updateMe(body) { return this.request('/api/auth/me', { method: 'PATCH', body }); },
  deleteMe(password) { return this.request('/api/auth/me', { method: 'DELETE', body: { password } }); },

  listProjects() { return this.request('/api/projects'); },
  listTemplates() { return this.request('/api/templates'); },
  listNativeTemplates() { return this.request('/api/native-templates'); },
  createProject(name, target = 'web') { return this.request('/api/projects', { method: 'POST', body: { name, target } }); },
  createProjectFromTemplate(templateId, locale = 'fr') { return this.request('/api/projects/from-template', { method: 'POST', body: { templateId, locale } }); },
  createProjectFromNativeTemplate(templateId, locale = 'fr') { return this.request('/api/projects/from-native-template', { method: 'POST', body: { templateId, locale } }); },
  getProject(id) { return this.request(`/api/projects/${encodeURIComponent(id)}`); },
  createPreviewSession(id, html, previewToken) {
    return this.request(`/api/projects/${encodeURIComponent(id)}/preview-session`, { method: 'POST', body: { html, previewToken } });
  },
  rebuildProjectPreview(id) { return this.request(`/api/projects/${encodeURIComponent(id)}?rebuildPreview=1`); },
  async buildMobileProject(id, platform, project, onProgress = () => {}) {
    const response = await this.request(`/api/projects/${encodeURIComponent(id)}/build/${encodeURIComponent(platform)}`, {
      method: 'POST', body: {}, raw: true,
    });
    const contentType = (response.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    if (contentType !== 'application/json') return response;

    let ticket;
    try { ticket = await response.json(); } catch { throw new ApiError('Le ticket de compilation est invalide.', 502); }
    if (ticket?.jobId) {
      const projectPath = `/api/projects/${encodeURIComponent(id)}/build-jobs/${encodeURIComponent(ticket.jobId)}`;
      while (true) {
        const job = await this.request(projectPath);
        onProgress(job);
        if (job.status === 'failed') throw new ApiError(job.error || 'La compilation a échoué.', 500);
        if (job.status === 'complete') return this.request(`${projectPath}/download`, { raw: true });
        await new Promise((resolve) => setTimeout(resolve, 800));
      }
    }
    if (!ticket?.workerUrl || !ticket?.token) throw new ApiError('Le service de compilation n’est pas configuré.', 503);
    onProgress({ stage: 'Compilation distante en cours…', progress: 50 });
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
    if (artifact.ok) {
      onProgress({ stage: platform === 'android' ? 'APK prêt au téléchargement' : 'IPA prêt au téléchargement', progress: 100 });
      return artifact;
    }
    let details = null;
    try { details = await artifact.json(); } catch { /* erreur de compilation sans détail JSON */ }
    throw new ApiError(details?.error || `La compilation a échoué (${artifact.status}).`, artifact.status);
  },
  updateProject(id, body) { return this.request(`/api/projects/${encodeURIComponent(id)}`, { method: 'PATCH', body }); },
  updateProjectFiles(id, files, baseVersionId, locale = 'fr') { return this.request(`/api/projects/${encodeURIComponent(id)}/files`, { method: 'PATCH', body: { files, baseVersionId, locale } }); },
  async transcribeAudio(blob, locale = 'fr') {
    if (!this.base) throw new ApiError("Aucun serveur n'est configuré.", 0);
    const headers = { 'Content-Type': blob.type || 'audio/webm' };
    if (this.token) headers.Authorization = `Bearer ${this.token}`;
    let response;
    try {
      response = await fetch(`${this.base}/api/speech/transcribe?language=${encodeURIComponent(locale)}`, { method: 'POST', headers, body: blob });
    } catch (error) {
      if (error.name === 'AbortError') throw error;
      throw new ApiError('Impossible de joindre le service de dictée.', 0);
    }
    let data = null;
    try { data = await response.json(); } catch { /* erreur sans JSON */ }
    if (!response.ok) throw new ApiError(data?.error || `Erreur ${response.status}`, response.status, data?.code);
    return data;
  },
  deleteProject(id) { return this.request(`/api/projects/${encodeURIComponent(id)}`, { method: 'DELETE' }); },
  duplicateProject(id) { return this.request(`/api/projects/${encodeURIComponent(id)}/duplicate`, { method: 'POST', body: {} }); },
  restoreVersion(id, vid) { return this.request(`/api/projects/${encodeURIComponent(id)}/versions/${encodeURIComponent(vid)}/restore`, { method: 'POST', body: {} }); },
  shareUrl(id) { return `${this.base}/share/${id}`; },

  // Génération en flux NDJSON : appelle onEvent pour chaque événement
  async generate(id, prompt, model, { signal, onEvent, attachments = [], intent = 'auto', internalAction = false }) {
    const res = await this.request(`/api/projects/${encodeURIComponent(id)}/generate`, {
      method: 'POST', body: { prompt, model, attachments, intent, internalAction }, signal, raw: true,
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
