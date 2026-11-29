import { createIcons, icons } from 'https://cdn.jsdelivr.net/npm/lucide@latest/+esm';
import { api } from './api.js';
import { createProjectZip, createMobileProjectZip } from './zip.js';
import { isProjectPrompt, localConversationReply } from './intent.js';
import { getLanguage, t } from './i18n.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const icon = () => createIcons({ icons, attrs: { 'stroke-width': 2 } });

const MODELS = [
  { id: 'minimaxai/minimax-m3.1-flash', label: 'MiniMax Flash', supportsImages: true },
  { id: 'moonshotai/kimi-k3.1-pro', label: 'Kimi Pro' },
];
const SUGGESTIONS = [
  { icon: 'list-checks', text: "Gestionnaire de tâches", prompt: "Une app de gestion de tâches style Kanban avec colonnes À faire, En cours, Terminé, glisser-déposer et filtres." },
  { icon: 'store', text: "Site de restaurant", prompt: "Un site vitrine élégant pour un bistrot parisien : accueil, menu, horaires, galerie et formulaire de réservation." },
  { icon: 'calculator', text: "Calculatrice de prêt", prompt: "Une calculatrice de prêt immobilier avec mensualités, tableau d'amortissement et graphique." },
  { icon: 'gamepad-2', text: "Jeu du serpent", prompt: "Un jeu Snake moderne avec score, meilleur score, niveaux de vitesse et contrôles tactiles." },
  { icon: 'user', text: "Portfolio", prompt: "Un portfolio minimaliste pour une designer : projets en grille, à propos, contact." },
];

const state = {
  user: null,
  index: [],
  project: null,
  model: MODELS[0].id,
  busy: false,
  mobileBuildPlatform: '',
  abort: false,
  view: 'preview',
  device: 'desktop',
  pane: 'chat',
  config: null,
  authMode: 'login',
  abortController: null,
  pendingEmail: '',
  selectedFile: 'index.html',
  homeMessages: [],
  attachments: [],
  pendingChatPrompt: '',
  pendingChatHome: true,
  pendingChatUserAdded: false,
  pendingChatAttachments: [],
  pendingProjectAttachments: [],
  voiceHandsFree: false,
  voiceTarget: 'homePrompt',
  voiceRecognition: null,
  voiceRestartTimer: null,
  voiceStartFailures: 0,
  voiceAwaitingResponse: false,
  voiceSessionBase: '',
};

