// Stockage sur disque sans dépendance : un fichier JSON par collection,
// écritures atomiques (fichier temporaire + rename) et regroupées.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { config } from './config.js';

fs.mkdirSync(config.dataDir, { recursive: true });
fs.mkdirSync(path.join(config.dataDir, 'projects'), { recursive: true });

class Collection {
  constructor(name) {
    this.file = path.join(config.dataDir, `${name}.json`);
    this.items = new Map();
    this.timer = null;
    this.writeQueue = Promise.resolve();
    if (fs.existsSync(this.file)) {
      try {
        const data = JSON.parse(fs.readFileSync(this.file, 'utf8'));
        for (const item of data) this.items.set(item.id, item);
      } catch (e) {
        console.error(`Impossible de lire ${this.file} :`, e.message);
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
    this.timer = setTimeout(() => { this.write().catch((e) => console.error(`[stockage:${name}]`, e.message)); }, 150);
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

export async function readProject(id) {
  try {
    return JSON.parse(await fs.promises.readFile(projectFile(id), 'utf8'));
  } catch {
    return null;
  }
}

export async function writeProject(project) {
  const file = projectFile(project.id);
  const tmp = `${file}.${crypto.randomUUID()}.tmp`;
  try {
    await fs.promises.writeFile(tmp, JSON.stringify(project));
    await fs.promises.rename(tmp, file);
  } catch (e) {
    await fs.promises.rm(tmp, { force: true }).catch(() => {});
    throw e;
  }
  projectIndex.set({
    id: project.id,
    userId: project.userId,
    name: project.name,
    summary: project.summary || '',
    shared: Boolean(project.shared),
    hasCode: Boolean(project.html),
    createdAt: project.createdAt,
    updatedAt: project.updatedAt,
  });
}

export async function removeProject(id) {
  projectIndex.delete(id);
  await fs.promises.rm(projectFile(id), { force: true });
}

export async function flush() {
  await Promise.all([users, sessions, projectIndex].map((c) => c.flush()));
}
