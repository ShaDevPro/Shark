// Stockage sur disque sans dépendance : un fichier JSON par collection,
// écritures atomiques (fichier temporaire + rename) et regroupées.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { config } from './config.js';
import { log, safeError } from './logger.js';

fs.mkdirSync(config.dataDir, { recursive: true });
fs.mkdirSync(path.join(config.dataDir, 'projects'), { recursive: true });

class Collection {
  constructor(name) {
    this.name = name;
    this.file = path.join(config.dataDir, `${name}.json`);
    this.items = new Map();
    this.timer = null;
    this.writeQueue = Promise.resolve();
    if (fs.existsSync(this.file)) {
      try {
        const data = JSON.parse(fs.readFileSync(this.file, 'utf8'));
        for (const item of data) this.items.set(item.id, item);
      } catch (e) {
        log('error', 'storage.collection.load.failed', { collection: name, ...safeError(e) });
      }
    }
  }
  get(id) { return this.items.get(id) || null; }
  find(fn) { for (const v of this.items.values()) if (fn(v)) return v; return null; }
  filter(fn) { return [...this.items.values()].filter(fn); }
  set(item) { this.items.set(item.id, item); this.save(); return item; }
  delete(id) { const ok = this.items.delete(id); if (ok) this.save(); return ok; }
  save() {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => { this.write().catch((e) => log('error', 'storage.collection.write.failed', { collection: this.name, ...safeError(e) })); }, 150);
  }
  async write() {
    clearTimeout(this.timer); this.timer = null;
    const write = this.writeQueue.catch(() => {}).then(async () => {
      const tmp = `${this.file}.${crypto.randomUUID()}.tmp`;
      try {
        await fs.promises.writeFile(tmp, JSON.stringify([...this.items.values()]));
        await fs.promises.rename(tmp, this.file);
      } catch (e) {
        await fs.promises.rm(tmp, { force: true }).catch(() => {});
        throw e;
      }
    });
    this.writeQueue = write;
    return write;
  }
  async flush() {
    if (this.timer) await this.write();
    else await this.writeQueue;
  }
}

export const users = new Collection('users');
export const sessions = new Collection('sessions');

// Projets : l'index (métadonnées) en mémoire, le contenu complet dans un fichier par projet.
export const projectIndex = new Collection('projects-index');

const projectFile = (id) => path.join(config.dataDir, 'projects', `${id.replace(/[^\w-]/g, '')}.json`);
const projectQueues = new Map();
const deletedProjectIds = new Set();

async function withProjectLock(id, operation) {
  const previous = projectQueues.get(id) || Promise.resolve();
  const current = previous.catch(() => {}).then(operation);
  projectQueues.set(id, current);
  try { return await current; }
  finally { if (projectQueues.get(id) === current) projectQueues.delete(id); }
}

export function isProjectDeleted(id) {
  return deletedProjectIds.has(id);
}

export async function readProject(id) {
  try {
    return JSON.parse(await fs.promises.readFile(projectFile(id), 'utf8'));
  } catch (error) {
    if (error.code !== 'ENOENT') log('error', 'storage.project.read.failed', { projectId: id, ...safeError(error) });
    return null;
  }
}

export async function writeProject(project) {
  return withProjectLock(project.id, async () => {
    if (deletedProjectIds.has(project.id)) {
      const error = new Error('Le projet a été supprimé pendant cette opération.');
      error.code = 'PROJECT_DELETED';
      throw error;
    }
    const file = projectFile(project.id);
    const tmp = `${file}.${crypto.randomUUID()}.tmp`;
    try {
      await fs.promises.writeFile(tmp, JSON.stringify(project));
      await fs.promises.rename(tmp, file);
    } catch (e) {
      await fs.promises.rm(tmp, { force: true }).catch(() => {});
      throw e;
    }
    if (deletedProjectIds.has(project.id)) {
      await fs.promises.rm(file, { force: true });
      const error = new Error('Le projet a été supprimé pendant cette opération.');
      error.code = 'PROJECT_DELETED';
      throw error;
    }
    projectIndex.set({
      id: project.id,
      userId: project.userId,
      name: project.name,
      summary: project.summary || '',
      shared: Boolean(project.shared),
      target: project.target || 'web',
      hasCode: Boolean(project.html || Object.keys(project.files || {}).length),
      createdAt: project.createdAt,
      updatedAt: project.updatedAt,
    });
    return true;
  });
}

export async function removeProject(id) {
  deletedProjectIds.add(id);
  return withProjectLock(id, async () => {
    projectIndex.delete(id);
    const filename = path.basename(projectFile(id));
    const projectDirectory = path.dirname(projectFile(id));
    const relatedFiles = await fs.promises.readdir(projectDirectory).catch(() => []);
    await Promise.all(relatedFiles
      .filter((entry) => entry === filename || entry.startsWith(`${filename}.`))
      .map((entry) => fs.promises.rm(path.join(projectDirectory, entry), { recursive: true, force: true })));
    await projectIndex.flush();
  });
}

export async function pruneOrphanedProjects() {
  let removed = 0;
  for (const meta of projectIndex.filter((item) => item.id)) {
    if (await readProject(meta.id)) continue;
    projectIndex.delete(meta.id);
    removed++;
  }
  if (removed) await projectIndex.flush();
  return removed;
}

export async function flush() {
  await Promise.all([users, sessions, projectIndex].map((c) => c.flush()));
}