/* ---------- Utils ---------- */
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.remove('hidden');
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.add('hidden'), 2200);
}
const MAX_ATTACHMENT_BYTES = 2.7 * 1024 * 1024;
const MAX_ATTACHMENTS = 5;
function fileDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Lecture du fichier impossible.'));
    reader.readAsDataURL(file);
  });
}
async function optimizedAttachment(file) {
  if (file.size > 15 * 1024 * 1024) throw new Error(t('Fichier trop volumineux. La limite est de 2,7 Mo au total.'));
  let dataUrl = await fileDataUrl(file);
  let type = file.type || 'application/octet-stream';
  let size = file.size;
  if (type.startsWith('image/') && type !== 'image/svg+xml' && globalThis.createImageBitmap) {
    try {
      const bitmap = await createImageBitmap(file);
      const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const ctx = canvas.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height); bitmap.close();
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', .82));
      if (blob && (blob.size < size || !['image/jpeg', 'image/png', 'image/webp'].includes(type))) {
        dataUrl = await fileDataUrl(blob); type = 'image/jpeg'; size = blob.size;
      }
    } catch { /* le fichier original reste joignable */ }
  }
  return { name: file.name, type, size, dataUrl };
}
function renderAttachmentTrays() {
  for (const id of ['homeAttachmentTray', 'chatAttachmentTray']) {
    const tray = $(`#${id}`); if (!tray) continue;
    tray.hidden = !state.attachments.length;
    tray.innerHTML = state.attachments.map((file, index) => `
      <div class="attachment-chip" title="${esc(file.name)}">
        ${file.type.startsWith('image/') ? `<img src="${esc(file.dataUrl)}" alt="">` : '<i data-lucide="file" class="w-4 h-4 shrink-0"></i>'}
        <span class="attachment-name">${esc(file.name)}</span>
        <button type="button" data-attachment-remove="${index}" aria-label="${esc(t('Supprimer la pièce jointe'))}" title="${esc(t('Supprimer la pièce jointe'))}"><i data-lucide="x" class="w-3.5 h-3.5"></i></button>
      </div>`).join('');
  }
  icon();
}
async function addAttachments(fileList) {
  const files = [...(fileList || [])].filter(Boolean);
  if (state.attachments.length + files.length > MAX_ATTACHMENTS) { toast(t('Vous pouvez joindre jusqu’à 5 fichiers.')); return; }
  let additions = [];
  try { additions = await Promise.all(files.map(optimizedAttachment)); }
  catch (error) { toast(error.message || 'Lecture du fichier impossible.'); return; }
  const total = [...state.attachments, ...additions].reduce((sum, file) => sum + file.size, 0);
  if (total > MAX_ATTACHMENT_BYTES) { toast(t('Fichier trop volumineux. La limite est de 2,7 Mo au total.')); return; }
  state.attachments.push(...additions); renderAttachmentTrays();
}
function updateVoiceButtons() {
  $$('[data-voice-button]').forEach((button) => {
    const active = state.voiceHandsFree;
    button.setAttribute('aria-pressed', String(active));
    button.title = t(active ? 'Arrêter le chat vocal' : 'Démarrer le chat vocal mains libres');
    button.setAttribute('aria-label', button.title);
    const glyph = button.querySelector('i');
    if (glyph) glyph.setAttribute('data-lucide', active ? 'mic-off' : 'mic');
  });
  icon();
}
function stopVoiceSession() {
  state.voiceHandsFree = false; state.voiceAwaitingResponse = false;
  clearTimeout(state.voiceRestartTimer); state.voiceRestartTimer = null;
  state.voiceStartFailures = 0;
  try { state.voiceRecognition?.stop(); } catch {}
  state.voiceRecognition = null;
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  updateVoiceButtons();
}
function scheduleVoiceListening(delay = 300) {
  clearTimeout(state.voiceRestartTimer);
  state.voiceRestartTimer = setTimeout(() => {
    state.voiceRestartTimer = null;
    startVoiceListening();
  }, delay);
}
function voiceRecognitionError(error) {
  switch (error) {
    case 'not-allowed': return t('Autorisez le micro dans votre navigateur pour utiliser le chat vocal.');
    case 'service-not-allowed': return t('Le service vocal est bloqué par le navigateur ou l’appareil.');
    case 'audio-capture': return t('Aucun microphone actif n’a été détecté. Branchez un microphone et vérifiez les autorisations du navigateur.');
    case 'network': return t('Le service de reconnaissance vocale du navigateur est indisponible. Vérifiez votre connexion ou réessayez plus tard.');
    case 'language-not-supported': return t('Cette langue n’est pas prise en charge par le service vocal de ce navigateur.');
    default: return t('Le navigateur n’a pas pu reconnaître la commande vocale. Relancez le chat ou essayez un autre navigateur.');
  }
}
function startVoiceListening() {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!state.voiceHandsFree || state.voiceAwaitingResponse || state.busy || state.voiceRecognition || !Recognition) return;
  let recognition;
  try { recognition = new Recognition(); }
  catch { stopVoiceSession(); toast(t('Le navigateur n’a pas pu démarrer l’écoute. Vérifiez les réglages du microphone, puis réessayez.')); return; }
  state.voiceRecognition = recognition;
  recognition.lang = ({ fr: 'fr-FR', en: 'en-US', ar: 'ar-SA' })[getLanguage()] || 'fr-FR';
  recognition.continuous = false; recognition.interimResults = true; recognition.maxAlternatives = 1;
  const field = $(`#${state.voiceTarget}`);
  state.voiceSessionBase = field?.value.trim() ? `${field.value.trim()} ` : '';
  let transcript = '';
  recognition.onresult = (event) => {
    state.voiceStartFailures = 0;
    transcript = [...event.results].map((result) => result[0]?.transcript || '').join(' ').trim();
    if (field) field.value = `${state.voiceSessionBase}${transcript}`.trimStart();
  };
  recognition.onerror = (event) => {
    if (['no-speech', 'aborted'].includes(event.error)) return;
    const message = voiceRecognitionError(event.error);
    stopVoiceSession(); toast(message);
  };
  recognition.onend = () => {
    if (state.voiceRecognition === recognition) state.voiceRecognition = null;
    if (!state.voiceHandsFree) return;
    if (transcript) {
      const form = field?.closest('form');
      state.voiceAwaitingResponse = true;
      form?.requestSubmit();
    } else scheduleVoiceListening(300);
  };
  try { recognition.start(); state.voiceStartFailures = 0; }
  catch (error) {
    state.voiceRecognition = null;
    state.voiceStartFailures += 1;
    if (state.voiceStartFailures < 3 && state.voiceHandsFree) scheduleVoiceListening(400 * state.voiceStartFailures);
    else { stopVoiceSession(); toast(error?.name === 'NotAllowedError'
      ? t('Autorisez le micro dans votre navigateur pour utiliser le chat vocal.')
      : t('Le navigateur n’a pas pu démarrer l’écoute. Vérifiez les réglages du microphone, puis réessayez.')); }
  }
}
function toggleVoiceSession(target) {
  if (state.voiceHandsFree) { stopVoiceSession(); return; }
  if (!window.isSecureContext) { toast(t('Le chat vocal nécessite une connexion sécurisée.')); return; }
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Recognition) { toast(t('Le chat vocal n’est pas disponible dans ce navigateur.')); return; }
  state.voiceHandsFree = true; state.voiceTarget = target; state.voiceAwaitingResponse = false; state.voiceStartFailures = 0;
  updateVoiceButtons(); startVoiceListening();
}
function speakVoiceReply(text) {
  if (!state.voiceHandsFree) return;
  state.voiceAwaitingResponse = false;
  const cleanText = String(text || '').replace(/```[\s\S]*?```/g, ' ').replace(/[`*_#>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 1800);
  if (!cleanText || !('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) { scheduleVoiceListening(300); return; }
  speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(cleanText);
  utterance.lang = ({ fr: 'fr-FR', en: 'en-US', ar: 'ar-SA' })[getLanguage()] || 'fr-FR';
  utterance.onend = () => { if (state.voiceHandsFree) scheduleVoiceListening(250); };
  utterance.onerror = () => { if (state.voiceHandsFree) scheduleVoiceListening(300); };
  try { speechSynthesis.speak(utterance); }
  catch { scheduleVoiceListening(300); }
}
function takeAttachmentPayload(attachments) {
  return (attachments || []).map(({ name, type, size, dataUrl }) => ({
    name, type, size, data: String(dataUrl || '').split(',').at(-1),
  }));
}
function timeAgo(ts) {
  const s = Math.floor((Date.now() - ts) / 1000);
  const formatter = new Intl.RelativeTimeFormat(getLanguage(), { numeric: 'auto' });
  if (s < 60) return formatter.format(0, 'second');
  const m = Math.floor(s / 60); if (m < 60) return formatter.format(-m, 'minute');
  const h = Math.floor(m / 60); if (h < 24) return formatter.format(-h, 'hour');
  const d = Math.floor(h / 24); return formatter.format(-d, 'day');
}
function md(text) {
  let h = esc(text.trim());
  h = h.replace(/`([^`]+)`/g, '<code class="font-mono text-[12px] bg-zinc-100 rounded px-1 py-0.5">$1</code>');
  h = h.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  return h.split(/\n{2,}/).map((p) => `<p>${p.replace(/\n/g, '<br>')}</p>`).join('');
}
function parseResponse(full) {
  const matches = [...full.matchAll(/```file:\s*([^\r\n]+)\r?\n([\s\S]*?)(```|$)/g)];
  if (matches.length) {
    const files = {};
    let closed = true;
    for (const match of matches) {
      const path = safeFilePath(match[1]);
      if (!path || Object.keys(files).length >= 40) continue;
      files[path] = match[2].replace(/\s+$/, '');
      if (match[3] !== '```') closed = false;
    }
    const last = matches[matches.length - 1];
    const after = last[3] === '```' ? full.slice(last.index + last[0].length) : '';
    const code = files['index.html'] || '';
    return { text: `${full.slice(0, matches[0].index)}\n\n${after}`.trim(), files, code, done: closed && /<\/html\s*>/i.test(code) };
  }
  const start = full.search(/```html/i);
  if (start === -1) {
    // Some models skip the fence
    const docIdx = full.search(/<!DOCTYPE html|<html/i);
    if (docIdx !== -1) { const code = full.slice(docIdx); return { text: full.slice(0, docIdx), code, files: { 'index.html': code }, done: /<\/html>/i.test(full) }; }
    return { text: full, code: '', files: {}, done: false };
  }
  const text = full.slice(0, start);
  const rest = full.slice(start).replace(/^```html[^\n]*\n?/i, '');
  const end = rest.indexOf('```');
  const after = end === -1 ? '' : rest.slice(end + 3);
  const code = end === -1 ? rest : rest.slice(0, end);
  return { text: (text + '\n\n' + after).trim(), code, files: { 'index.html': code }, done: end !== -1 };
}

function safeFilePath(raw) {
  const path = String(raw || '').trim().replace(/\\/g, '/').replace(/^(\.\/)+/, '');
  if (!path || path.startsWith('/') || path.length > 160 || !/^[\w./-]+$/.test(path)) return null;
  const parts = path.split('/');
  return parts.some((part) => !part || part === '.' || part === '..') ? null : path;
}

/* ---------- Auth ---------- */
async function refreshUser() {
  if (!api.token) { state.user = null; renderAuth(); return; }
  try { state.user = (await api.me()).user; }
  catch { api.setToken(null); state.user = null; }
  renderAuth();
}
function renderAuth() {
  $$('.auth-area').forEach((el) => {
    if (state.user) {
      el.innerHTML = `
        <div class="flex items-center gap-2 text-sm">
          <button class="account-open w-7 h-7 rounded-full bg-zinc-200 text-zinc-800 flex items-center justify-center text-xs font-semibold" title="Mon compte">${esc((state.user.name || state.user.email || '?')[0].toUpperCase())}</button>
          <button class="account-open hidden sm:inline text-zinc-700 font-medium hover:text-zinc-900">${esc(state.user.name || state.user.email)}</button>
          <button class="signout p-1.5 rounded-md text-zinc-500 hover:bg-zinc-100" title="Se déconnecter"><i data-lucide="log-out" class="w-4 h-4"></i></button>
        </div>`;
    } else {
      el.innerHTML = `<button class="signin inline-flex items-center gap-1.5 text-sm font-medium bg-zinc-900 hover:bg-zinc-700 text-white rounded-lg px-3 py-1.5"><i data-lucide="log-in" class="w-4 h-4"></i>Se connecter</button>`;
    }
  });
  $$('.signin').forEach((b) => b.onclick = signIn);
  $$('.account-open').forEach((b) => b.onclick = () => {
    $('#accountEmail').textContent = state.user.email;
    $('#profileForm [name="name"]').value = state.user.name || '';
    $('#accountModal').classList.add('open');
  });
  $$('.signout').forEach((b) => b.onclick = async () => {
    await api.logout(); api.setToken(null); state.user = null; state.index = []; renderAuth(); renderProjects(); location.hash = '#/'; route();
  });
  icon();
}

$('#profileForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const { user } = await api.updateMe({ name: new FormData(e.currentTarget).get('name') });
    state.user = user; renderAuth(); $('#accountModal').classList.remove('open'); toast('Profil mis à jour');
  } catch (err) { toast(err.message || 'Mise à jour impossible'); }
});
$('#passwordForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const data = new FormData(e.currentTarget);
  try {
    await api.updateMe({ currentPassword: data.get('currentPassword'), newPassword: data.get('newPassword') });
    e.currentTarget.reset(); toast('Mot de passe mis à jour');
  } catch (err) { toast(err.message || 'Mise à jour impossible'); }
});
$('#deleteForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!confirm('Supprimer votre compte et tous vos projets ? Cette action est définitive.')) return;
  try {
    await api.deleteMe(new FormData(e.currentTarget).get('password'));
    api.setToken(null); state.user = null; state.index = []; state.project = null;
    $('#accountModal').classList.remove('open'); renderAuth(); renderProjects(); location.hash = '#/'; toast('Compte supprimé');
  } catch (err) { toast(err.message || 'Suppression impossible'); }
});
async function signIn() {
  openAuth('login'); return false;
}
async function ensureSignedIn() {
  if (state.user) return true;
  return signIn();
}

