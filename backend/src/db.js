import pg from 'pg';
import { config } from './config.js';
import { HttpError } from './errors.js';

// Les BIGINT (horodatages en ms) sont renvoyés en nombres JS
pg.types.setTypeParser(20, (v) => (v === null ? null : Number(v)));

let pool = null;

function getPool() {
  if (!config.databaseUrl) {
    throw new HttpError(503, "La base de données n'est pas configurée sur le serveur (DATABASE_URL).");
  }
  if (!pool) {
    let connectionString = config.databaseUrl;
    let ssl;
    if (config.databaseSsl === 'no-verify') {
      connectionString = connectionString.replace(/([?&])sslmode=[^&]*&?/, '$1').replace(/[?&]$/, '');
      ssl = { rejectUnauthorized: false };
    }
    pool = new pg.Pool({
      connectionString,
      ssl,
      max: 3, // environnement serverless : peu de connexions par instance
      idleTimeoutMillis: 10_000,
      connectionTimeoutMillis: 10_000,
    });
    pool.on('error', (e) => console.error('[db]', e.message));
  }
  return pool;
}

export function q(text, params) {
  return getPool().query(text, params);
}

export async function transaction(run) {
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    const result = await run((text, params) => client.query(text, params));
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally { client.release(); }
}

export const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id            TEXT PRIMARY KEY,
  email         TEXT NOT NULL UNIQUE,
  name          TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  email_verified BOOLEAN NOT NULL DEFAULT FALSE,
  verification_token_hash TEXT,
  verification_expires_at BIGINT,
  created_at    BIGINT NOT NULL
);
ALTER TABLE users ADD COLUMN IF NOT EXISTS email_verified BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS verification_token_hash TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS verification_expires_at BIGINT;

CREATE TABLE IF NOT EXISTS sessions (
  id         TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at BIGINT NOT NULL,
  expires_at BIGINT NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_user_idx ON sessions(user_id);

CREATE TABLE IF NOT EXISTS projects (
  id               TEXT PRIMARY KEY,
  user_id          TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name             TEXT NOT NULL,
  summary          TEXT NOT NULL DEFAULT '',
  shared           BOOLEAN NOT NULL DEFAULT FALSE,
  html             TEXT NOT NULL DEFAULT '',
  files            JSONB NOT NULL DEFAULT '{}'::jsonb,
  current_version  TEXT,
  messages         JSONB NOT NULL DEFAULT '[]'::jsonb,
  generating_until BIGINT,
  created_at       BIGINT NOT NULL,
  updated_at       BIGINT NOT NULL
);
ALTER TABLE projects ADD COLUMN IF NOT EXISTS files JSONB NOT NULL DEFAULT '{}'::jsonb;
CREATE INDEX IF NOT EXISTS projects_user_idx ON projects(user_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS versions (
  id         TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  html       TEXT NOT NULL,
  files      JSONB NOT NULL DEFAULT '{}'::jsonb,
  prompt     TEXT NOT NULL DEFAULT '',
  model      TEXT,
  created_at BIGINT NOT NULL
);
ALTER TABLE versions ADD COLUMN IF NOT EXISTS files JSONB NOT NULL DEFAULT '{}'::jsonb;
CREATE INDEX IF NOT EXISTS versions_project_idx ON versions(project_id, created_at DESC);

CREATE TABLE IF NOT EXISTS rate_events (
  key        TEXT NOT NULL,
  created_at BIGINT NOT NULL
);
CREATE INDEX IF NOT EXISTS rate_events_idx ON rate_events(key, created_at);
`;

let ready = null;

// Crée les tables au premier appel (idempotent), une seule fois par instance
export function ensureSchema() {
  if (!ready) {
    ready = q(SCHEMA).catch((e) => {
      ready = null;
      if (e.expose) throw e;
      console.error('[db] migration', e.message);
      throw new HttpError(503, 'Impossible de se connecter à la base de données.');
    });
  }
  return ready;
}
