import { Router } from 'express';
import crypto from 'node:crypto';
import { config } from '../config.js';
import { q, transaction } from '../db.js';
import { requireUser, hitLimit } from '../auth.js';
import { wrap, HttpError } from '../errors.js';
import { getOwnProject, serializeProject, metaProject } from '../projects.js';
import { runGeneration } from '../engine/generate.js';
import { bundleFiles, isNativeIosAppRequest } from '../engine/prompts.js';
import { refreshModels, selectedModel, modelForImages } from '../models.js';
import { prepareAttachments, AttachmentError } from '../engine/attachments.js';
import { createMobileBuildToken, mobileProjectDigest } from '../mobile-build-token.js';
import { getReferenceTemplate } from '../template-catalog.js';
import { publishProjectToGitHub } from '../github-publish.js';

const router = Router();
router.use(requireUser);

router.post('/from-template', wrap(async (req, res) => {
  const locale = ['fr', 'en', 'ar'].includes(req.body?.locale) ? req.body.locale : 'fr';
  const template = await getReferenceTemplate(String(req.body?.templateId || ''), locale);
  if (!template) throw new HttpError(404, 'Modèle introuvable.');
  const { metadata } = template;
  const name = (locale === 'en' ? metadata.nameEn : locale === 'ar' ? metadata.nameAr : metadata.name).slice(0, 80);
  const summary = locale === 'en' ? metadata.descriptionEn : locale === 'ar' ? metadata.descriptionAr : metadata.description;
  const now = Date.now(), id = crypto.randomUUID(), versionId = crypto.randomUUID();
  const version = { id: versionId, html: template.html, files: template.files, prompt: `Template: ${metadata.slug}`, model: null, createdAt: now };
  const intro = locale === 'en' ? 'Starter template imported. Describe the changes you want to make.'
    : locale === 'ar' ? 'تم استيراد قالب البداية. صف التعديلات التي تريدها.'
      : 'Modèle de départ importé. Décrivez les changements que vous souhaitez apporter.';
  const messages = [{ id: crypto.randomUUID(), role: 'assistant', content: intro, versionId, createdAt: now }];
  const row = await transaction(async (query) => {
    const { rows } = await query(
      `INSERT INTO projects (id, user_id, name, summary, shared, html, files, current_version, messages, created_at, updated_at)
       VALUES ($1, $2, $3, $4, FALSE, $5, $6::jsonb, $7, $8::jsonb, $9, $9) RETURNING *`,
      [id, req.user.id, name, summary, template.html, JSON.stringify(template.files), versionId, JSON.stringify(messages), now],
    );
    await query('INSERT INTO versions (id, project_id, html, files, prompt, model, created_at) VALUES ($1, $2, $3, $4::jsonb, $5, $6, $7)',
      [versionId, id, template.html, JSON.stringify(template.files), version.prompt, null, now]);
    return rows[0];
  });
  res.status(201).json({ project: await serializeProject(row, [{ id: versionId, prompt: version.prompt, model: null, createdAt: now }]) });
}));

// Liste des projets
router.get('/', wrap(async (req, res) => {
  const { rows } = await q(
    `SELECT id, name, summary, shared, (html <> '') AS has_code, created_at, updated_at
     FROM projects WHERE user_id = $1 ORDER BY updated_at DESC`,
    [req.user.id],
  );
  res.json({ projects: rows.map(metaProject) });
}));

// Création
router.post('/', wrap(async (req, res) => {
  const now = Date.now();
  const name = String(req.body?.name || '').trim().slice(0, 80) || 'Sans titre';
  const { rows } = await q(
    `INSERT INTO projects (id, user_id, name, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $4) RETURNING *`,
    [crypto.randomUUID(), req.user.id, name, now],
  );
  res.status(201).json({ project: await serializeProject(rows[0], []) });
}));

// Lecture
router.get('/:id', wrap(async (req, res) => {
  res.json({ project: await serializeProject(await getOwnProject(req.params.id, req.user.id)) });
}));

// Renommer / partager
router.patch('/:id', wrap(async (req, res) => {
  const p = await getOwnProject(req.params.id, req.user.id);
  const name = typeof req.body?.name === 'string' ? req.body.name.trim().slice(0, 80) || 'Sans titre' : p.name;
  const shared = typeof req.body?.shared === 'boolean' ? req.body.shared : p.shared;
  const { rows } = await q(
    'UPDATE projects SET name = $2, shared = $3, updated_at = $4 WHERE id = $1 RETURNING *',
    [p.id, name, shared, Date.now()],
  );
  res.json({ project: await serializeProject(rows[0]) });
}));