/* ---------- Storage ---------- */
async function loadIndex() {
  if (!state.user || !api.base) { state.index = []; return; }
  try { state.index = (await api.listProjects()).projects || []; } catch { state.index = []; }
}
async function saveProject(p) {
  const result = await api.updateProject(p.id, { name: p.name });
  Object.assign(p, result.project);
  await loadIndex(); renderProjects();
}
async function deleteProject(id) {
  await api.deleteProject(id);
  state.index = state.index.filter((x) => x.id !== id);
}

function openAuth(mode = 'login') {
  if (!api.base) { $('#serverModal').classList.add('open'); return; }
  state.authMode = mode;
  const signup = mode === 'signup';
  $('#authTitle').textContent = signup ? 'Créer un compte' : 'Connexion';
  $('#authSub').textContent = signup ? 'Créez un compte pour conserver vos projets.' : 'Retrouvez vos projets.';
  $('#nameField').classList.toggle('hidden', !signup);
  $('#authSubmit').textContent = signup ? 'Créer mon compte' : 'Se connecter';
  $('#authSwitchText').textContent = signup ? 'Déjà un compte ?' : 'Pas encore de compte ?';
  $('#authSwitch').textContent = signup ? 'Se connecter' : 'Créer un compte';
  $('#authSwitchRow').classList.toggle('hidden', state.config?.allowSignup === false && !signup);
  $('#authError').classList.add('hidden');
  $('#authForm').classList.remove('hidden'); $('#authPending').classList.add('hidden');
  $('#authModal').classList.add('open');
}

function showAuthPending(email, developmentUrl = null) {
  state.pendingEmail = email;
  $('#authTitle').textContent = 'Vérifiez votre adresse e-mail';
  $('#authSub').textContent = 'Un lien de confirmation est nécessaire pour activer votre compte.';
  $('#authPendingText').textContent = developmentUrl
    ? `Mode développement : utilisez le lien local pour confirmer ${email}.`
    : `Nous avons envoyé un lien à ${email}. Ouvrez-le pour confirmer votre adresse.`;
  const link = $('#devVerificationLink');
  if (developmentUrl) { link.href = developmentUrl; link.classList.remove('hidden'); }
  else link.classList.add('hidden');
  $('#authForm').classList.add('hidden'); $('#authPending').classList.remove('hidden'); $('#authSwitchRow').classList.add('hidden');
  $('#authModal').classList.add('open');
}

$('#authSwitch').onclick = () => openAuth(state.authMode === 'login' ? 'signup' : 'login');
$('#pendingBackToLogin').onclick = () => {
  openAuth('login'); $('#authForm [name="email"]').value = state.pendingEmail;
};
$('#resendVerification').onclick = async () => {
  const button = $('#resendVerification'); button.disabled = true;
  try {
    const result = await api.resendVerification(state.pendingEmail);
    $('#authPendingText').textContent = result.developmentUrl
      ? `Mode développement : voici un nouveau lien local pour ${state.pendingEmail}.`
      : `Si un compte non confirmé existe pour ${state.pendingEmail}, un nouveau lien a été envoyé.`;
    const link = $('#devVerificationLink');
    if (result.developmentUrl) { link.href = result.developmentUrl; link.classList.remove('hidden'); }
    else link.classList.add('hidden');
  } catch (err) { $('#authPendingText').textContent = err.message || 'Impossible de renvoyer le lien.'; }
  finally { button.disabled = false; }
};
$('#authForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = new FormData(e.currentTarget);
  const button = $('#authSubmit'); button.disabled = true;
  try {
    if (state.authMode === 'signup') {
      const result = await api.signup(form.get('name'), form.get('email'), form.get('password'));
      showAuthPending(result.email, result.developmentUrl);
      return;
    }
    const result = await api.login(form.get('email'), form.get('password'));
    api.setToken(result.token); state.user = result.user;
    $('#authModal').classList.remove('open'); e.currentTarget.reset();
    renderAuth(); await loadIndex(); renderProjects();
    if (state.pendingChatPrompt) {
      const prompt = state.pendingChatPrompt, home = state.pendingChatHome, userAlreadyAdded = state.pendingChatUserAdded;
      const attachments = state.pendingChatAttachments;
      state.pendingChatPrompt = ''; state.pendingChatHome = true; state.pendingChatUserAdded = false;
      state.pendingChatAttachments = [];
      await sendConversation(prompt, { home, userAlreadyAdded, attachments });
    }
    else if (state.pendingPrompt && !state.project) await startNewProject(state.pendingPrompt);
    else if (state.project && state.pendingPrompt) { const prompt = state.pendingPrompt; state.pendingPrompt = null; const attachments = state.pendingProjectAttachments; state.pendingProjectAttachments = []; generate(prompt, attachments); }
    else route();
  } catch (err) {
    if (err.code === 'EMAIL_NOT_VERIFIED') { showAuthPending(form.get('email')); return; }
    $('#authError').textContent = err.message || 'Connexion impossible.';
    $('#authError').classList.remove('hidden');
  } finally { button.disabled = false; }
});

$('#verifySubmit').onclick = async () => {
  const token = new URLSearchParams(location.search).get('verify');
  if (!token) return;
  const button = $('#verifySubmit'), status = $('#verifyStatus');
  button.disabled = true; status.textContent = 'Vérification en cours…';
  try {
    const result = await api.verifyEmail(token);
    history.replaceState(null, '', `${location.pathname}${location.hash}`);
    $('#verifyModal').classList.remove('open'); openAuth('login');
    $('#authForm [name="email"]').value = result.email;
    toast('Adresse e-mail confirmée. Vous pouvez vous connecter.');
  } catch (err) { status.textContent = err.message || 'Lien invalide ou expiré.'; }
  finally { button.disabled = false; }
};

