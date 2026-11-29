import { Router } from 'express';
import crypto from 'node:crypto';
import { config } from '../config.js';
import { users, sessions, projectIndex, removeProject } from '../db.js';
import { sendVerificationEmail } from '../email.js';
import {
  hashPassword, verifyPassword, hashToken, createSession, destroySession,
  publicUser, rateLimiter, requireUser,
} from '../auth.js';

const router = Router();
const authLimiter = rateLimiter({ windowMs: 15 * 60 * 1000, max: 20, key: (req) => `auth:${req.ip}` });

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

router.get('/me', (req, res) => res.json({ user: publicUser(req.user) }));

router.post('/signup', authLimiter, async (req, res) => {
  if (!config.allowSignup) return res.status(403).json({ error: 'Les inscriptions sont fermées sur cette instance.' });
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  const name = String(req.body?.name || '').trim().slice(0, 60) || email.split('@')[0];
  if (!EMAIL_RE.test(email)) return res.status(400).json({ error: 'Adresse e-mail invalide.' });
  if (password.length < 8) return res.status(400).json({ error: 'Le mot de passe doit contenir au moins 8 caractères.' });
  if (password.length > 200) return res.status(400).json({ error: 'Mot de passe trop long.' });
  if (users.find((u) => u.email === email)) return res.status(409).json({ error: 'Un compte existe déjà avec cette adresse.' });

  const rawToken = crypto.randomBytes(32).toString('base64url');
  const delivery = await sendVerificationEmail({ email, name, token: rawToken });
  const user = users.set({
    id: crypto.randomUUID(),
    email,
    name,
    passwordHash: await hashPassword(password),
    emailVerified: false,
    verificationTokenHash: hashToken(rawToken),
    verificationExpiresAt: Date.now() + 24 * 60 * 60 * 1000,
    createdAt: Date.now(),
  });
  res.status(201).json({ ok: true, verificationRequired: true, email, developmentUrl: delivery.developmentUrl });
});

router.post('/login', authLimiter, async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  const user = users.find((u) => u.email === email);
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return res.status(401).json({ error: 'E-mail ou mot de passe incorrect.' });
  }
  if (user.emailVerified !== true) {
    return res.status(403).json({ error: 'Veuillez confirmer votre adresse e-mail avant de vous connecter.', code: 'EMAIL_NOT_VERIFIED' });
  }
  const token = createSession(res, user.id);
  res.json({ user: publicUser(user), token });
});

router.post('/verify-email', async (req, res) => {
  const rawToken = String(req.body?.token || '');
  if (rawToken.length < 32 || rawToken.length > 200) return res.status(400).json({ error: 'Lien de vérification invalide ou expiré.' });
  const user = users.find((u) => u.verificationTokenHash === hashToken(rawToken));
  if (!user || !user.verificationExpiresAt || user.verificationExpiresAt <= Date.now()) {
    return res.status(400).json({ error: 'Lien de vérification invalide ou expiré.' });
  }
  user.emailVerified = true;
  user.verificationTokenHash = null;
  user.verificationExpiresAt = null;
  users.set(user);
  res.json({ ok: true, email: user.email });
});

router.post('/resend-verification', authLimiter, async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (!EMAIL_RE.test(email)) return res.status(400).json({ error: 'Adresse e-mail invalide.' });
  const user = users.find((u) => u.email === email && u.emailVerified !== true);
  if (!user) return res.json({ ok: true });
  const rawToken = crypto.randomBytes(32).toString('base64url');
  const delivery = await sendVerificationEmail({ email, name: user.name, token: rawToken });
  user.verificationTokenHash = hashToken(rawToken);
  user.verificationExpiresAt = Date.now() + 24 * 60 * 60 * 1000;
  users.set(user);
  res.json({ ok: true, developmentUrl: delivery.developmentUrl });
});

router.post('/logout', (req, res) => {
  destroySession(req, res);
  res.json({ ok: true });
});

router.patch('/me', requireUser, async (req, res) => {
  const { name, currentPassword, newPassword } = req.body || {};
  const user = req.user;
  if (typeof name === 'string' && name.trim()) user.name = name.trim().slice(0, 60);
  if (newPassword) {
    if (!(await verifyPassword(String(currentPassword || ''), user.passwordHash))) {
      return res.status(400).json({ error: 'Mot de passe actuel incorrect.' });
    }
    if (String(newPassword).length < 8) return res.status(400).json({ error: 'Le nouveau mot de passe doit contenir au moins 8 caractères.' });
    user.passwordHash = await hashPassword(String(newPassword));
  }
  users.set(user);
  res.json({ user: publicUser(user) });
});

router.delete('/me', requireUser, async (req, res) => {
  if (!(await verifyPassword(String(req.body?.password || ''), req.user.passwordHash))) {
    return res.status(400).json({ error: 'Mot de passe incorrect.' });
  }
  for (const project of projectIndex.filter((p) => p.userId === req.user.id)) await removeProject(project.id);
  for (const session of sessions.filter((s) => s.userId === req.user.id)) sessions.delete(session.id);
  users.delete(req.user.id);
  res.json({ ok: true });
});

export default router;