router.patch('/:id/files', wrap(async (req, res) => {
  const files = req.body?.files;
  if (!files || typeof files !== 'object' || Array.isArray(files)) throw new HttpError(400, 'La liste des fichiers est invalide.');
  const entries = Object.entries(files);
  if (!entries.length || entries.length > 40 || !Object.hasOwn(files, 'index.html')) throw new HttpError(400, 'Le projet doit contenir index.html et au maximum 40 fichiers.');
  const valid = entries.every(([name, value]) => /^[\w./-]{1,180}$/.test(name) && !name.split('/').some((part) => !part || part === '.' || part === '..') && typeof value === 'string');
  if (!valid) throw new HttpError(400, 'Un nom ou un contenu de fichier est invalide.');
  if (entries.reduce((sum, [, value]) => sum + Buffer.byteLength(value), 0) > 3 * 1024 * 1024) {
    throw new HttpError(413, 'Le projet dépasse la limite de 3 Mo pour une édition manuelle.');
  }
  const html = bundleFiles(files);
  if (!html) throw new HttpError(400, 'Impossible de créer l’aperçu à partir de ces fichiers.');
  const baseVersionId = req.body?.baseVersionId || null;
  const versionId = crypto.randomUUID(), now = Date.now();
  const row = await transaction(async (query) => {
    const { rows: currentRows } = await query('SELECT * FROM projects WHERE id = $1 AND user_id = $2 FOR UPDATE', [String(req.params.id), req.user.id]);
    const project = currentRows[0];
    if (!project) throw new HttpError(404, 'Projet introuvable');
    if ((project.current_version || null) !== baseVersionId) throw new HttpError(409, 'Le projet a changé depuis l’ouverture de l’éditeur. Rechargez-le avant d’enregistrer.');
    await query('INSERT INTO versions (id, project_id, html, files, prompt, model, created_at) VALUES ($1, $2, $3, $4::jsonb, $5, $6, $7)',
      [versionId, project.id, html, JSON.stringify(files), 'Édition manuelle', null, now]);
    const { rows } = await query(
      'UPDATE projects SET html = $2, files = $3::jsonb, current_version = $4, updated_at = $5 WHERE id = $1 RETURNING *',
      [project.id, html, JSON.stringify(files), versionId, now],
    );
    return rows[0];
  });
  res.json({ project: await serializeProject(row) });
}));

// Suppression
router.delete('/:id', wrap(async (req, res) => {
  await getOwnProject(req.params.id, req.user.id);
  await q('DELETE FROM projects WHERE id = $1', [req.params.id]);
  res.json({ ok: true });
}));

// Dupliquer (avec l'historique des versions)
router.post('/:id/duplicate', wrap(async (req, res) => {
  const p = await getOwnProject(req.params.id, req.user.id);
  const now = Date.now();
  const id = crypto.randomUUID();
  const { rows: vers } = await q('SELECT * FROM versions WHERE project_id = $1 ORDER BY created_at ASC', [p.id]);
  const map = new Map(vers.map((v) => [v.id, crypto.randomUUID()]));
  const messages = (p.messages || []).map((m) => (m.versionId && map.has(m.versionId) ? { ...m, versionId: map.get(m.versionId) } : m));
  const { rows } = await q(
    `INSERT INTO projects (id, user_id, name, summary, shared, html, files, current_version, messages, created_at, updated_at)
     VALUES ($1, $2, $3, $4, FALSE, $5, $6::jsonb, $7, $8::jsonb, $9, $9) RETURNING *`,
    [id, req.user.id, `${p.name} (copie)`.slice(0, 80), p.summary, p.html, JSON.stringify(p.files || {}), map.get(p.current_version) || null, JSON.stringify(messages), now],
  );
  for (const v of vers) {
    await q('INSERT INTO versions (id, project_id, html, files, prompt, model, created_at) VALUES ($1, $2, $3, $4::jsonb, $5, $6, $7)',
      [map.get(v.id), id, v.html, JSON.stringify(v.files || {}), v.prompt, v.model, v.created_at]);
  }
  res.status(201).json({ project: await serializeProject(rows[0]) });
}));

// Restaurer une version
router.post('/:id/versions/:versionId/restore', wrap(async (req, res) => {
  const p = await getOwnProject(req.params.id, req.user.id);
  const { rows: vr } = await q('SELECT * FROM versions WHERE id = $1 AND project_id = $2', [req.params.versionId, p.id]);
  const v = vr[0];
  if (!v) throw new HttpError(404, 'Version introuvable');
  const messages = [...(p.messages || []), {
    id: crypto.randomUUID(), role: 'assistant', createdAt: Date.now(),
    content: `Version du ${new Date(v.created_at).toLocaleString('fr-FR', { timeZone: 'Europe/Paris' })} restaurée.`,
    versionId: v.id, restored: true,
  }].slice(-config.maxMessages);
  const { rows } = await q(
    'UPDATE projects SET html = $2, files = $3::jsonb, current_version = $4, messages = $5::jsonb, updated_at = $6 WHERE id = $1 RETURNING *',
    [p.id, v.html, JSON.stringify(v.files && Object.keys(v.files).length ? v.files : { 'index.html': v.html }), v.id, JSON.stringify(messages), Date.now()],
  );
  res.json({ project: await serializeProject(rows[0]) });
}));

