import crypto from 'node:crypto';
import { promisify } from 'node:util';
import { config } from './config.js';
import { users, sessions } from './db.js';

const scrypt = promisify(crypto.scrypt);
const COOKIE = 'atelier_sid';

export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; this.expose = true; }
}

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

export function createSession(res, userId) {
  const token = crypto.randomBytes(32).toString('base64url');
  const maxAge = config.sessionDays * 24 * 3600 * 1000;
  sessions.set({ id: hashToken(token), userId, createdAt: Date.now(), expiresAt: Date.now() + maxAge });
  res.setHeader('Set-Cookie', serializeCookie(COOKIE, token, maxAge));
  return token;
}

export function destroySession(req, res) {
  const token = bearer(req) || readCookie(req, COOKIE);
  if (token) sessions.delete(hashToken(token));
  res.setHeader('Set-Cookie', serializeCookie(COOKIE, '', 0));
}

function bearer(req) {
  const match = String(req.headers.authorization || '').match(/^Bearer\s+(.+)$/i);
  return match?.[1] || null;
}

function serializeCookie(name, value, maxAgeMs) {
  const parts = [`${name}=${value}`, 'Path=/', 'HttpOnly', 'SameSite=Lax', `Max-Age=${Math.floor(maxAgeMs / 1000)}`];
  if (config.secureCookies) parts.push('Secure');
  return parts.join('; ');
}

function readCookie(req, name) {
  const header = req.headers.cookie || '';
  for (const part of header.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return decodeURIComponent(v.join('='));
  }
  return null;
}

export function publicUser(u) {
  return u ? { id: u.id, email: u.email, name: u.name, emailVerified: u.emailVerified === true, createdAt: u.createdAt } : null;
}

// Middleware : attache req.user si la session est valide
export function loadUser(req, res, next) {
  const token = bearer(req) || readCookie(req, COOKIE);
  if (token) {
    const s = sessions.get(hashToken(token));
    if (s && s.expiresAt > Date.now()) {
      const user = users.get(s.userId);
      req.user = user?.emailVerified === true ? user : null;
    }
    else if (s) sessions.delete(s.id);
  }
  next();
}

export function requireUser(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'Connexion requise' });
  next();
}

// Nettoyage périodique des sessions expirées
setInterval(() => {
  const now = Date.now();
  for (const s of sessions.filter((x) => x.expiresAt < now)) sessions.delete(s.id);
}, 3600 * 1000).unref();

// Limiteur simple en mémoire (fenêtre glissante)
export function rateLimiter({ windowMs, max, key }) {
  const hits = new Map();
  setInterval(() => {
    const cutoff = Date.now() - windowMs;
    for (const [k, list] of hits) {
      const kept = list.filter((t) => t > cutoff);
      kept.length ? hits.set(k, kept) : hits.delete(k);
    }
  }, 60 * 1000).unref();
  return (req, res, next) => {
    const k = key(req);
    const now = Date.now();
    const list = (hits.get(k) || []).filter((t) => t > now - windowMs);
    if (list.length >= max) {
      const retry = Math.ceil((list[0] + windowMs - now) / 60000);
      return res.status(429).json({ error: `Limite atteinte. Réessayez dans ${retry} min.` });
    }
    list.push(now);
    hits.set(k, list);
    next();
  };
}
