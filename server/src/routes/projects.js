import { Router } from 'express';
import crypto from 'node:crypto';
import { config } from '../config.js';
import { projectIndex, readProject, writeProject, removeProject } from '../db.js';
import { requireUser, rateLimiter, HttpError } from '../auth.js';
import { runGeneration, serializeProject } from '../engine/generate.js';
import { isNativeIosAppRequest } from '../engine/prompts.js';
import { refreshModels, selectedModel, modelForImages } from '../models.js';
import { prepareAttachments, AttachmentError } from '../engine/attachments.js';
import { buildMobileArtifact } from '../mobile-build.js';

const router = Router();
router.use(requireUser);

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

async function ownProject(req) {
  const meta = projectIndex.get(req.params.id);
  if (!meta || meta.userId !== req.user.id) throw new HttpError(404, 'Projet introuvable');
  const p = await readProject(req.params.id);
  if (!p) throw new HttpError(404, 'Projet introuvable');
  return p;
}
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// Liste des projets
router.get('/', (req, res) => {
  const list = projectIndex
    .filter((p) => p.userId === req.user.id)
    .sort((a, b) => b.updatedAt - a.updatedAt);
  res.json({ projects: list });
});

// Création
router.post('/', wrap(async (req, res) => {
  const now = Date.now();
  const project = {
    id: crypto.randomUUID(),
    userId: req.user.id,
    name: String(req.body?.name || '').trim().slice(0, 80) || 'Sans titre',
    summary: '',
    shared: false,
    html: '',
    files: {},
    versions: [],
    messages: [],
    createdAt: now,
    updatedAt: now,
  };
  await writeProject(project);
  res.status(201).json({ project: serializeProject(project) });
}));

// Lecture
router.get('/:id', wrap(async (req, res) => {
  res.json({ project: serializeProject(await ownProject(req)) });
}));

// Renommer / partager
router.patch('/:id', wrap(async (req, res) => {
  const p = await ownProject(req);
  if (typeof req.body?.name === 'string') p.name = req.body.name.trim().slice(0, 80) || 'Sans titre';
  if (typeof req.body?.shared === 'boolean') p.shared = req.body.shared;
  p.updatedAt = Date.now();
  await writeProject(p);
  res.json({ project: serializeProject(p) });
}));

// Suppression
router.delete('/:id', wrap(async (req, res) => {
  await ownProject(req);
  await removeProject(req.params.id);
  res.json({ ok: true });
}));

// Dupliquer
router.post('/:id/duplicate', wrap(async (req, res) => {
  const p = await ownProject(req);
  const now = Date.now();
  const copy = { ...structuredClone(p), id: crypto.randomUUID(), name: `${p.name} (copie)`, shared: false, createdAt: now, updatedAt: now };
  await writeProject(copy);
  res.status(201).json({ project: serializeProject(copy) });
}));

// Restaurer une version
router.post('/:id/versions/:versionId/restore', wrap(async (req, res) => {
  const p = await ownProject(req);
  const v = (p.versions || []).find((x) => x.id === req.params.versionId);
  if (!v) throw new HttpError(404, 'Version introuvable');
  p.html = v.html;
  p.files = v.files && Object.keys(v.files).length ? v.files : { 'index.html': v.html };
  p.currentVersion = v.id;
  p.messages.push({
    id: crypto.randomUUID(), role: 'assistant', createdAt: Date.now(),
    content: `Version du ${new Date(v.createdAt).toLocaleString('fr-FR')} restaurée.`, versionId: v.id, restored: true,
  });
  p.updatedAt = Date.now();
  await writeProject(p);
  res.json({ project: serializeProject(p) });
}));

// Télécharger le HTML
router.get('/:id/download', wrap(async (req, res) => {
  const p = await ownProject(req);
  const slug = (p.name || 'app').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'app';
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${slug}.html"`);
  res.send(p.html || '');
}));

// Compilation d'un paquet mobile non signé sur une machine de build équipée.
router.post('/:id/build/:platform', mobileBuildLimiter, wrap(async (req, res) => {
  const project = await ownProject(req);
  const { buffer, filename, contentType } = await buildMobileArtifact(project, req.params.platform);
  res.setHeader('Content-Type', contentType);
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.setHeader('Content-Length', buffer.length);
  res.setHeader('Cache-Control', 'no-store');
  res.send(buffer);
}));

// Génération (flux NDJSON)
router.post('/:id/generate', genLimiter, wrap(async (req, res) => {
  const project = await ownProject(req);
  const prompt = String(req.body?.prompt || '').trim();
  if (!prompt) throw new HttpError(400, 'Le message est vide.');
  if (prompt.length > 8000) throw new HttpError(400, 'Le message est trop long (8000 caractères max).');
  const iosRequest = isNativeIosAppRequest(prompt);
  if (!iosRequest) await refreshModels();
  const attachments = iosRequest ? { context: '', images: [], files: [] } : await prepareAttachments(req.body?.attachments);
  const requestedModel = selectedModel(req.body?.model);
  const model = !iosRequest && attachments.images.length ? modelForImages(requestedModel) : requestedModel;
  if (!iosRequest && !model) throw new AttachmentError('Le modèle disponible ne peut pas analyser les photos.');

  res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders();

  const controller = new AbortController();
  res.on('close', () => { if (!res.writableFinished) controller.abort(); });

  const emit = (event) => { if (!res.writableEnded) res.write(`${JSON.stringify(event)}\n`); };
  if (model !== requestedModel) emit({ type: 'model', model });
  const ping = setInterval(() => emit({ type: 'ping' }), 15000);
  try {
    await runGeneration({ project, prompt, model, signal: controller.signal, emit, attachments });
  } finally {
    clearInterval(ping);
    res.end();
  }
}));

export default router;
