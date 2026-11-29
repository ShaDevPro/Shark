// Accès aux projets en base
import { q } from './db.js';
import { HttpError } from './errors.js';

export async function getOwnProject(id, userId) {
  const { rows } = await q('SELECT * FROM projects WHERE id = $1 AND user_id = $2', [id, userId]);
  if (!rows[0]) throw new HttpError(404, 'Projet introuvable');
  return rows[0];
}

export async function listVersions(projectId) {
  const { rows } = await q(
    'SELECT id, prompt, model, created_at FROM versions WHERE project_id = $1 ORDER BY created_at ASC',
    [projectId],
  );
  return rows.map((v) => ({ id: v.id, prompt: v.prompt, model: v.model, createdAt: v.created_at }));
}

export async function serializeProject(p, versions) {
  return {
    id: p.id,
    name: p.name,
    summary: p.summary,
    shared: p.shared,
    html: p.html || '',
    files: p.files && Object.keys(p.files).length ? p.files : (p.html ? { 'index.html': p.html } : {}),
    currentVersion: p.current_version || null,
    versions: versions || (await listVersions(p.id)),
    messages: p.messages || [],
    generating: Boolean(p.generating_until && p.generating_until > Date.now()),
    createdAt: p.created_at,
    updatedAt: p.updated_at,
  };
}

export function metaProject(p) {
  return {
    id: p.id,
    name: p.name,
    summary: p.summary,
    shared: p.shared,
    hasCode: Boolean(p.has_code ?? p.html),
    createdAt: p.created_at,
    updatedAt: p.updated_at,
  };
}
