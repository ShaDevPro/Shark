import crypto from 'node:crypto';
import { promisify } from 'node:util';
import { config } from './config.js';
import { q } from './db.js';
import { HttpError } from './errors.js';

const scrypt = promisify(crypto.scrypt);

export async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const key = await scrypt(password, salt, 64);
  return `scrypt$${salt.toString('hex')}$${key.toString('hex')}`;
}

export async function verifyPassword(password, stored) {
  const [, saltHex, keyHex] = String(stored).split('$');
  if (!saltHex || !keyHex) return false;
  const key = await scrypt(password, Buffer.from(saltHex, 'hex'), 64);
  const expected = Buffer.from(keyHex, 'hex');
  return expected.length === key.length && crypto.timingSafeEqual(expected, key);
}

export const hashToken = (t) => crypto.createHash('sha256').update(t).digest('hex');

// Jeton opaque envoyé au navigateur ; seule son empreinte est stockée en base.
export async function createSession(userId) {
  const token = crypto.randomBytes(32).toString('base64url');
  const now = Date.now();
  await q('INSERT INTO sessions (id, user_id, created_at, expires_at) VALUES ($1, $2, $3, $4)', [
    hashToken(token), userId, now, now + config.sessionDays * 86400_000,
  ]);
  if (Math.random() < 0.05) q('DELETE FROM sessions WHERE expires_at < $1', [now]).catch(() => {});
  return token;
}

function bearer(req) {
  const h = req.get('authorization') || '';
  const m = h.match(/^Bearer\s+(.+)$/i);
  return m ? m[1].trim() : null;
}

export async function destroySession(req) {
  const token = bearer(req);
  if (token) await q('DELETE FROM sessions WHERE id = $1', [hashToken(token)]);
}

export function publicUser(u) {
  return u ? { id: u.id, email: u.email, name: u.name, emailVerified: Boolean(u.email_verified), createdAt: u.created_at } : null;
}

// Middleware : attache req.user si le jeton est valide
export async function loadUser(req, res, next) {
  try {
    const token = bearer(req);
    if (token) {
      const { rows } = await q(
        `SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id
         WHERE s.id = $1 AND s.expires_at > $2 AND u.email_verified = TRUE`,
        [hashToken(token), Date.now()],
      );
      req.user = rows[0] || null;
    }
    next();
  } catch (e) { next(e); }
}

export function requireUser(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'Connexion requise' });
  next();
}

// Limiteur stocké en base (fonctionne même avec plusieurs instances serverless)
export async function hitLimit(key, max, windowMs) {
  const now = Date.now();
  const { rows } = await q(
    'SELECT count(*)::int AS n, min(created_at) AS first FROM rate_events WHERE key = $1 AND created_at > $2',
    [key, now - windowMs],
  );
  if (rows[0].n >= max) {
    const retry = Math.max(1, Math.ceil((rows[0].first + windowMs - now) / 60000));
    throw new HttpError(429, `Limite atteinte. Réessayez dans ${retry} min.`);
  }
  await q('INSERT INTO rate_events (key, created_at) VALUES ($1, $2)', [key, now]);
  if (Math.random() < 0.02) q('DELETE FROM rate_events WHERE created_at < $1', [now - 86400_000]).catch(() => {});
}
