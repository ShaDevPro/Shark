import { Router } from 'express';
import { config } from '../config.js';
import { projectIndex, readProject } from '../db.js';
import { HttpError, rateLimiter, requireUser } from '../auth.js';
import {
  captureAndroidScreen,
  getAndroidEmulatorStatus,
  getAndroidEmulatorLogcat,
  getEmulatorJob,
  installProjectOnEmulator,
  runAndroidProjectAction,
  selectAndroidElementAt,
  setAndroidEmulatorDisplay,
  startAndroidEmulator,
  stopAndroidEmulator,
  sendAndroidInput,
} from '../emulator/manager.js';
import { log, safeError } from '../logger.js';

const router = Router();
router.use(requireUser);
const screenshotLimiter = rateLimiter({ windowMs: 5 * 1000, max: 15, key: (req) => `android-emulator-screen:${req.user.id}` });
const inputLimiter = rateLimiter({ windowMs: 5 * 1000, max: 40, key: (req) => `android-emulator-input:${req.user.id}` });
const displayLimiter = rateLimiter({ windowMs: 5 * 1000, max: 8, key: (req) => `android-emulator-display:${req.user.id}` });
const selectionLimiter = rateLimiter({ windowMs: 10 * 1000, max: 20, key: (req) => `android-emulator-select:${req.user.id}` });
const logcatLimiter = rateLimiter({ windowMs: 5 * 1000, max: 8, key: (req) => `android-emulator-logcat:${req.user.id}` });
const actionLimiter = rateLimiter({ windowMs: 60 * 1000, max: 12, key: (req) => `android-emulator-action:${req.user.id}` });

function isLoopbackAddress(address = '') {
  return address === '::1' || address === '127.0.0.1' || address.startsWith('::ffff:127.');
}

function localOnly(req, _res, next) {
  if (config.nodeEnv === 'production' || !isLoopbackAddress(req.socket.remoteAddress)) {
    return next(new HttpError(404, 'L’émulateur Android est disponible uniquement sur Shark local.'));
  }
  next();
}

async function ownNativeProject(req) {
  const meta = projectIndex.get(req.params.id);
  if (!meta || meta.userId !== req.user.id) throw new HttpError(404, 'Projet introuvable.');
  const project = await readProject(req.params.id);
  if (!project) throw new HttpError(404, 'Projet introuvable.');
  if (project.target !== 'android-native') throw new HttpError(400, 'L’émulateur nécessite un projet Android natif en Kotlin.');
  return project;
}

const wrap = (handler) => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);

router.get('/:id/emulator', localOnly, wrap(async (req, res) => {
  await ownNativeProject(req);
  res.setHeader('Cache-Control', 'no-store');
  res.json(await getAndroidEmulatorStatus({ projectId: req.params.id, ownerId: req.user.id }));
}));

router.post('/:id/emulator/start', localOnly, rateLimiter({
  windowMs: 10 * 60 * 1000,
  max: 4,
  key: (req) => `android-emulator-start:${req.user.id}`,
}), wrap(async (req, res) => {
  await ownNativeProject(req);
  const job = startAndroidEmulator({ projectId: req.params.id, ownerId: req.user.id, acceptLicenses: req.body?.acceptLicenses === true, requestId: req.requestId });
  res.setHeader('Cache-Control', 'no-store');
  res.status(job.status === 'running' ? 202 : 200).json({ job });
}));

router.post('/:id/emulator/stop', localOnly, wrap(async (req, res) => {
  await ownNativeProject(req);
  res.setHeader('Cache-Control', 'no-store');
  res.json(await stopAndroidEmulator({ projectId: req.params.id, ownerId: req.user.id, requestId: req.requestId }));
}));

router.post('/:id/emulator/install', localOnly, rateLimiter({
  windowMs: 10 * 60 * 1000,
  max: 4,
  key: (req) => `android-emulator-install:${req.user.id}`,
}), wrap(async (req, res) => {
  const project = await ownNativeProject(req);
  const emulatorStatus = await getAndroidEmulatorStatus({ projectId: project.id, ownerId: req.user.id });
  if (!emulatorStatus.running) throw new HttpError(409, 'Le téléphone Android n’est pas encore prêt. Attendez que son démarrage soit terminé.');
  const job = installProjectOnEmulator(project, { requestId: req.requestId, ownerId: req.user.id });
  log('info', 'android.emulator.install.queued', { requestId: req.requestId, projectId: project.id, jobId: job.id });
  res.setHeader('Cache-Control', 'no-store');
  res.status(job.status === 'running' ? 202 : 200).json({ job });
}));