$('#serverForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const button = $('#serverSubmit'), status = $('#serverStatus');
  button.disabled = true; status.className = 'text-xs rounded-lg px-3 py-2 bg-zinc-100 text-zinc-600';
  status.textContent = 'Vérification du serveur…'; status.classList.remove('hidden');
  try {
    const cfg = await api.probe($('#serverUrl').value);
    api.setBase($('#serverUrl').value); state.config = cfg;
    status.className = 'text-xs rounded-lg px-3 py-2 bg-emerald-50 text-emerald-700';
    status.textContent = cfg.aiConfigured ? 'Serveur connecté et prêt.' : 'Serveur connecté, mais la génération IA n’est pas configurée.';
    $('#serverModal').classList.remove('open'); await refreshUser(); await loadIndex(); renderProjects(); renderModels();
    if (state.pendingPrompt && !state.user) openAuth('login');
  } catch (err) {
    status.className = 'text-xs rounded-lg px-3 py-2 bg-red-50 text-red-700'; status.textContent = err.message;
  } finally { button.disabled = false; }
});
$$('[data-close]').forEach((b) => b.onclick = () => b.closest('.modal').classList.remove('open'));
$$('.modal').forEach((m) => m.addEventListener('click', (e) => { if (e.target === m) m.classList.remove('open'); }));

$('#duplicateBtn').onclick = async () => {
  if (!state.project) return;
  try { const { project } = await api.duplicateProject(state.project.id); state.project = project; await loadIndex(); renderProjects(); location.hash = `#/p/${project.id}`; }
  catch (err) { toast(err.message || 'Duplication impossible'); }
};
const openShare = () => {
  if (!state.project) return;
  if (!state.project.html) return toast('Générez votre app avant de la partager.');
  $('#shareToggle').checked = Boolean(state.project.shared);
  $('#shareLinkBox').classList.toggle('hidden', !state.project.shared);
  $('#shareLink').value = api.shareUrl(state.project.id);
  $('#shareModal').classList.add('open');
};
$('#shareBtn').onclick = openShare; $('#shareBtnMobile').onclick = openShare;
$('#shareToggle').addEventListener('change', async () => {
  try {
    const { project } = await api.updateProject(state.project.id, { shared: $('#shareToggle').checked });
    state.project = project;
    $('#shareLinkBox').classList.toggle('hidden', !project.shared);
    $('#shareLink').value = api.shareUrl(project.id);
    await loadIndex(); renderProjects();
  } catch (err) { $('#shareToggle').checked = !$('#shareToggle').checked; toast(err.message || 'Partage impossible'); }
});
$('#shareCopy').onclick = async () => {
  try { await navigator.clipboard.writeText($('#shareLink').value); toast('Lien copié'); }
  catch { toast('Copie impossible'); }
};

function renderHistory() {
  const versions = state.project?.versions || [];
  $('#historyList').innerHTML = versions.length ? [...versions].reverse().map((v) => `
    <div class="flex items-center gap-3 bg-white border border-zinc-200 rounded-xl p-3">
      <div class="min-w-0 flex-1"><div data-no-translate class="text-sm font-medium truncate">${esc(v.prompt || 'Version enregistrée')}</div><div class="text-xs text-zinc-400 mt-1">${timeAgo(v.createdAt)}</div></div>
      <button data-restore="${esc(v.id)}" class="text-xs font-medium border border-zinc-200 hover:bg-zinc-50 rounded-lg px-3 py-2">Restaurer</button>
    </div>`).join('') : '<p class="text-sm text-zinc-500 text-center py-10">Les versions apparaîtront ici après votre première génération.</p>';
  $$('[data-restore]').forEach((b) => b.onclick = async () => {
    try { state.project = (await api.restoreVersion(state.project.id, b.dataset.restore)).project; renderMessages(); renderPreview(); renderHistory(); toast('Version restaurée'); }
    catch (err) { toast(err.message || 'Restauration impossible'); }
  });
}

/* ---------- Home ---------- */
function renderSuggestions() {
  $('#suggestions').innerHTML = SUGGESTIONS.map((s, i) => `
    <button data-i="${i}" class="sugg inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 bg-white border border-zinc-200 hover:border-zinc-300 hover:text-zinc-900 rounded-full px-3 py-1.5 transition-colors">
      <i data-lucide="${s.icon}" class="w-3.5 h-3.5"></i>${s.text}
    </button>`).join('');
  $$('.sugg').forEach((b) => b.onclick = () => {
    const p = $('#homePrompt'); p.value = t(SUGGESTIONS[b.dataset.i].prompt); resizeHomePrompt(); p.focus();
  });
}
function resizeHomePrompt() {
  const field = $('#homePrompt');
  if (!field) return;
  field.style.height = 'auto';
  const max = 260;
  const height = Math.max(64, Math.min(field.scrollHeight, max));
  field.style.height = `${height}px`;
  field.style.overflowY = field.scrollHeight > max ? 'auto' : 'hidden';
  updateHomeSubmitLabel();
}
function updateHomeSubmitLabel() {
  const input = $('#homePrompt');
  const label = $('#homeSubmitLabel');
  if (!input || !label) return;
  const project = isProjectPrompt(input.value) || (!input.value.trim() && !$('#home').classList.contains('chat-mode'));
  label.textContent = project ? 'Créer' : 'Envoyer';
  $('#homeSubmit').setAttribute('aria-label', project ? 'Créer le projet' : 'Envoyer le message');
}
function renderHomeConversation(streaming) {
  const box = $('#homeConversation');
  if (!state.homeMessages.length && !streaming) {
    box.classList.add('hidden'); $('#home').classList.remove('chat-mode');
    $('#homeTitle').textContent = 'Que voulez-vous créer ?';
    return;
  }
  box.classList.remove('hidden'); $('#home').classList.add('chat-mode');
  $('#homeTitle').textContent = 'Shark vous répond';
  const messageHTML = (m) => m.role === 'user'
    ? `<div class="home-user"><div data-no-translate>${esc(m.content)}${m.attachments?.length ? `<div class="mt-2 space-y-1 text-[11px] text-zinc-500">${m.attachments.map((name) => `<div class="flex items-center gap-1.5"><i data-lucide="paperclip" class="w-3 h-3"></i><span>${esc(name)}</span></div>`).join('')}</div>` : ''}</div></div>`
    : `<div class="home-assistant"><img src="shark-logo.png" alt=""><div class="home-answer" data-no-translate>${m.content ? md(m.content) : ''}${m.error ? `<p class="text-sm text-red-600">${esc(t(m.error))}</p>` : ''}</div></div>`;
  const typing = streaming && !streaming.text
    ? `<div class="home-assistant"><img src="shark-logo.png" alt=""><div class="home-answer flex gap-1 py-2"><span class="dot w-1.5 h-1.5 bg-zinc-400 rounded-full"></span><span class="dot w-1.5 h-1.5 bg-zinc-400 rounded-full"></span><span class="dot w-1.5 h-1.5 bg-zinc-400 rounded-full"></span></div></div>`
    : '';
  box.innerHTML = state.homeMessages.map(messageHTML).join('') + (streaming?.text ? `<div class="home-assistant"><img src="shark-logo.png" alt=""><div class="home-answer" data-no-translate>${md(streaming.text)}</div></div>` : typing);
  updateHomeSubmitLabel();
  icon(); box.scrollTop = box.scrollHeight;
}
$('#homePrompt').addEventListener('input', resizeHomePrompt);
function renderProjects() {
  const sec = $('#projectsSection');
  if (!state.user || !state.index.length) { sec.classList.add('hidden'); return; }
  sec.classList.remove('hidden');
  const query = ($('#projectSearch')?.value || '').trim().toLocaleLowerCase('fr');
  const projects = state.index.filter((p) => `${p.name} ${p.summary || ''}`.toLocaleLowerCase('fr').includes(query));
  $('#projectsCount').textContent = `${projects.length} / ${state.index.length}`;
  $('#projectsGrid').innerHTML = projects.length ? projects.map((p) => `
      <div class="group relative bg-white border border-zinc-200 hover:border-zinc-300 rounded-xl p-4 transition-colors">
      <a href="#/p/${p.id}" class="absolute inset-0 rounded-xl" aria-label="${esc(t('Ouvrir'))} ${esc(p.name)}"></a>
      <div class="flex items-start gap-3">
        <div class="w-9 h-9 shrink-0 rounded-lg bg-zinc-100 text-zinc-800 flex items-center justify-center"><i data-lucide="app-window" class="w-4 h-4"></i></div>
        <div class="min-w-0 flex-1">
          <div data-no-translate class="text-sm font-medium truncate">${esc(p.name)}</div>
          <div class="text-xs text-zinc-400 mt-0.5">${timeAgo(p.updatedAt || p.updated)}</div>
        </div>
        <button data-del="${p.id}" class="relative z-10 p-1.5 rounded-md text-zinc-400 hover:text-red-600 hover:bg-red-50 opacity-0 group-hover:opacity-100 focus:opacity-100 transition" title="Supprimer"><i data-lucide="trash-2" class="w-4 h-4"></i></button>
      </div>
      <p data-no-translate class="mt-3 text-xs text-zinc-500 line-clamp-2">${esc(p.summary)}</p>
    </div>`).join('') : '<p class="col-span-full text-sm text-zinc-500 py-8 text-center">Aucun projet ne correspond à cette recherche.</p>';
  $$('[data-del]').forEach((b) => b.onclick = async (e) => {
    e.preventDefault();
    if (!confirm('Supprimer ce projet ?')) return;
    await deleteProject(b.dataset.del); renderProjects(); toast('Projet supprimé');
  });
  icon();
}
$('#projectSearch').addEventListener('input', renderProjects);
window.addEventListener('shark:language-change', () => {
  renderProjects();
  renderHistory();
});

