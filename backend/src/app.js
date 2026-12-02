import express from 'express';
import { config } from './config.js';
import { ensureSchema } from './db.js';
import { loadUser } from './auth.js';
import authRoutes from './routes/auth.js';
import projectRoutes from './routes/projects.js';
import publicRoutes from './routes/public.js';
import chatRoutes from './routes/chat.js';
import { refreshModels } from './models.js';
import { wrap } from './errors.js';
import { getReferenceThumbnail, listReferenceTemplates } from './template-catalog.js';
import speechRoutes from './routes/speech.js';

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', true);

// En-têtes de sécurité de base
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// CORS : le frontend est hébergé sur un autre domaine. L'authentification passe par
// un jeton « Bearer » (pas de cookie), donc aucune requête ne peut agir à l'insu de l'utilisateur.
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

app.use(express.json({ limit: '4mb' }));

app.get('/', (req, res) => res.json({ name: `${config.appName} API`, ok: true, docs: '/api/config' }));
app.get('/api/health', (req, res) => res.json({ ok: true }));
app.get('/api/templates', async (req, res, next) => {
  try { res.setHeader('Cache-Control', 'public, max-age=3600'); res.json({ templates: await listReferenceTemplates() }); }
  catch (error) { next(error); }
});
app.get('/api/templates/:slug/thumbnail', async (req, res, next) => {
  try {
    const image = await getReferenceThumbnail(req.params.slug);
    if (!image) return res.status(404).json({ error: 'Modèle introuvable.' });
    res.setHeader('Cache-Control', 'public, max-age=86400, immutable');
    res.type(image.contentType).send(image.data);
  } catch (error) { next(error); }
});

// Toutes les autres routes ont besoin de la base
app.use(async (req, res, next) => {
  try { await ensureSchema(); next(); } catch (e) { next(e); }
});

app.get('/api/config', wrap(async (req, res) => {
  await refreshModels();
  res.json({
    appName: config.appName,
    models: config.models,
    defaultModel: config.defaultModel || config.models[0]?.id || null,
    allowSignup: config.allowSignup,
    aiConfigured: Boolean(config.aiKey),
    aiProvider: config.aiProvider,
    speechTranscriptionAvailable: Boolean(config.speechTranscriptionUrl && config.speechTranscriptionApiKey),
    emailConfigured: Boolean(config.frontendUrl && ((config.smtpHost && config.smtpFrom) || (config.nodeEnv !== 'production' && config.devEmailLinks))),
    publicUrl: config.publicUrl,
    mobileBuildPlatforms: config.mobileBuildPlatforms,
  });
}));

app.use(loadUser);
app.use('/api/auth', authRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/speech', speechRoutes);
app.use('/api/projects', projectRoutes);
app.use(publicRoutes);
app.use((req, res) => res.status(404).json({ error: 'Route introuvable' }));

// Gestionnaire d'erreurs
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Requête invalide.' });
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Requête trop volumineuse.' });
  if (!err.expose) console.error(err);
  if (res.headersSent) return res.end();
  res.status(err.status || 500).json({ error: err.expose ? err.message : 'Erreur interne du serveur', ...(err.code ? { code: err.code } : {}) });
});

export default app;