router.post('/:id/emulator/actions', localOnly, actionLimiter, wrap(async (req, res) => {
  const project = await ownNativeProject(req);
  const action = String(req.body?.action || '').trim();
  const job = runAndroidProjectAction(project, action, { requestId: req.requestId, ownerId: req.user.id });
  res.setHeader('Cache-Control', 'no-store');
  res.status(job.status === 'running' ? 202 : 200).json({ job });
}));

router.get('/:id/emulator/logcat', localOnly, logcatLimiter, wrap(async (req, res) => {
  await ownNativeProject(req);
  const tag = String(req.query?.tag || '').trim();
  const result = await getAndroidEmulatorLogcat(req.params.id, req.user.id, tag);
  res.setHeader('Cache-Control', 'no-store');
  res.json(result);
}));

router.get('/:id/emulator/jobs/:jobId', localOnly, wrap(async (req, res) => {
  await ownNativeProject(req);
  const job = getEmulatorJob(req.params.jobId);
  if (!job || (job.projectId && job.projectId !== req.params.id) || (job.ownerId && job.ownerId !== req.user.id)) {
    throw new HttpError(404, 'Opération de l’émulateur introuvable.');
  }
  res.setHeader('Cache-Control', 'no-store');
  res.json({ job });
}));

router.get('/:id/emulator/screenshot', localOnly, screenshotLimiter, wrap(async (req, res) => {
  await ownNativeProject(req);
  const screenshot = await captureAndroidScreen(req.params.id, req.user.id);
  res.setHeader('Content-Type', 'image/png');
  res.setHeader('Content-Length', screenshot.length);
  res.setHeader('Cache-Control', 'no-store');
  res.send(screenshot);
}));

router.post('/:id/emulator/input', localOnly, inputLimiter, wrap(async (req, res) => {
  await ownNativeProject(req);
  const result = await sendAndroidInput(req.params.id, req.body || {}, req.user.id);
  log('info', 'android.emulator.input.sent', {
    requestId: req.requestId,
    projectId: req.params.id,
    action: String(req.body?.type || ''),
    ...(req.body?.type === 'key' ? { key: String(req.body?.key || '') } : {}),
  });
  res.setHeader('Cache-Control', 'no-store');
  res.json(result);
}));

router.post('/:id/emulator/display', localOnly, displayLimiter, wrap(async (req, res) => {
  await ownNativeProject(req);
  const result = await setAndroidEmulatorDisplay(req.params.id, {
    formFactor: String(req.body?.formFactor || 'phone'),
    orientation: String(req.body?.orientation || 'portrait'),
  }, req.user.id);
  res.setHeader('Cache-Control', 'no-store');
  res.json(result);
}));

router.post('/:id/emulator/select', localOnly, selectionLimiter, wrap(async (req, res) => {
  const project = await ownNativeProject(req);
  const x = Number(req.body?.x);
  const y = Number(req.body?.y);
  if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0 || x > 12000 || y > 12000) throw new HttpError(400, 'Coordonnée de sélection invalide.');
  const element = await selectAndroidElementAt(req.params.id, x, y);
  log('info', 'android.emulator.element.selected', {
    requestId: req.requestId,
    projectId: project.id,
    resourceId: element.resourceId || '',
    className: element.className || '',
  });
  res.setHeader('Cache-Control', 'no-store');
  res.json({ element });
}));

router.use((error, req, res, next) => {
  if (!error) return next();
  log('error', 'android.emulator.request.failed', { requestId: req.requestId, projectId: req.params.id, ...safeError(error) });
  if (res.headersSent) return res.end();
  res.status(error.status || 500).json({ error: error.message || 'Erreur de l’émulateur Android.', ...(error.code ? { code: error.code } : {}) });
});

export default router;
