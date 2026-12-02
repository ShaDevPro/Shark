import { Router } from 'express';
import crypto from 'node:crypto';
import { config } from '../config.js';
import { projectIndex, readProject, writeProject, removeProject } from '../db.js';
import { requireUser, rateLimiter, HttpError } from '../auth.js';
import { runGeneration, serializeProject, repairNativeAndroidBuild, MAX_ANDROID_BUILD_REPAIRS } from '../engine/generate.js';
import { isNativeAndroidAppRequest, isNativeIosAppRequest } from '../engine/prompts.js';
import { refreshModels, selectedModel, resolveSelectedModel } from '../models.js';
import { prepareAttachments, AttachmentError } from '../engine/attachments.js';
import { buildMobileArtifact } from '../mobile-build.js';
import { bundleFiles } from '../engine/prompts.js';
import { getReferenceTemplate } from '../template-catalog.js';
import { getNativeAndroidTemplate } from '../native-template-catalog.js';
import { buildViteProjectWithNpm } from '../engine/project-runtime.js';
import { isCompiledVitePreview, isViteProjectFiles } from '../engine/web-project.js';
import { publishProjectToGitHub } from '../github-publish.js';
import { createNativeAndroidStarterFiles, rebaseNativeAndroidFiles, stripNativeAndroidWebFiles, validateNativeAndroidFiles } from '../engine/native-android.js';
import { buildNativeAndroidArtifact, canAutoRepairNativeAndroidBuild } from '../native-android-build.js';
import { applyProjectBranding, projectFilenameSlug } from '../engine/branding.js';
import { normalizeProjectPlan } from '../engine/project-plan.js';
import { log, purgeProjectLogs, safeError } from '../logger.js';
import { removeProjectEmulatorData } from '../emulator/manager.js';
import { createLocalPreviewSession, removeLocalPreviewSession } from '../engine/preview-runtime.js';

const router = Router();
router.use(requireUser);
const mobileBuildJobs = new Map();
const projectGenerationControllers = new Map();
const projectGenerationTasks = new Map();

const genLimiter = rateLimiter({
  windowMs: 3600 * 1000,
  max: config.rateLimitPerHour,
  key: (req) => `gen:${req.user.id}`,
});
const mobileBuildLimiter = rateLimiter({
  windowMs: 3600 * 1000,
  max: 4,
  key: (req) => `mobile-build:${req.user.id}`,
});
const githubPublishLimiter = rateLimiter({ windowMs: 3600 * 1000, max: 3, key: (req) => `github-publish:${req.user.id}` });
const previewSessionLimiter = rateLimiter({ windowMs: 60 * 1000, max: 30, key: (req) => `preview-session:${req.user.id}` });

function projectFilesFingerprint(files = {}) {
  return crypto.createHash('sha256').update(JSON.stringify(files)).digest('hex');
}