$('#homeForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const attachments = state.attachments.slice();
  const prompt = $('#homePrompt').value.trim() || (attachments.length ? t('Analyse les fichiers joints et indique ce qu’ils contiennent.') : '');
  if (!prompt) { $('#homePrompt').focus(); return; }
  if (!isProjectPrompt(prompt)) { await handleHomeConversation(prompt, attachments); return; }
  state.pendingPrompt = prompt;
  state.pendingProjectAttachments = attachments;
  state.attachments = []; renderAttachmentTrays();
  if (!(await ensureSignedIn())) return;
  await startNewProject(prompt, attachments);
});
async function handleHomeConversation(prompt, attachments = []) {
  const localReply = !state.user && !attachments.length ? localConversationReply(prompt) : '';
  state.homeMessages.push({ role: 'user', content: prompt, attachments: attachments.map((file) => file.name), conversation: true, createdAt: Date.now() });
  $('#homePrompt').value = ''; resizeHomePrompt(); renderHomeConversation();
  state.attachments = []; renderAttachmentTrays();
  if (localReply) {
    state.homeMessages.push({ role: 'assistant', content: localReply, conversation: true, createdAt: Date.now() });
    renderHomeConversation(); speakVoiceReply(localReply); return;
  }
  state.pendingChatPrompt = prompt;
  state.pendingChatHome = true; state.pendingChatUserAdded = true;
  state.pendingChatAttachments = attachments;
  if (!(await ensureSignedIn())) return;
  state.pendingChatPrompt = ''; state.pendingChatHome = true; state.pendingChatUserAdded = false;
  state.pendingChatAttachments = [];
  await sendConversation(prompt, { home: true, userAlreadyAdded: true, attachments });
}
async function startNewProject(prompt, attachments = state.pendingProjectAttachments) {
  try {
    const { project } = await api.createProject(guessName(prompt));
    state.project = project; state.pendingPrompt = prompt; state.pendingProjectAttachments = attachments; $('#homePrompt').value = ''; resizeHomePrompt();
    location.hash = `#/p/${project.id}`;
  } catch (err) { toast(err.message || 'Impossible de créer le projet'); if (state.voiceHandsFree) speakVoiceReply(err.message || 'Impossible de créer le projet'); }
}
$('#homePrompt').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('#homeForm').requestSubmit(); }
});
$$('[data-attach-toggle]').forEach((button) => button.addEventListener('click', (event) => {
  event.stopPropagation();
  const menu = button.parentElement.querySelector('[data-attach-menu]');
  const open = menu.hidden;
  $$('[data-attach-menu]').forEach((item) => { item.hidden = true; item.parentElement.querySelector('[data-attach-toggle]').setAttribute('aria-expanded', 'false'); });
  menu.hidden = !open; button.setAttribute('aria-expanded', String(open));
}));
$$('[data-pick-file]').forEach((button) => button.addEventListener('click', () => { $('[data-attach-menu]', button.parentElement).hidden = true; button.closest('.attach-menu').querySelector('[data-attach-toggle]').setAttribute('aria-expanded', 'false'); $('#anyFileInput').click(); }));
$$('[data-pick-photo]').forEach((button) => button.addEventListener('click', () => { $('[data-attach-menu]', button.parentElement).hidden = true; button.closest('.attach-menu').querySelector('[data-attach-toggle]').setAttribute('aria-expanded', 'false'); $('#photoFileInput').click(); }));
$('#anyFileInput').addEventListener('change', async (event) => { await addAttachments(event.target.files); event.target.value = ''; });
$('#photoFileInput').addEventListener('change', async (event) => { await addAttachments(event.target.files); event.target.value = ''; });
document.addEventListener('click', (event) => {
  if (event.target.closest('[data-attach-menu]')) return;
  $$('[data-attach-menu]').forEach((menu) => { menu.hidden = true; menu.parentElement.querySelector('[data-attach-toggle]').setAttribute('aria-expanded', 'false'); });
  const remove = event.target.closest('[data-attachment-remove]');
  if (remove) { state.attachments.splice(Number(remove.dataset.attachmentRemove), 1); renderAttachmentTrays(); }
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') $$('[data-attach-menu]').forEach((menu) => { menu.hidden = true; menu.parentElement.querySelector('[data-attach-toggle]').setAttribute('aria-expanded', 'false'); });
});
renderAttachmentTrays();
$$('[data-voice-button]').forEach((button) => button.addEventListener('click', () => toggleVoiceSession(button.dataset.voiceTarget)));
window.addEventListener('shark:language-change', updateVoiceButtons);
function guessName(prompt) {
  const w = prompt.replace(/[^\p{L}\p{N}\s'-]/gu, ' ').split(/\s+/).filter(Boolean).slice(0, 5).join(' ');
  return w ? w[0].toUpperCase() + w.slice(1) : 'Sans titre';
}

/* ---------- Workspace ---------- */
function renderMessages(streaming) {
  updateZipAction();
  const box = $('#messages');
  const msgs = state.project?.messages || [];
  if (!msgs.length && !streaming) {
    box.innerHTML = `
      <div class="h-full flex flex-col items-center justify-center text-center px-6">
        <div class="w-11 h-11 rounded-xl bg-zinc-100 text-zinc-800 flex items-center justify-center"><i data-lucide="message-square-text" class="w-5 h-5"></i></div>
        <p class="mt-3 text-sm font-medium">Que voulez-vous construire ?</p>
        <p class="mt-1 text-xs text-zinc-400">Décrivez votre app ou votre site, puis demandez des modifications.</p>
      </div>`;
    icon(); return;
  }
  box.innerHTML = msgs.map(msgHTML).join('') + (streaming ? `<div id="streamMsg">${assistantHTML(streaming)}</div>` : '');
  icon();
  box.scrollTop = box.scrollHeight;
}
function msgHTML(m) {
  if (m.role === 'user') return `
    <div class="flex justify-end"><div class="max-w-[85%] bg-zinc-100 rounded-2xl rounded-br-md px-3.5 py-2.5 text-sm whitespace-pre-wrap">${esc(m.content)}${m.attachments?.length ? `<div class="mt-2 space-y-1 text-[11px] text-zinc-500">${m.attachments.map((name) => `<div class="flex items-center gap-1.5"><i data-lucide="paperclip" class="w-3 h-3"></i><span class="truncate">${esc(name)}</span></div>`).join('')}</div>` : ''}</div></div>`;
  return assistantHTML({ text: m.content, codeLen: m.codeLen, done: true, error: m.error });
}
function assistantHTML({ text, codeLen, done, error }) {
  const lines = codeLen || 0;
  const status = error
    ? `<div class="flex items-center gap-2 text-xs text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2"><i data-lucide="circle-alert" class="w-3.5 h-3.5"></i>${esc(error)}</div>`
    : lines
      ? `<div class="flex items-center gap-2 text-xs text-zinc-600 border border-zinc-200 rounded-lg px-3 py-2">
           ${done ? '<i data-lucide="file-code-2" class="w-3.5 h-3.5 text-zinc-600"></i>' : '<i data-lucide="loader-circle" class="w-3.5 h-3.5 spin text-zinc-600"></i>'}
           <span class="font-medium">index.html</span><span class="text-zinc-400 ml-auto">${lines} lignes</span>
         </div>`
      : '';
  const body = text ? `<div class="text-sm text-zinc-700 leading-relaxed space-y-2">${md(text)}</div>` : '';
  const typing = !done && !text && !lines ? `<div class="flex gap-1 py-1"><span class="dot w-1.5 h-1.5 bg-zinc-400 rounded-full"></span><span class="dot w-1.5 h-1.5 bg-zinc-400 rounded-full"></span><span class="dot w-1.5 h-1.5 bg-zinc-400 rounded-full"></span></div>` : '';
  return `
    <div class="flex gap-2.5">
      <img src="shark-logo.png" alt="" class="w-8 h-auto object-contain shrink-0 mt-0.5">
      <div class="min-w-0 flex-1 space-y-2.5">${typing}${body}${status}</div>
    </div>`;
}
function updateStream(s) {
  const el = $('#streamMsg');
  if (!el) return renderMessages(s);
  el.innerHTML = assistantHTML(s); icon();
  const box = $('#messages'); box.scrollTop = box.scrollHeight;
}

function renderPreview() {
  const html = state.project?.html || '';
  $('#emptyPreview').classList.toggle('hidden', !!html);
  $('#frame').srcdoc = html;
  $('#codeView').textContent = html || '// Aucun code pour le moment';
}
function projectFiles() {
  if (state.previewFiles && Object.keys(state.previewFiles).length) return state.previewFiles;
  if (state.project?.files && Object.keys(state.project.files).length) return state.project.files;
  return state.project?.html ? { 'index.html': state.project.html } : {};
}
function updateZipAction() {
  const button = $('#downloadZipBtn');
  if (!button) return;
  const finalized = Boolean(state.project?.id && state.project?.html && !state.busy);
  const platforms = Array.isArray(state.config?.mobileBuildPlatforms)
    ? state.config.mobileBuildPlatforms
    : (state.config?.androidBuildAvailable ? ['android'] : []);
  button.classList.toggle('hidden', !finalized);
  button.classList.toggle('inline-flex', finalized);
  const label = $('#downloadZipLabel');
  if (label) label.textContent = t('ZIP Web');
  button.title = t('Télécharger le projet web en ZIP');
  const mobileZipButton = $('#downloadMobileZipBtn');
  if (mobileZipButton) {
    const show = finalized;
    mobileZipButton.classList.toggle('hidden', !show);
    mobileZipButton.classList.toggle('inline-flex', show);
    mobileZipButton.title = t('Télécharger le projet mobile');
    $('#downloadMobileZipLabel').textContent = t('ZIP mobile');
  }
  const apkButton = $('#downloadApkBtn');
  if (apkButton) {
    const available = finalized && platforms.includes('android');
    apkButton.classList.toggle('hidden', !available);
    apkButton.classList.toggle('inline-flex', available);
    apkButton.disabled = Boolean(state.mobileBuildPlatform);
    apkButton.title = t('Compiler un APK Android non signé');
    const apkLabel = $('#downloadApkLabel');
    if (apkLabel) apkLabel.textContent = state.mobileBuildPlatform === 'android' ? t('Compilation…') : 'APK';
  }
  const ipaButton = $('#downloadIpaBtn');
  if (ipaButton) {
    const available = finalized;
    ipaButton.classList.toggle('hidden', !available);
    ipaButton.classList.toggle('inline-flex', available);
    ipaButton.disabled = true;
    ipaButton.setAttribute('aria-disabled', 'true');
    ipaButton.title = t('IPA — bientôt disponible');
    ipaButton.setAttribute('aria-label', t('IPA — bientôt disponible'));
    const ipaLabel = $('#downloadIpaLabel');
    if (ipaLabel) ipaLabel.textContent = t('IPA — bientôt disponible');
  }
}
function renderFileTree() {
  const files = projectFiles();
  const paths = Object.keys(files).sort((a, b) => a.localeCompare(b));
  if (!paths.includes(state.selectedFile)) state.selectedFile = paths.includes('index.html') ? 'index.html' : (paths[0] || 'index.html');
  $('#fileList').innerHTML = paths.length ? paths.map((path) => `
    <button data-file="${esc(path)}" class="w-full flex items-center gap-2 text-left rounded-md px-2 py-1.5 text-xs font-mono truncate ${path === state.selectedFile ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900'}"><i data-lucide="file-code-2" class="w-3.5 h-3.5 shrink-0"></i><span class="truncate">${esc(path)}</span></button>`).join('')
    : '<p class="px-2 py-2 text-xs text-zinc-500">Aucun fichier pour le moment.</p>';
  $$('[data-file]').forEach((b) => b.onclick = () => { state.selectedFile = b.dataset.file; renderFileTree(); });
  $('#selectedFileName').textContent = state.selectedFile;
  $('#codeView').textContent = files[state.selectedFile] || '// Fichier indisponible';
  icon();
}
function setView(v) {
  state.view = v;
  $$('.view-btn').forEach((b) => {
    const on = b.dataset.view === v;
    b.classList.toggle('bg-white', on); b.classList.toggle('text-zinc-900', on); b.classList.toggle('text-zinc-500', !on);
  });
  $('#previewWrap').classList.toggle('hidden', v !== 'preview');
  $('#codeWrap').classList.toggle('hidden', v !== 'code');
  $('#historyWrap').classList.toggle('hidden', v !== 'history');
  $('#deviceBtns').classList.toggle('sm:flex', v === 'preview');
  if (v === 'history') renderHistory();
}
function setDevice(d) {
  state.device = d;
  $$('.device-btn').forEach((b) => {
    const on = b.dataset.device === d;
    b.classList.toggle('bg-zinc-100', on); b.classList.toggle('text-zinc-900', on); b.classList.toggle('text-zinc-400', !on);
  });
  $('#frameBox').style.maxWidth = d === 'mobile' ? '390px' : d === 'tablet' ? '820px' : '100%';
}
function setPane(p) {
  state.pane = p;
  $$('.pane-btn').forEach((b) => {
    const on = b.dataset.pane === p;
    b.classList.toggle('bg-white', on); b.classList.toggle('text-zinc-900', on); b.classList.toggle('text-zinc-500', !on);
  });
  const chat = $('#chatPane'), prev = $('#previewPane');
  chat.classList.toggle('hidden', p !== 'chat'); chat.classList.add('lg:flex');
  prev.classList.toggle('hidden', p !== 'preview'); prev.classList.toggle('flex', p === 'preview');
}
function setBusy(b, mode = 'generate') {
  state.busy = b;
  $('#chatSubmit').classList.toggle('hidden', b);
  $('#stopBtn').classList.toggle('hidden', !b); $('#stopBtn').classList.toggle('inline-flex', b);
  const building = b && mode === 'generate';
  $('#buildingBadge').classList.toggle('hidden', !building); $('#buildingBadge').classList.toggle('inline-flex', building);
  $('#chatPrompt').disabled = b;
  $('#homePrompt').disabled = b;
  $('#homeSubmit').disabled = b;
  updateZipAction();
}

async function generate(prompt, attachments = []) {
  if (state.busy || !prompt) return;
  if (!isProjectPrompt(prompt, { existingProject: Boolean(state.project) })) return sendConversation(prompt, { home: false, attachments });
  if (!state.user) { state.pendingPrompt = prompt; state.pendingProjectAttachments = attachments; }
  if (!(await ensureSignedIn())) return;
  if (state.pendingPrompt === prompt) state.pendingPrompt = null;
  const p = state.project;
  p.messages.push({ role: 'user', content: prompt, attachments: attachments.map((file) => file.name) });
  if (p.messages.filter((m) => m.role === 'user').length === 1 && (!p.name || p.name === 'Sans titre')) {
    p.name = guessName(prompt); $('#projectName').value = p.name;
  }
  setBusy(true, 'generate'); state.abort = false;
  const s = { text: '', codeLen: 0, done: false };
  renderMessages(s);
  if (window.innerWidth < 1024) setPane('chat');

  let full = '';
  let lastRender = 0;
  const controller = new AbortController(); state.abortController = controller;
  try {
    await api.generate(p.id, prompt, state.model, { attachments: takeAttachmentPayload(attachments),
      signal: controller.signal,
      onEvent: (event) => {
      if (event.type === 'model') { state.model = event.model; renderModels(); toast(t('Modèle ajusté pour analyser les images.')); }
      if (event.type === 'reset') { full = ''; state.previewFiles = null; s.text = t(event.message || 'Vérification et correction automatique…'); s.codeLen = 0; s.error = ''; updateStream(s); return; }
      if (event.type === 'delta') full += event.text || '';
      if (event.type === 'error') s.error = event.error;
      if (event.type === 'done' && event.project) state.project = event.project;
      const r = parseResponse(full);
      s.text = r.text; s.codeLen = Object.values(r.files || {}).join('\n').split('\n').length; s.error = s.error || event.error;
      state.previewFiles = r.files;
      const now = Date.now();
      if (now - lastRender > 120) { updateStream(s); lastRender = now; }
      if (r.code && state.view === 'code') renderFileTree();
      },
    });
    if (!state.project?.messages?.some((m) => m.role === 'user' && m.content === prompt)) {
      state.project = (await api.getProject(p.id)).project;
    }
  } catch (err) {
    console.warn(err);
    const msg = err?.message || 'Une erreur est survenue.';
    try { state.project = (await api.getProject(p.id)).project; } catch {}
    if (!state.project.messages?.some((m) => m.role === 'user' && m.content === prompt)) {
      state.project.messages.push({ role: 'user', content: prompt }, { role: 'assistant', content: '', error: msg });
    } else state.project.messages.push({ role: 'assistant', content: '', error: msg });
  }
  state.abortController = null;
  state.previewFiles = null;
  setBusy(false);
  renderMessages();
  renderPreview();
  if (state.project?.html && window.innerWidth < 1024) setPane('preview');
  if (state.voiceHandsFree) { const answer = state.project?.messages?.at(-1); speakVoiceReply(answer?.content || answer?.error || s.text); }
  try { await loadIndex(); renderProjects(); } catch (e) { console.warn(e); }
}

async function sendConversation(prompt, { home = false, userAlreadyAdded = false, attachments = [] } = {}) {
  if (state.busy || !prompt) return;
  if (!state.user) {
    state.pendingChatPrompt = prompt;
    state.pendingChatHome = home; state.pendingChatUserAdded = userAlreadyAdded;
    state.pendingChatAttachments = attachments;
    await ensureSignedIn();
    return;
  }
  if (!home && !state.project) return toast('Ouvre un projet pour continuer cette conversation.');

  const userMessage = { role: 'user', content: prompt, attachments: attachments.map((file) => file.name), conversation: true, createdAt: Date.now() };
  if (home) {
    if (!userAlreadyAdded) state.homeMessages.push(userMessage);
    $('#homePrompt').value = ''; resizeHomePrompt(); renderHomeConversation({ text: '' });
  } else {
    state.project.messages.push(userMessage);
    if (window.innerWidth < 1024) setPane('chat');
  }

  setBusy(true, 'conversation'); state.abort = false;
  const stream = { text: '', codeLen: 0, done: false };
  if (home) renderHomeConversation(stream); else renderMessages(stream);
  const controller = new AbortController(); state.abortController = controller;
  let finalMessage = null;
  try {
    await api.chat(prompt, state.model, { attachments: takeAttachmentPayload(attachments),
      projectId: home ? undefined : state.project.id,
      history: home ? state.homeMessages.slice(0, -1).map(({ role, content }) => ({ role, content })) : undefined,
      signal: controller.signal,
      onEvent: (event) => {
        if (event.type === 'model') { state.model = event.model; renderModels(); toast(t('Modèle ajusté pour analyser les images.')); }
        if (event.type === 'delta') stream.text += event.text || '';
        if (event.type === 'error') stream.error = event.error;
        if (event.type === 'done') {
          finalMessage = event.message || null;
          if (event.project) state.project = event.project;
        }
        if (home) renderHomeConversation(stream); else renderMessages(stream);
      },
    });
  } catch (err) {
    stream.error = err.name === 'AbortError' ? 'Réponse interrompue.' : (err.message || 'Impossible de répondre pour le moment.');
  }

  state.abortController = null;
  setBusy(false);
  const assistantMessage = finalMessage || {
    role: 'assistant', content: stream.text, error: stream.error, conversation: true, createdAt: Date.now(),
  };
  if (home) {
    state.homeMessages.push(assistantMessage);
    renderHomeConversation();
  } else {
    if (!finalMessage) state.project.messages.push(assistantMessage);
    renderMessages();
    try { await loadIndex(); renderProjects(); } catch (e) { console.warn(e); }
  }
  if (state.voiceHandsFree) speakVoiceReply(assistantMessage.content || assistantMessage.error);
}

$('#chatForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const v = $('#chatPrompt').value.trim();
  const attachments = state.attachments.slice();
  const prompt = v || (attachments.length ? t('Analyse les fichiers joints et indique ce qu’ils contiennent.') : '');
  if (!prompt) return;
  $('#chatPrompt').value = '';
  state.attachments = []; renderAttachmentTrays();
  generate(prompt, attachments);
});
$('#chatPrompt').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('#chatForm').requestSubmit(); }
});
$('#stopBtn').onclick = () => { state.abort = true; state.abortController?.abort(); };
$('#projectName').addEventListener('change', async () => {
  const p = state.project; if (!p) return;
  p.name = $('#projectName').value.trim() || 'Sans titre'; $('#projectName').value = p.name;
  if (p.messages.length) try { await saveProject(p); } catch {}
});
$('#projectName').addEventListener('keydown', (e) => { if (e.key === 'Enter') e.target.blur(); });
$$('.view-btn').forEach((b) => b.onclick = () => { setView(b.dataset.view); if (b.dataset.view === 'code') renderFileTree(); });
$$('.device-btn').forEach((b) => b.onclick = () => setDevice(b.dataset.device));
$$('.pane-btn').forEach((b) => b.onclick = () => setPane(b.dataset.pane));
$('#refreshBtn').onclick = renderPreview;
$('#copyBtn').onclick = async () => {
  if (!state.project?.html) return toast('Rien à copier');
  try { await navigator.clipboard.writeText(state.project.html); toast('Code copié'); } catch { toast('Copie impossible'); }
};
$('#downloadBtn').onclick = () => {
  if (!state.project?.html) return toast('Rien à télécharger');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([state.project.html], { type: 'text/html' }));
  a.download = (state.project.name || 'app').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '.html';
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
$('#downloadZipBtn').onclick = async () => {
  const files = projectFiles();
  if (!Object.keys(files).length) return toast('Aucun fichier à télécharger');
  const a = document.createElement('a');
  const zip = createProjectZip(files);
  a.href = URL.createObjectURL(zip);
  const slug = (state.project?.name || 'shark').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'shark';
  a.download = `${slug}.zip`;
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  toast(t('Projet ZIP téléchargé'));
};
$('#downloadMobileZipBtn').onclick = async () => {
  const files = projectFiles();
  if (!Object.keys(files).length) return toast('Aucun fichier à télécharger');
  const a = document.createElement('a');
  let brandIcon;
  try {
    const response = await fetch(new URL('icons/icon-512.png', document.baseURI));
    if (response.ok) brandIcon = new Uint8Array(await response.arrayBuffer());
  } catch { /* l'export fonctionne aussi sans icône */ }
  const projectId = String(state.project?.id || '').replace(/[^a-z0-9]/gi, '').toLowerCase().slice(0, 32);
  const appId = `com.shark.p${projectId || 'app'}`;
  const zip = createMobileProjectZip(files, { appName: state.project?.name || 'Shark app', locale: getLanguage(), brandIcon, appId });
  a.href = URL.createObjectURL(zip);
  const slug = (state.project?.name || 'shark').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'shark';
  a.download = `${slug}-mobile.zip`;
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  toast(t('Projet mobile téléchargé'));
};
async function downloadMobileArtifact(platform) {
  if (!state.project?.id || state.busy) return;
  state.mobileBuildPlatform = platform;
  updateZipAction();
  try {
    const response = await api.buildMobileProject(state.project.id, platform, state.project);
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const slug = (state.project.name || 'shark').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'shark';
    link.href = url;
    link.download = `${slug}-unsigned.${platform === 'android' ? 'apk' : 'ipa'}`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    toast(t(platform === 'android' ? 'APK non signé téléchargé' : 'IPA non signé téléchargé'));
  } catch (err) {
    toast(err.message || t(platform === 'android' ? 'Compilation Android impossible' : 'Compilation iOS impossible'));
  } finally {
    state.mobileBuildPlatform = '';
    updateZipAction();
  }
}
$('#downloadApkBtn').onclick = () => downloadMobileArtifact('android');
$('#downloadIpaBtn').onclick = () => downloadMobileArtifact('ios');
$('#openBtn').onclick = () => {
  if (!state.project?.html) return toast("Rien à ouvrir");
  const url = URL.createObjectURL(new Blob([state.project.html], { type: 'text/html' }));
  window.open(url, '_blank');
};

