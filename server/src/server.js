import express from 'express';
import path from 'node:path';
import { config } from './config.js';
import { flush } from './db.js';
import { loadUser } from './auth.js';
import authRoutes from './routes/auth.js';
import projectRoutes from './routes/projects.js';
import publicRoutes from './routes/public.js';
import chatRoutes from './routes/chat.js';
import { refreshModels } from './models.js';
import { mobileBuildPlatforms } from './mobile-build.js';

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', config.trustProxy);

function originAllowed(origin) {
  if (!origin) return false;
  if (config.allowedOrigins.includes('*')) return true;
  return config.allowedOrigins.includes(origin.replace(/\/$/, ''));
}

app.use((req, res, next) => {
  const origin = req.get('origin');
  if (originAllowed(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
    res.setHeader('Access-Control-Max-Age', '86400');
  }
  if (req.method === 'OPTIONS') return res.status(originAllowed(origin) ? 204 : 403).end();
  next();
});

// En-têtes de sécurité de base
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

app.use(express.json({ limit: '4mb' }));

// Les appels cross-origin doivent provenir d'une origine explicitement autorisée.
app.use('/api', (req, res, next) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const origin = req.get('origin');
  if (origin) {
    try {
      if (!originAllowed(origin)) return res.status(403).json({ error: 'Origine non autorisée' });
    } catch {
      return res.status(403).json({ error: 'Origine non autorisée' });
    }
  }
  next();
});

app.use(loadUser);

app.get('/api/health', (req, res) => res.json({ ok: true }));
app.get('/api/config', async (req, res, next) => {
  try { await refreshModels(); } catch (error) { return next(error); }
  res.json({
    models: config.models,
    defaultModel: config.defaultModel || config.models[0]?.id || null,
    allowSignup: config.allowSignup,
    aiConfigured: Boolean(config.aiKey),
    aiProvider: config.aiProvider,
    emailConfigured: Boolean(config.frontendUrl && ((config.smtpHost && config.smtpFrom) || (config.nodeEnv !== 'production' && config.devEmailLinks))),
    mobileBuildPlatforms: mobileBuildPlatforms(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api', (req, res) => res.status(404).json({ error: 'Route introuvable' }));

app.use(publicRoutes);

const publicDir = path.join(config.root, 'public');
app.use(express.static(publicDir, { extensions: ['html'], maxAge: '1h' }));
app.get('*', (req, res) => res.sendFile(path.join(publicDir, 'index.html')));

// Gestionnaire d'erreurs
app.use((err, req, res, next) => {
  if (!err.expose) console.error(err);
  if (res.headersSent) return res.end();
  res.status(err.status || 500).json({ error: err.expose ? err.message : 'Erreur interne du serveur', ...(err.code ? { code: err.code } : {}) });
});

const server = app.listen(config.port, config.host, () => {
  console.log(`\n  Shark tourne sur ${config.appUrl}`);
  if (!config.aiKey) console.warn(`  ⚠  Clé ${config.aiProvider === 'nvidia' ? 'NVIDIA_API_KEY' : 'OPENROUTER_API_KEY'} manquante : la génération est désactivée.\n`);
});

async function shutdown() {
  console.log('\n  Arrêt en cours…');
  server.close();
  await flush();
  process.exit(0);
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