// Télécharger le HTML
router.get('/:id/download', wrap(async (req, res) => {
  const p = await getOwnProject(req.params.id, req.user.id);
  const slug = (p.name || 'app').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'app';
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${slug}.html"`);
  res.send(p.html || '');
}));

// Autorise un worker dédié à compiler le projet directement vers le navigateur.
// Le navigateur télécharge l'artefact depuis le worker afin d'éviter les limites de réponse de Vercel.
router.post('/:id/build/:platform', wrap(async (req, res) => {
  const platform = String(req.params.platform || '').toLowerCase();
  if (!['android', 'ios'].includes(platform)) throw new HttpError(400, 'Plateforme mobile inconnue.');
  const project = await getOwnProject(req.params.id, req.user.id);
  if (!project.html || !project.current_version) throw new HttpError(400, 'Générez une version complète avant la compilation.');
  if (!config.mobileBuildPlatforms.includes(platform)) {
    const message = platform === 'ios'
      ? 'La compilation iOS n’est pas configurée. Ajoutez un worker macOS équipé de Xcode.'
      : 'La compilation Android n’est pas configurée sur ce serveur.';
    throw new HttpError(503, message, 'BUILD_PLATFORM_UNAVAILABLE');
  }
  await hitLimit(`mobile-build:${req.user.id}`, 4, 3600 * 1000);
  const now = Math.floor(Date.now() / 1000);
  const token = createMobileBuildToken({
    projectId: String(project.id),
    userId: String(req.user.id),
    platform,
    jti: crypto.randomUUID(),
    digest: mobileProjectDigest(project),
    origin: String(req.get('origin') || '').replace(/\/$/, ''),
    expiresAt: now + 30 * 60,
  }, config.mobileBuildTokenSecret);
  res.setHeader('Cache-Control', 'no-store');
  res.json({ workerUrl: config.mobileBuildWorkerUrls[platform], token });
}));

router.post('/:id/github/publish', wrap(async (req, res) => {
  const project = await getOwnProject(req.params.id, req.user.id);
  if (!project.html) throw new HttpError(400, 'Générez une app avant de la publier sur GitHub.');
  await hitLimit(`github-publish:${req.user.id}`, 3, 3600 * 1000);
  const result = await publishProjectToGitHub(project, req.body || {});
  res.setHeader('Cache-Control', 'no-store');
  res.json(result);
}));

// Génération (flux NDJSON)
router.post('/:id/generate', wrap(async (req, res) => {
  const project = await getOwnProject(req.params.id, req.user.id);
  const prompt = String(req.body?.prompt || '').trim();
  if (!prompt) throw new HttpError(400, 'Le message est vide.');
  if (prompt.length > 8000) throw new HttpError(400, 'Le message est trop long (8000 caractères max).');
  const iosRequest = isNativeIosAppRequest(prompt);
  if (!iosRequest && !config.aiKey) {
    const keyName = config.aiProvider === 'nvidia' ? 'NVIDIA_API_KEY' : 'OPENROUTER_API_KEY';
    throw new HttpError(503, `La clé ${keyName} n'est pas configurée sur le serveur.`);
  }
  await hitLimit(`gen:${req.user.id}`, config.rateLimitPerHour, 3600 * 1000);
  if (!iosRequest) await refreshModels();
  const attachments = iosRequest ? { context: '', images: [], files: [] } : await prepareAttachments(req.body?.attachments);
  const requestedModel = selectedModel(req.body?.model);
  const model = !iosRequest && attachments.images.length ? modelForImages(requestedModel) : requestedModel;
  if (!iosRequest && !model) throw new AttachmentError('Le modèle disponible ne peut pas analyser les photos.');

  res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  const controller = new AbortController();
  res.on('close', () => { if (!res.writableFinished) controller.abort(); });

  const emit = (event) => { if (!res.writableEnded) res.write(`${JSON.stringify(event)}\n`); };
  if (model !== requestedModel) emit({ type: 'model', model });
  const ping = setInterval(() => emit({ type: 'ping' }), 15000);
  try {
    await runGeneration({ project, prompt, model, signal: controller.signal, emit, attachments });
  } catch (e) {
    console.error('[generate]', e);
    emit({ type: 'error', error: e.expose ? e.message : 'Erreur pendant la génération.' });
    q('UPDATE projects SET generating_until = NULL WHERE id = $1', [project.id]).catch(() => {});
  } finally {
    clearInterval(ping);
    res.end();
  }
}));

export default router;