function attachmentDisposition(filename) {
  const value = String(filename || 'download');
  const fallback = value.replace(/[^\x20-\x7e]/g, '_').replace(/["\\]/g, '_');
  return `attachment; filename="${fallback}"; filename*=UTF-8''${encodeURIComponent(value)}`;
}

async function ownProject(req) {
  const meta = projectIndex.get(req.params.id);
  if (!meta || meta.userId !== req.user.id) {
    log('warn', 'project.lookup.denied', { requestId: req.requestId, projectId: req.params.id, indexEntryFound: Boolean(meta) });
    throw new HttpError(404, 'Projet introuvable');
  }
  const p = await readProject(req.params.id);
  if (!p) {
    log('error', 'project.lookup.source_missing', { requestId: req.requestId, projectId: req.params.id, target: meta.target || 'web' });
    throw new HttpError(404, 'Projet introuvable');
  }
  return p;
}
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

async function applyBranding(project, { force = false, preserveName = false } = {}) {
  if (project.target !== 'android-native' && !project.files?.['index.html'] && project.html) project.files = { ...(project.files || {}), 'index.html': project.html };
  if (project.target !== 'android-native' && project.target !== 'web-vite' && isViteProjectFiles(project.files || {})) project.target = 'web-vite';
  const result = applyProjectBranding(project, project.files || {}, { force, preserveName });
  project.files = result.files;
  project.branding = result.branding;
  if (project.target === 'android-native') project.html = '';
  else if (project.files['index.html']) {
    project.html = project.target === 'web-vite'
      ? (await buildViteProjectWithNpm(project.files)).previewHtml
      : bundleFiles(project.files);
  }
  const current = (project.versions || []).find((version) => version.id === project.currentVersion);
  if (current) { current.files = project.files; current.html = project.html || ''; }
  return project;
}

function vitePreviewBuildErrorHtml(error, locale = 'fr') {
  const language = ['fr', 'en', 'ar'].includes(locale) ? locale : 'fr';
  const copy = {
    fr: { title: 'Compilation du projet impossible', body: 'Shark a détecté un projet Vite et a tenté de le compiler pour l’aperçu.' },
    en: { title: 'Could not compile the project', body: 'Shark detected a Vite project and tried to compile it for preview.' },
    ar: { title: 'تعذّر إنشاء المشروع', body: 'اكتشف Shark مشروع Vite وحاول تجميعه للمعاينة.' },
  }[language];
  const details = String(error?.message || 'Compilation de l’aperçu impossible.').slice(0, 5000);
  const escapedDetails = details.replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
  const report = JSON.stringify(`${copy.title}: ${details}`).replace(/</g, '\\u003c');
  return `<!doctype html><html lang="${language}" dir="${language === 'ar' ? 'rtl' : 'ltr'}" data-shark-preview-error="true"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${copy.title}</title><body style="margin:0;padding:32px;font:14px/1.6 system-ui;color:#27272a;background:#fafafa"><main style="max-width:760px;margin:8vh auto;padding:28px;border:1px solid #e4e4e7;border-radius:18px;background:white"><h1 style="font-size:20px">${copy.title}</h1><p>${copy.body}</p><pre style="white-space:pre-wrap;overflow-wrap:anywhere;padding:16px;border-radius:12px;background:#f4f4f5;color:#3f3f46">${escapedDetails}</pre></main><script>window.__sharkPreviewBuildError=${report}</script></body></html>`;
}

// Liste des projets
router.get('/', (req, res) => {
  const list = projectIndex
    .filter((p) => p.userId === req.user.id)
    .sort((a, b) => b.updatedAt - a.updatedAt);
  log('info', 'project.list.loaded', { requestId: req.requestId, projectCount: list.length });
  res.json({ projects: list });
});

// Création
router.post('/from-template', wrap(async (req, res) => {
  const locale = ['fr', 'en', 'ar'].includes(req.body?.locale) ? req.body.locale : 'fr';
  const template = await getReferenceTemplate(String(req.body?.templateId || ''), locale);
  if (!template) throw new HttpError(404, 'Modèle introuvable.');
  const metadata = template.metadata;
  const name = (locale === 'en' ? metadata.nameEn : locale === 'ar' ? metadata.nameAr : metadata.name).slice(0, 80);
  const summary = locale === 'en' ? metadata.descriptionEn : locale === 'ar' ? metadata.descriptionAr : metadata.description;
  const now = Date.now();
  const target = template.target || 'web';
  const intro = locale === 'en' ? 'Starter template imported. Describe the changes you want to make.'
    : locale === 'ar' ? 'تم استيراد قالب البداية. صف التعديلات التي تريدها.'
      : 'Modèle de départ importé. Décrivez les changements que vous souhaitez apporter.';
  const project = {
    id: crypto.randomUUID(), userId: req.user.id, name, summary, shared: false,
    target, locale, html: template.html, files: template.files, versions: [], currentVersion: null,
    messages: [{ id: crypto.randomUUID(), role: 'assistant', content: intro, createdAt: now }],
    createdAt: now, updatedAt: now,
  };
  await applyBranding(project, { force: true });
  const version = { id: crypto.randomUUID(), html: project.html, files: project.files, target, prompt: `Template: ${metadata.slug}`, model: null, createdAt: now };
  project.versions = [version]; project.currentVersion = version.id;
  project.messages[0].versionId = version.id;
  await writeProject(project);
  log('info', 'project.template.imported', { requestId: req.requestId, projectId: project.id, target: project.target, templateId: metadata.slug, fileCount: Object.keys(project.files || {}).length });
  res.status(201).json({ project: serializeProject(project) });
}));

router.post('/from-native-template', wrap(async (req, res) => {
  const locale = ['fr', 'en', 'ar'].includes(req.body?.locale) ? req.body.locale : 'fr';
  const id = crypto.randomUUID();
  const template = await getNativeAndroidTemplate(String(req.body?.templateId || ''), id, locale);
  if (!template) throw new HttpError(404, 'Modèle Android introuvable.');
  const metadata = template.metadata;
  const summary = locale === 'en' ? metadata.descriptionEn : locale === 'ar' ? metadata.descriptionAr : metadata.description;
  const now = Date.now();
  const intro = locale === 'en' ? 'Native Android starter imported. Describe the Kotlin changes you want to make.'
    : locale === 'ar' ? 'تم استيراد قالب Android الأصلي. صف تعديلات Kotlin التي تريدها.'
      : 'Modèle Android natif importé. Décrivez les modifications Kotlin que vous souhaitez apporter.';
  const project = {
    id, userId: req.user.id, name: template.name, summary, shared: false,
    target: 'android-native', html: '', files: template.files, versions: [], currentVersion: null,
    messages: [{ id: crypto.randomUUID(), role: 'assistant', content: intro, createdAt: now }],
    createdAt: now, updatedAt: now,
  };
  await applyBranding(project, { force: true });
  const version = { id: crypto.randomUUID(), html: '', files: project.files, target: 'android-native', prompt: `Android template: ${metadata.slug}`, model: null, createdAt: now };
  project.versions = [version]; project.currentVersion = version.id;
  project.messages[0].versionId = version.id;
  await writeProject(project);
  log('info', 'project.template.imported', { requestId: req.requestId, projectId: project.id, target: project.target, templateId: metadata.slug, fileCount: Object.keys(project.files || {}).length });
  res.status(201).json({ project: serializeProject(project) });
}));

router.post('/', wrap(async (req, res) => {
  const now = Date.now();
  const target = req.body?.target === 'android-native' ? 'android-native' : 'web';
  const id = crypto.randomUUID();
  const files = target === 'android-native' ? await createNativeAndroidStarterFiles(id) : {};
  const project = {
    id,
    userId: req.user.id,
    name: String(req.body?.name || '').trim().slice(0, 80) || 'Sans titre',
    summary: '',
    shared: false,
    target,
    html: '',
    files,
    versions: [],
    messages: [],
    createdAt: now,
    updatedAt: now,
  };
  if (target === 'android-native') await applyBranding(project, { force: true });
  await writeProject(project);
  log('info', 'project.created', { requestId: req.requestId, projectId: project.id, target, fileCount: Object.keys(project.files || {}).length });
  res.status(201).json({ project: serializeProject(project) });
}));

router.post('/:id/preview-session', previewSessionLimiter, wrap(async (req, res) => {
  const project = await ownProject(req);
  if (project.target === 'android-native') throw new HttpError(400, 'L’aperçu Android utilise son émulateur dédié.');
  const html = String(req.body?.html || '');
  const previewToken = String(req.body?.previewToken || '');
  if (!html.trim()) throw new HttpError(400, 'L’aperçu Web ne contient pas de page compilée.');
  try {
    const builderOrigin = req.get('origin') || `${req.protocol}://${req.get('host')}`;
    const session = await createLocalPreviewSession(project.id, html, { previewToken, files: project.files, builderOrigin });
    log('info', 'project.preview.session.ready', { requestId: req.requestId, projectId: project.id, target: project.target || 'web', engine: 'isolated-loopback-session', bytes: session.bytes, fileCount: session.fileCount, port: new URL(session.previewUrl).port });
    res.setHeader('Cache-Control', 'no-store');
    res.json({ previewUrl: session.previewUrl, previewToken });
  } catch (error) {
    log('warn', 'project.preview.session.failed', { requestId: req.requestId, projectId: project.id, target: project.target || 'web', ...safeError(error) });
    throw new HttpError(503, error.message || 'Impossible de démarrer l’aperçu local isolé.');
  }
}));

// Lecture
router.get('/:id', wrap(async (req, res) => {
  const project = await ownProject(req);
  const rebuildPreview = req.query?.rebuildPreview === '1';
  const detectedVite = project.target !== 'android-native' && (project.target === 'web-vite' || isViteProjectFiles(project.files || {}));
  if (detectedVite && project.target !== 'web-vite') {
    project.target = 'web-vite';
    project.updatedAt = Date.now();
  }
  log('info', 'project.opened', {
    requestId: req.requestId,
    projectId: project.id,
    target: project.target || 'web',
    fileCount: Object.keys(project.files || {}).length,
    versionCount: (project.versions || []).length,
    messageCount: (project.messages || []).length,
    hasCurrentVersion: Boolean(project.currentVersion),
  });
  if (Object.keys(project.files || {}).length || project.html) {
    const needsBranding = !project.branding || project.branding.name !== project.name;
    if (needsBranding) {
      await applyBranding(project);
      project.updatedAt = Date.now();
      await writeProject(project);
    } else if (detectedVite) {
      const currentVersion = (project.versions || []).find((version) => version.id === project.currentVersion);
      const sourceChanged = Boolean(project.draft)
        || JSON.stringify(currentVersion?.files || {}) !== JSON.stringify(project.files || {});
      if (rebuildPreview || !isCompiledVitePreview(project.html) || sourceChanged) {
        const currentFingerprint = projectFilesFingerprint(project.files || {});
        if (!rebuildPreview && project.previewBuildFailure?.fingerprint === currentFingerprint) {
          return res.json({ project: serializeProject({ ...project, html: vitePreviewBuildErrorHtml(new Error(project.previewBuildFailure.message), project.locale) }) });
        }
        const previewStartedAt = Date.now();
        log('info', 'project.preview.build.started', { requestId: req.requestId, projectId: project.id, target: 'web-vite', fileCount: Object.keys(project.files || {}).length });
        try {
          const build = await buildViteProjectWithNpm(project.files || {});
          project.html = build.previewHtml;
          project.updatedAt = Date.now();
          if (currentVersion) {
            currentVersion.files = project.files;
            currentVersion.html = project.html;
            currentVersion.target = 'web-vite';
          }
          if (project.draft && project.draft.status === 'working') delete project.draft;
          delete project.previewBuildFailure;
          await writeProject(project);
          log('info', 'project.preview.build.completed', { requestId: req.requestId, projectId: project.id, durationMs: Date.now() - previewStartedAt, outputBytes: Buffer.byteLength(project.html), dependencyInstall: Boolean(build.installed) });
        } catch (error) {
          log('error', 'project.preview.build.failed', { requestId: req.requestId, projectId: project.id, durationMs: Date.now() - previewStartedAt, ...safeError(error) });
          project.target = 'web-vite';
          project.updatedAt = Date.now();
          project.previewBuildFailure = { fingerprint: projectFilesFingerprint(project.files || {}), message: String(error?.message || 'Compilation de l’aperçu impossible.').slice(0, 5000), attemptedAt: Date.now() };
          await writeProject(project);
          return res.json({ project: serializeProject({ ...project, html: vitePreviewBuildErrorHtml(new Error(project.previewBuildFailure.message), project.locale) }) });
        }
      } else if (project.target === 'web-vite') {
        await writeProject(project);
      }
    } else if (rebuildPreview && project.target !== 'android-native') {
      const files = Object.keys(project.files || {}).length ? project.files : { 'index.html': project.html };
      const previewStartedAt = Date.now();
      log('info', 'project.preview.build.started', { requestId: req.requestId, projectId: project.id, target: 'web', fileCount: Object.keys(files).length, manual: true });
      project.files = files;
      project.html = bundleFiles(files);
      if (!project.html) throw new HttpError(400, 'Impossible de créer l’aperçu à partir des fichiers du projet.');
      project.updatedAt = Date.now();
      const currentVersion = (project.versions || []).find((version) => version.id === project.currentVersion);
      if (currentVersion) { currentVersion.files = project.files; currentVersion.html = project.html; currentVersion.target = project.target || 'web'; }
      delete project.previewBuildFailure;
      await writeProject(project);
      log('info', 'project.preview.build.completed', { requestId: req.requestId, projectId: project.id, durationMs: Date.now() - previewStartedAt, outputBytes: Buffer.byteLength(project.html), manual: true });
    }
  } else if (rebuildPreview && project.target !== 'android-native') {
    throw new HttpError(400, 'Ce projet ne contient encore aucun fichier à afficher dans l’aperçu.');
  }
  res.json({ project: serializeProject(project) });
}));

// Renommer / partager
router.patch('/:id', wrap(async (req, res) => {
  const p = await ownProject(req);
  if (typeof req.body?.name === 'string') p.name = req.body.name.trim().slice(0, 80) || 'Sans titre';
  if (typeof req.body?.shared === 'boolean') {
    if (p.target === 'android-native' && req.body.shared) throw new HttpError(400, 'Le partage des applications Android natives n’est pas encore disponible.');
    p.shared = req.body.shared;
  }
  if (Object.hasOwn(req.body || {}, 'plan')) {
    try { p.plan = req.body.plan === null ? null : normalizeProjectPlan(req.body.plan, p.plan); }
    catch (error) { throw new HttpError(400, error.message || 'Le plan du projet est invalide.'); }
  }
  if (typeof req.body?.name === 'string' && Object.keys(p.files || {}).length) await applyBranding(p, { force: true, preserveName: true });
  p.updatedAt = Date.now();
  await writeProject(p);
  log('info', 'project.updated', { requestId: req.requestId, projectId: p.id, changedFields: Object.keys(req.body || {}).filter((key) => ['name', 'shared', 'plan'].includes(key)) });
  res.json({ project: serializeProject(p) });
}));

router.patch('/:id/files', wrap(async (req, res) => {
  const p = await ownProject(req);
  const files = req.body?.files;
  if (!files || typeof files !== 'object' || Array.isArray(files)) throw new HttpError(400, 'La liste des fichiers est invalide.');
  const entries = Object.entries(files);
  const nativeAndroid = p.target === 'android-native';
  const viteProject = p.target === 'web-vite' || isViteProjectFiles(files);
  if (!entries.length || entries.length > (nativeAndroid ? 500 : 300) || (!nativeAndroid && !Object.hasOwn(files, 'index.html'))) {
    throw new HttpError(400, nativeAndroid ? 'Le projet Android doit contenir entre 1 et 500 fichiers.' : 'Le projet doit contenir index.html et au maximum 300 fichiers.');
  }
  const valid = entries.every(([name, value]) => /^[\w./-]{1,180}$/.test(name) && !name.split('/').some((part) => !part || part === '.' || part === '..') && typeof value === 'string');
  if (!valid) throw new HttpError(400, 'Un nom ou un contenu de fichier est invalide.');
  const totalBytes = entries.reduce((sum, [, value]) => sum + Buffer.byteLength(value), 0);
  if (totalBytes > (nativeAndroid ? 64 : 32) * 1024 * 1024) throw new HttpError(413, `Le projet dépasse la limite de ${nativeAndroid ? 64 : 32} Mo pour une édition manuelle.`);
  if (req.body?.baseVersionId !== (p.currentVersion || null)) throw new HttpError(409, 'Le projet a changé depuis l’ouverture de l’éditeur. Rechargez-le avant d’enregistrer.');
  if (viteProject) p.target = 'web-vite';
  delete p.previewBuildFailure;
  p.files = files;
  const branding = applyProjectBranding(p, p.files);
  p.files = branding.files; p.branding = branding.branding;
  const brandedEntries = Object.entries(p.files);
  if (brandedEntries.length > (nativeAndroid ? 500 : 300)) throw new HttpError(400, nativeAndroid ? 'Le projet Android doit contenir au maximum 500 fichiers.' : 'Le projet doit contenir au maximum 300 fichiers.');
  const brandedBytes = brandedEntries.reduce((sum, [, value]) => sum + Buffer.byteLength(String(value)), 0);
  if (brandedBytes > (nativeAndroid ? 64 : 32) * 1024 * 1024) throw new HttpError(413, `Le projet dépasse la limite de ${nativeAndroid ? 64 : 32} Mo pour une édition manuelle.`);
  const nativeIssues = nativeAndroid ? validateNativeAndroidFiles(p.files, true) : [];
  if (nativeIssues.length) throw new HttpError(400, `Le projet Android n’est pas compilable : ${nativeIssues[0]}`);
  const html = nativeAndroid ? '' : viteProject ? (await buildViteProjectWithNpm(p.files)).previewHtml : bundleFiles(p.files);
  if (!nativeAndroid && !html) throw new HttpError(400, 'Impossible de créer l’aperçu à partir de ces fichiers.');
  const version = { id: crypto.randomUUID(), html, files: p.files, target: p.target || 'web', prompt: 'Édition manuelle', model: null, createdAt: Date.now() };
  p.html = html; p.versions = [...(p.versions || []), version].slice(-config.maxVersions);
  p.currentVersion = version.id; p.updatedAt = version.createdAt;
  delete p.draft;
  await writeProject(p);
  log('info', 'project.files.saved', { requestId: req.requestId, projectId: p.id, fileCount: Object.keys(p.files || {}).length, totalBytes: brandedBytes, versionCount: p.versions.length });
  res.json({ project: serializeProject(p) });
}));

// Suppression
router.delete('/:id', wrap(async (req, res) => {
  const project = await ownProject(req);
  const projectId = req.params.id;
  const buildCleanup = [];
  const generationCleanup = [...(projectGenerationTasks.get(projectId) || [])];
  for (const controller of projectGenerationControllers.get(projectId) || []) controller.abort();
  projectGenerationControllers.delete(projectId);
  let clearedBuildJobs = 0;
  for (const [jobId, job] of mobileBuildJobs) {
    if (job.projectId !== projectId) continue;
    job.deleted = true;
    job.controller?.abort();
    if (job.finished) buildCleanup.push(job.finished);
    job.result?.buffer?.fill(0);
    job.result = null;
    mobileBuildJobs.delete(jobId);
    clearedBuildJobs++;
  }
  if (project.target === 'android-native') {
    await removeProjectEmulatorData(projectId, req.user.id, { requestId: req.requestId });
  }
  await removeProject(projectId);
  const previewSessionRemoved = removeLocalPreviewSession(projectId);
  await Promise.allSettled([...buildCleanup, ...generationCleanup]);
  projectGenerationTasks.delete(projectId);
  const purgedLogEntries = purgeProjectLogs(projectId);
  log('info', 'project.deleted', { requestId: req.requestId, purgedLogEntries, clearedBuildJobs, previewSessionRemoved });
  res.json({ ok: true });
}));

// Dupliquer
router.post('/:id/duplicate', wrap(async (req, res) => {
  const p = await ownProject(req);
  const now = Date.now();
  const id = crypto.randomUUID();
  const copy = { ...structuredClone(p), id, name: `${p.name} (copie)`, shared: false, createdAt: now, updatedAt: now };
  if (copy.target === 'android-native') {
    copy.html = '';
    copy.files = rebaseNativeAndroidFiles(stripNativeAndroidWebFiles(copy.files || {}), id);
    copy.versions = (copy.versions || []).map((version) => ({
      ...version, html: '', files: rebaseNativeAndroidFiles(stripNativeAndroidWebFiles(version.files || {}), id),
    }));
  }
  if (Object.keys(copy.files || {}).length) await applyBranding(copy, { force: true });
  await writeProject(copy);
  log('info', 'project.duplicated', { requestId: req.requestId, projectId: copy.id, target: copy.target || 'web', fileCount: Object.keys(copy.files || {}).length });
  res.status(201).json({ project: serializeProject(copy) });
}));

// Restaurer une version
router.post('/:id/versions/:versionId/restore', wrap(async (req, res) => {
  const p = await ownProject(req);
  const v = (p.versions || []).find((x) => x.id === req.params.versionId);
  if (!v) throw new HttpError(404, 'Version introuvable');
  p.currentVersion = v.id;
  if (p.target === 'android-native') {
    p.html = '';
    p.files = stripNativeAndroidWebFiles(v.files || {});
    await applyBranding(p, { force: true });
    const issues = validateNativeAndroidFiles(p.files, true);
    if (issues.length) throw new HttpError(409, `Cette version Android est incomplète : ${issues[0]}`);
  } else {
    p.html = v.html;
    p.files = v.files && Object.keys(v.files).length ? v.files : { 'index.html': v.html };
    await applyBranding(p, { force: true });
  }
  p.messages.push({
    id: crypto.randomUUID(), role: 'assistant', createdAt: Date.now(),
    content: `Version du ${new Date(v.createdAt).toLocaleString('fr-FR')} restaurée.`, versionId: v.id, restored: true,
  });
  delete p.draft;
  p.updatedAt = Date.now();
  await writeProject(p);
  log('info', 'project.version.restored', { requestId: req.requestId, projectId: p.id, versionId: v.id, target: p.target || 'web', fileCount: Object.keys(p.files || {}).length });
  res.json({ project: serializeProject(p) });
}));

// Télécharger le HTML
router.get('/:id/download', wrap(async (req, res) => {
  const p = await ownProject(req);
  const slug = projectFilenameSlug(p.name, 'app');
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Content-Disposition', attachmentDisposition(`${slug}.html`));
  log('info', 'project.downloaded', { requestId: req.requestId, projectId: p.id, format: 'html', bytes: Buffer.byteLength(p.html || '') });
  res.send(p.html || '');
}));

// Les builds sont suivis séparément pour afficher les étapes et conserver une erreur lisible.
router.get('/:id/build-jobs/:jobId', (req, res) => {
  const job = mobileBuildJobs.get(req.params.jobId);
  if (!job || job.projectId !== req.params.id || job.userId !== req.user.id) return res.status(404).json({ error: 'Compilation introuvable.' });
  res.setHeader('Cache-Control', 'no-store');
  res.json({ status: job.status, stage: job.stage, progress: job.progress, error: job.error || null });
});

router.get('/:id/build-jobs/:jobId/download', (req, res) => {
  const job = mobileBuildJobs.get(req.params.jobId);
  if (!job || job.projectId !== req.params.id || job.userId !== req.user.id) return res.status(404).json({ error: 'Compilation introuvable.' });
  if (job.status !== 'complete' || !job.result) return res.status(409).json({ error: 'Le paquet mobile n’est pas encore prêt.' });
  const { buffer, filename, contentType } = job.result;
  res.setHeader('Content-Type', contentType);
  res.setHeader('Content-Disposition', attachmentDisposition(filename));
  res.setHeader('Content-Length', buffer.length);
  res.setHeader('Cache-Control', 'no-store');
  log('info', 'project.build_artifact.downloaded', { requestId: req.requestId, projectId: job.projectId, platform: filename.toLowerCase().endsWith('.apk') ? 'android' : 'ios', bytes: buffer.length });
  res.send(buffer);
});

// Compilation d'un paquet mobile non signé sur une machine de build équipée.
router.post('/:id/build/:platform', mobileBuildLimiter, wrap(async (req, res) => {
  const project = await ownProject(req);
  if (project.draft) throw new HttpError(409, 'Ce projet contient un brouillon non finalisé. Corrigez-le et faites-le valider dans le Builder avant de compiler.');
  if (!['android', 'ios'].includes(req.params.platform)) throw new HttpError(400, 'Plateforme mobile inconnue.');
  if (project.target === 'android-native' && req.params.platform !== 'android') throw new HttpError(400, 'Un projet Kotlin natif se compile uniquement en APK Android.');
  const jobId = crypto.randomUUID();
  let finishBuild;
  const job = {
    projectId: project.id, userId: req.user.id, status: 'queued',
    stage: 'Compilation en file d’attente…', progress: 0, error: null, result: null, deleted: false,
    controller: new AbortController(),
    finished: new Promise((resolve) => { finishBuild = resolve; }),
    finish: () => finishBuild(),
  };
  mobileBuildJobs.set(jobId, job);
  job.startedAt = Date.now();
  log('info', 'project.build.queued', { requestId: req.requestId, projectId: project.id, jobId, platform: req.params.platform, target: project.target || 'web', fileCount: Object.keys(project.files || {}).length });
  res.setHeader('Cache-Control', 'no-store');
  res.status(202).json({ jobId });
  setImmediate(async () => {
    try {
      job.status = 'running';
      log('info', 'project.build.started', { requestId: req.requestId, projectId: project.id, jobId, platform: req.params.platform, target: project.target || 'web' });
      try {
        if (Object.keys(project.files || {}).length) {
          await applyBranding(project);
          project.updatedAt = Date.now();
          await writeProject(project);
        }
        const onProgress = ({ stage, progress }) => {
          job.stage = stage;
          job.progress = progress;
          log('info', 'project.build.progress', { requestId: req.requestId, projectId: project.id, jobId, platform: req.params.platform, stage, progress });
        };
        if (project.target === 'android-native') {
          await refreshModels();
          const currentVersion = (project.versions || []).find((version) => version.id === project.currentVersion);
          const repairModel = selectedModel(currentVersion?.model);
          let repairCount = 0;
          let buildAttempt = 1;
          while (true) {
            try {
              job.stage = `Compilation APK · tentative ${buildAttempt}/${MAX_ANDROID_BUILD_REPAIRS + 1}`;
              job.result = await buildNativeAndroidArtifact(project, ({ stage, progress }) => {
                job.stage = `${stage} · tentative ${buildAttempt}/${MAX_ANDROID_BUILD_REPAIRS + 1}`;
                job.progress = Math.max(job.progress, Math.min(94, Math.round((buildAttempt - 1) * 9 + Number(progress || 0) * 0.64)));
                log('info', 'project.build.progress', { requestId: req.requestId, projectId: project.id, jobId, platform: req.params.platform, attempt: buildAttempt, stage, progress: job.progress });
              }, (output) => log('debug', 'project.build.output', { requestId: req.requestId, projectId: project.id, jobId, platform: req.params.platform, output }), { requestId: req.requestId, signal: job.controller.signal });
              break;
            } catch (buildError) {
              if (!repairModel || !canAutoRepairNativeAndroidBuild(buildError) || repairCount >= MAX_ANDROID_BUILD_REPAIRS) {
                if (repairCount) throw new Error(`Le build APK reste en échec après ${repairCount} corrections automatiques.\n${buildError.message}`);
                throw buildError;
              }
              repairCount++;
              log('warn', 'project.build.repair.started', { requestId: req.requestId, projectId: project.id, jobId, attempt: repairCount, buildKind: buildError.buildKind || null, ...safeError(buildError) });
              job.stage = `Analyse de l’erreur Gradle · correction automatique ${repairCount}/${MAX_ANDROID_BUILD_REPAIRS}`;
              job.progress = Math.max(job.progress, Math.min(95, 72 + repairCount * 3));
              try {
                await repairNativeAndroidBuild(project, { model: repairModel, error: buildError, attempt: repairCount, requestId: req.requestId });
                log('info', 'project.build.repair.completed', { requestId: req.requestId, projectId: project.id, jobId, attempt: repairCount });
              } catch (repairError) {
                throw new Error(`${buildError.message}\nCorrection automatique interrompue : ${repairError.message}`);
              }
              buildAttempt++;
              job.stage = `Correction appliquée · nouvelle compilation ${buildAttempt}/${MAX_ANDROID_BUILD_REPAIRS + 1}`;
            }
          }
        } else {
          job.result = await buildMobileArtifact(project, req.params.platform, onProgress, { signal: job.controller.signal });
        }
        if (job.deleted) {
          job.result?.buffer?.fill(0);
          job.result = null;
          return;
        }
        job.status = 'complete';
        job.stage = project.target === 'android-native' ? 'APK debug prêt à installer' : req.params.platform === 'android' ? 'APK prêt au téléchargement' : 'IPA prêt au téléchargement';
        job.progress = 100;
        log('info', 'project.build.completed', { requestId: req.requestId, projectId: project.id, jobId, platform: req.params.platform, target: project.target || 'web', durationMs: Date.now() - job.startedAt, artifactBytes: job.result?.buffer?.length || 0 });
      } catch (error) {
        if (job.deleted) return;
        job.status = 'failed';
        job.stage = 'Échec de la compilation';
        job.error = error.message || 'La compilation a échoué.';
        log('error', 'project.build.failed', { requestId: req.requestId, projectId: project.id, jobId, platform: req.params.platform, durationMs: Date.now() - job.startedAt, ...safeError(error) });
      }
      if (!job.deleted) {
        const cleanup = setTimeout(() => mobileBuildJobs.delete(jobId), 10 * 60 * 1000);
        cleanup.unref?.();
      }
    } finally {
      job.finish();
    }
  });
}));

router.post('/:id/github/publish', githubPublishLimiter, wrap(async (req, res) => {
  const project = await ownProject(req);
  if (!project.html) throw new HttpError(400, 'Générez une app avant de la publier sur GitHub.');
  const result = await publishProjectToGitHub(project, req.body || {});
  res.setHeader('Cache-Control', 'no-store');
  res.json(result);
}));

// Génération (flux NDJSON)
router.post('/:id/generate', genLimiter, wrap(async (req, res) => {
  const project = await ownProject(req);
  const prompt = String(req.body?.prompt || '').trim();
  const intent = req.body?.intent === 'change' ? 'change' : 'auto';
  const internalAction = req.body?.internalAction === true && intent === 'change';
  if (!prompt) throw new HttpError(400, 'Le message est vide.');
  if (prompt.length > 8000) throw new HttpError(400, 'Le message est trop long (8000 caractères max).');
  log('info', 'generation.request.accepted', {
    requestId: req.requestId,
    projectId: project.id,
    target: project.target || 'web',
    intent,
    internalAction,
    locale: project.locale || 'fr',
    promptCharacters: prompt.length,
    fileCount: Object.keys(project.files || {}).length,
    versionCount: (project.versions || []).length,
    attachmentCount: Array.isArray(req.body?.attachments) ? req.body.attachments.length : 0,
    requestedModel: typeof req.body?.model === 'string' ? req.body.model.slice(0, 120) : null,
  });
  if (project.target !== 'android-native' && isNativeAndroidAppRequest(prompt)) {
    const hasExistingWebProject = Boolean(project.html)
      || Object.keys(project.files || {}).length > 0
      || (project.versions || []).length > 0;
    if (hasExistingWebProject) {
      const language = project.locale || 'fr';
      const error = language === 'en'
        ? 'This project already contains a web app. Create a separate Native Android project to generate the Kotlin/Gradle structure.'
        : language === 'ar'
          ? 'يحتوي هذا المشروع بالفعل على تطبيق ويب. أنشئ مشروع Android أصليًا منفصلًا لإنشاء بنية Kotlin وGradle.'
          : 'Ce projet contient déjà une app Web. Créez un projet Android natif séparé pour générer sa structure Kotlin/Gradle.';
      throw new HttpError(409, error);
    }
    project.target = 'android-native';
    project.html = '';
    project.files = await createNativeAndroidStarterFiles(project.id);
    project.updatedAt = Date.now();
    await writeProject(project);
  }
  const iosRequest = isNativeIosAppRequest(prompt);
  if (!iosRequest) await refreshModels();
  const attachments = iosRequest ? { context: '', images: [], files: [] } : await prepareAttachments(req.body?.attachments, { requestId: req.requestId, projectId: project.id });
  const requestedModel = selectedModel(req.body?.model);
  const { model, adjustment: modelAdjustment } = iosRequest
    ? { model: requestedModel, adjustment: '' }
    : resolveSelectedModel(req.body?.model, { imageInput: attachments.images.length > 0 });
  if (!iosRequest && !model) throw new AttachmentError('Le modèle disponible ne peut pas analyser les photos.');

  res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders();

  const controller = new AbortController();
  res.on('close', () => { if (!res.writableFinished) controller.abort(); });
  const activeControllers = projectGenerationControllers.get(project.id) || new Set();
  activeControllers.add(controller);
  projectGenerationControllers.set(project.id, activeControllers);
  const activeTasks = projectGenerationTasks.get(project.id) || new Set();
  const emit = (event) => { if (!res.writableEnded) res.write(`${JSON.stringify(event)}\n`); };
  const generationTask = runGeneration({ project, prompt, model, signal: controller.signal, emit, attachments, requestId: req.requestId, intent, internalAction });
  activeTasks.add(generationTask);
  projectGenerationTasks.set(project.id, activeTasks);

  if (modelAdjustment) {
    log('warn', 'generation.model.adjusted', { requestId: req.requestId, provider: config.aiProvider, requestedModel: typeof req.body?.model === 'string' ? req.body.model.slice(0, 120) : null, model, reason: modelAdjustment });
    emit({ type: 'model', model, adjustment: modelAdjustment, models: config.models, defaultModel: config.defaultModel });
  }
  const ping = setInterval(() => emit({ type: 'ping' }), 15000);
  try {
    await generationTask;
  } catch (error) {
    log('error', 'generation.route.failed', { requestId: req.requestId, projectId: project.id, ...safeError(error) });
    if (!controller.signal.aborted) emit({ type: 'error', error: error.expose ? error.message : 'Erreur pendant la génération.' });
  } finally {
    activeTasks.delete(generationTask);
    if (!activeTasks.size) projectGenerationTasks.delete(project.id);
    activeControllers.delete(controller);
    if (!activeControllers.size) projectGenerationControllers.delete(project.id);
    clearInterval(ping);
    res.end();
  }
}));

export default router;
