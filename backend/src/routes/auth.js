import { Router } from 'express';
import crypto from 'node:crypto';
import { config } from '../config.js';
import { q } from '../db.js';
import { wrap, HttpError } from '../errors.js';
import { sendVerificationEmail } from '../email.js';
import {
  hashPassword, verifyPassword, hashToken, createSession, destroySession,
  publicUser, requireUser, hitLimit,
} from '../auth.js';

const router = Router();
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const authLimit = (req) => hitLimit(`auth:${req.ip}`, 20, 15 * 60 * 1000);

router.get('/me', (req, res) => res.json({ user: publicUser(req.user) }));

router.post('/signup', wrap(async (req, res) => {
  if (!config.allowSignup) throw new HttpError(403, 'Les inscriptions sont fermées sur cette instance.');
  await authLimit(req);
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  const name = String(req.body?.name || '').trim().slice(0, 60) || email.split('@')[0];
  if (!EMAIL_RE.test(email) || email.length > 200) throw new HttpError(400, 'Adresse e-mail invalide.');
  if (password.length < 8) throw new HttpError(400, 'Le mot de passe doit contenir au moins 8 caractères.');
  if (password.length > 200) throw new HttpError(400, 'Mot de passe trop long.');

  const exists = await q('SELECT 1 FROM users WHERE email = $1', [email]);
  if (exists.rowCount) throw new HttpError(409, 'Un compte existe déjà avec cette adresse.');

  const rawToken = crypto.randomBytes(32).toString('base64url');
  const delivery = await sendVerificationEmail({ email, name, token: rawToken });
  await q(
    `INSERT INTO users (id, email, name, password_hash, email_verified, verification_token_hash, verification_expires_at, created_at)
     VALUES ($1, $2, $3, $4, FALSE, $5, $6, $7)`,
    [crypto.randomUUID(), email, name, await hashPassword(password), hashToken(rawToken), Date.now() + 24 * 60 * 60 * 1000, Date.now()],
  );
  res.status(201).json({ ok: true, verificationRequired: true, email, developmentUrl: delivery.developmentUrl });
}));

router.post('/verify-email', wrap(async (req, res) => {
  const rawToken = String(req.body?.token || '');
  if (rawToken.length < 32 || rawToken.length > 200) throw new HttpError(400, 'Lien de vérification invalide ou expiré.');
  const { rows } = await q(
    `UPDATE users SET email_verified = TRUE, verification_token_hash = NULL, verification_expires_at = NULL
     WHERE verification_token_hash = $1 AND verification_expires_at > $2 RETURNING email`,
    [hashToken(rawToken), Date.now()],
  );
  if (!rows[0]) throw new HttpError(400, 'Lien de vérification invalide ou expiré.');
  res.json({ ok: true, email: rows[0].email });
}));

router.post('/resend-verification', wrap(async (req, res) => {
  await authLimit(req);
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (!EMAIL_RE.test(email) || email.length > 200) throw new HttpError(400, 'Adresse e-mail invalide.');
  const { rows } = await q('SELECT id, name FROM users WHERE email = $1 AND email_verified = FALSE', [email]);
  if (!rows[0]) return res.json({ ok: true });
  const rawToken = crypto.randomBytes(32).toString('base64url');
  const delivery = await sendVerificationEmail({ email, name: rows[0].name, token: rawToken });
  await q('UPDATE users SET verification_token_hash = $2, verification_expires_at = $3 WHERE id = $1',
    [rows[0].id, hashToken(rawToken), Date.now() + 24 * 60 * 60 * 1000]);
  res.json({ ok: true, developmentUrl: delivery.developmentUrl });
}));

router.post('/login', wrap(async (req, res) => {
  await authLimit(req);
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  const { rows } = await q('SELECT * FROM users WHERE email = $1', [email]);
  const user = rows[0];
  if (!user || !(await verifyPassword(password, user.password_hash))) {
    throw new HttpError(401, 'E-mail ou mot de passe incorrect.');
  }
  if (!user.email_verified) throw new HttpError(403, 'Veuillez confirmer votre adresse e-mail avant de vous connecter.', 'EMAIL_NOT_VERIFIED');
  const token = await createSession(user.id);
  res.json({ user: publicUser(user), token });
}));

router.post('/logout', wrap(async (req, res) => {
  await destroySession(req);
  res.json({ ok: true });
}));

router.patch('/me', requireUser, wrap(async (req, res) => {
  const { name, currentPassword, newPassword } = req.body || {};
  const user = req.user;
  let newName = user.name;
  let hash = user.password_hash;
  if (typeof name === 'string' && name.trim()) newName = name.trim().slice(0, 60);
  if (newPassword) {
    if (!(await verifyPassword(String(currentPassword || ''), user.password_hash))) {
      throw new HttpError(400, 'Mot de passe actuel incorrect.');
    }
    if (String(newPassword).length < 8) throw new HttpError(400, 'Le nouveau mot de passe doit contenir au moins 8 caractères.');
    hash = await hashPassword(String(newPassword));
  }
  const { rows } = await q('UPDATE users SET name = $2, password_hash = $3 WHERE id = $1 RETURNING *', [user.id, newName, hash]);
  res.json({ user: publicUser(rows[0]) });
}));

router.delete('/me', requireUser, wrap(async (req, res) => {
  if (!(await verifyPassword(String(req.body?.password || ''), req.user.password_hash))) {
    throw new HttpError(400, 'Mot de passe incorrect.');
  }
  await q('DELETE FROM users WHERE id = $1', [req.user.id]); // supprime sessions, projets, versions (CASCADE)
  res.json({ ok: true });
}));

export default router;
