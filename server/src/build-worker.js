import express from 'express';
import './config.js';
import { buildMobileArtifact, mobileBuildPlatforms } from './mobile-build.js';
import { mobileProjectDigest, verifyMobileBuildToken } from './mobile-build-token.js';

const app = express();
app.disable('x-powered-by');
const usedTickets = new Map();

const allowedOrigins = (process.env.BUILD_WORKER_ALLOWED_ORIGINS || 'http://localhost:3000,http://127.0.0.1:3000')
  .split(',').map((value) => value.trim().replace(/\/$/, '')).filter(Boolean);

app.use((req, res, next) => {
  const origin = String(req.get('origin') || '').replace(/\/$/, '');
  if (origin && allowedOrigins.includes('*')) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Expose-Headers', 'Content-Disposition');
  } else if (origin && allowedOrigins.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Expose-Headers', 'Content-Disposition');
  }
  if (req.method === 'OPTIONS') {
    if (origin && !allowedOrigins.includes('*') && !allowedOrigins.includes(origin)) return res.status(403).end();
    return res.status(204).end();
  }
  if (origin && !allowedOrigins.includes('*') && !allowedOrigins.includes(origin)) return res.status(403).json({ error: 'Origine non autorisée.' });
  next();
});

app.get('/health', (req, res) => res.json({ ok: true }));

app.post('/build/:platform', (req, res, next) => {
  const secret = process.env.MOBILE_BUILD_TOKEN_SECRET || '';
  const authorization = String(req.get('authorization') || '');
  const token = authorization.match(/^Bearer\s+(.+)$/i)?.[1] || '';
  const claims = verifyMobileBuildToken(token, secret);
  if (!claims) return res.status(401).json({ error: 'Autorisation de compilation invalide ou expirée.' });
  const platform = String(req.params.platform || '').toLowerCase();
  if (claims.platform !== platform) return res.status(403).json({ error: 'Cette autorisation ne permet pas cette plateforme.' });
  const origin = String(req.get('origin') || '').replace(/\/$/, '');
  if (claims.origin && claims.origin !== origin) return res.status(403).json({ error: 'Cette autorisation ne correspond pas à cette origine.' });
  if (usedTickets.has(claims.jti)) return res.status(409).json({ error: 'Ce ticket de compilation a déjà été utilisé.' });
  usedTickets.set(claims.jti, claims.expiresAt);
  for (const [id, expiresAt] of usedTickets) if (expiresAt <= Math.floor(Date.now() / 1000)) usedTickets.delete(id);
  req.buildClaims = claims;
  next();
}, express.json({ limit: '32mb' }), async (req, res) => {
  const claims = req.buildClaims;
  const platform = String(req.params.platform || '').toLowerCase();
  const project = req.body?.project;
  if (!project || String(project.id || '') !== claims.projectId || mobileProjectDigest(project) !== claims.digest) {
    return res.status(403).json({ error: 'Le contenu du projet ne correspond pas à la demande autorisée.' });
  }
  if (!mobileBuildPlatforms().includes(platform)) return res.status(503).json({ error: `Ce worker ne peut pas compiler ${platform}.` });

  try {
    const artifact = await buildMobileArtifact(project, platform);
    res.setHeader('Content-Type', artifact.contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${artifact.filename}"`);
    res.setHeader('Content-Length', artifact.buffer.length);
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.send(artifact.buffer);
  } catch (error) {
    const status = error.status || 500;
    res.status(status).json({ error: error.expose ? error.message : 'La compilation a échoué sur le worker.' });
  }
});

const port = Number(process.env.BUILD_WORKER_PORT || 3010);
const host = process.env.BUILD_WORKER_HOST || '0.0.0.0';
const server = app.listen(port, host, () => {
  const platforms = mobileBuildPlatforms();
  console.log(`Worker de compilation Shark : http://${host}:${port} (${platforms.length ? platforms.join(', ') : 'aucune plateforme disponible'})`);
  if (!process.env.MOBILE_BUILD_TOKEN_SECRET || Buffer.byteLength(process.env.MOBILE_BUILD_TOKEN_SECRET) < 32) {
    console.warn('MOBILE_BUILD_TOKEN_SECRET doit contenir au moins 32 octets.');
  }
});

function shutdown() {
  server.close(() => process.exit(0));
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