/* ---------- Models ---------- */
function renderModels() {
  const models = (state.config?.models?.length ? state.config.models : MODELS).slice(0, 2);
  if (!models.some((m) => m.id === state.model)) state.model = models.some((m) => m.id === state.config?.defaultModel) ? state.config.defaultModel : models[0].id;
  $$('.model-select').forEach((sel) => {
    sel.innerHTML = models.map((m) => {
      const shortLabel = { 'minimaxai/minimax-m3.1-flash': 'MiniMax Flash', 'moonshotai/kimi-k3.1-pro': 'Kimi Pro', 'poolside/laguna-xs-2.1': 'Poolside Laguna' }[m.id] || String(m.label).replace(/\s*[·|]\s*NVIDIA NIM/i, '').replace(/\s+via NVIDIA.*$/i, '');
      return `<option value="${esc(m.id)}">${esc(shortLabel)}</option>`;
    }).join('');
    sel.value = state.model;
    sel.onchange = () => { state.model = sel.value; $$('.model-select').forEach((x) => x.value = state.model); };
  });
}

/* ---------- Router ---------- */
async function route() {
  const m = location.hash.match(/^#\/p\/([\w-]+)/);
  if (!m) {
    state.project = null;
    updateZipAction();
    $('#workspace').classList.add('hidden'); $('#workspace').classList.remove('flex');
    $('#home').classList.remove('hidden');
    document.title = "Shark — Créez des apps et des sites web avec l'IA";
    renderProjects();
    return;
  }
  const id = m[1];
  if (state.voiceHandsFree) state.voiceTarget = 'chatPrompt';
  $('#home').classList.add('hidden');
  $('#workspace').classList.remove('hidden'); $('#workspace').classList.add('flex');

  if (!state.project || state.project.id !== id) {
    if (!state.user) { openAuth('login'); return; }
    try { state.project = (await api.getProject(id)).project; }
    catch (err) { toast(err.message || 'Projet introuvable'); location.hash = '#/'; return; }
  }
  $('#projectName').value = state.project.name;
  document.title = `${state.project.name} — Shark`;
  renderMessages(); renderPreview(); setView('preview'); setDevice(state.device);
  setPane(window.innerWidth >= 1024 || !state.project.html ? 'chat' : 'preview');
  if (state.pendingPrompt) {
    const pr = state.pendingPrompt; state.pendingPrompt = null;
    const attachments = state.pendingProjectAttachments; state.pendingProjectAttachments = [];
    generate(pr, attachments);
  } else {
    $('#chatPrompt').focus();
  }
}
window.addEventListener('hashchange', route);

/* ---------- Init ---------- */
(async function init() {
  renderModels();
  renderSuggestions();
  icon();
  try { state.config = await api.config(); } catch { state.config = null; }
  if (state.config) renderModels();
  await refreshUser();
  await loadIndex();
  if (new URLSearchParams(location.search).has('verify')) { $('#verifyModal').classList.add('open'); icon(); }
  else route();
})();

