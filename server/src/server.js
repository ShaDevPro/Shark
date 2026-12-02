import express from 'express';
import path from 'node:path';
import { config, publicAIProviders } from './config.js';
import { getProvider, listProviders } from './providers/registry.js';
import { flush, pruneOrphanedProjects } from './db.js';
import { loadUser } from './auth.js';
import authRoutes from './routes/auth.js';
import projectRoutes from './routes/projects.js';
import publicRoutes from './routes/public.js';
import chatRoutes from './routes/chat.js';
import { refreshModels } from './models.js';
import { mobileBuildPlatforms } from './mobile-build.js';
import { nativeAndroidBuildDiagnostics } from './native-android-build.js';
import { getReferenceThumbnail, listReferenceTemplates } from './template-catalog.js';
import { getNativeAndroidTemplateThumbnail, listNativeAndroidTemplates } from './native-template-catalog.js';
import speechRoutes from './routes/speech.js';
import localRoutes from './routes/local.js';
import emulatorRoutes from './routes/emulator.js';
import { shutdownAndroidEmulator } from './emulator/manager.js';
import { closeAllLocalPreviewSessions } from './engine/preview-runtime.js';
import { attachRequestLogging, log, safeError } from './logger.js';

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', config.trustProxy);
attachRequestLogging(app);

function originAllowed(origin) {
  if (!origin) return false;
  if (config.allowedOrigins.includes('*')) return true;
  const normalized = origin.replace(/\/$/, '');
  return config.allowedOrigins.includes(normalized)
    || normalized === `http://localhost:${config.port}`
    || normalized === `http://127.0.0.1:${config.port}`;
}

app.use((req, res, next) => {
  const origin = req.get('origin');
  if (originAllowed(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
    res.setHeader('Access-Control-Expose-Headers', 'X-Request-ID');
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

// L’éditeur enregistre tous les fichiers d’un projet dans une seule requête JSON.
app.use('/api/projects/:id/files', express.json({ limit: '96mb' }));
app.use('/api/projects/:id/preview-session', express.json({ limit: '36mb' }));
app.use(express.json({ limit: '4mb' }));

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
app.get('/api/native-templates', async (_req, res, next) => {
  try { res.setHeader('Cache-Control', 'public, max-age=3600'); res.json({ templates: await listNativeAndroidTemplates() }); }
  catch (error) { next(error); }
});
app.get('/api/native-templates/:slug/thumbnail', async (req, res, next) => {
  try {
    const image = await getNativeAndroidTemplateThumbnail(req.params.slug);
    if (!image) return res.status(404).json({ error: 'Modèle introuvable.' });
    res.setHeader('Cache-Control', 'public, max-age=86400, immutable');
    res.type(image.contentType).send(image.data);
  } catch (error) { next(error); }
});
app.get('/api/config', async (req, res, next) => {
  try { await refreshModels(); } catch (error) { return next(error); }
  res.setHeader('Cache-Control', 'no-store');
  const nativeAndroidDiagnostics = nativeAndroidBuildDiagnostics();
  const { sdkPath: _localSdkPath, ...publicNativeAndroidDiagnostics } = nativeAndroidDiagnostics;
  res.json({
    models: config.models,
    defaultModel: config.defaultModel || config.models[0]?.id || null,
    allowSignup: config.allowSignup,
    aiConfigured: Boolean(config.aiKey) || (!getProvider(config.aiProvider)?.apiKeyRequired && Boolean(config.models.length)),
    aiProvider: config.aiProvider,
    aiBaseUrl: config.nodeEnv === 'production' ? '' : config.aiBaseUrl,
    providers: config.nodeEnv === 'production' ? [] : publicAIProviders(listProviders()),
    speechTranscriptionAvailable: Boolean(config.speechTranscriptionUrl && config.speechTranscriptionApiKey),
    emailConfigured: Boolean(config.frontendUrl && ((config.smtpHost && config.smtpFrom) || (config.nodeEnv !== 'production' && config.devEmailLinks))),
    mobileBuildPlatforms: mobileBuildPlatforms(),
    nativeAndroidBuildAvailable: nativeAndroidDiagnostics.available,
    nativeAndroidBuildDiagnostics: publicNativeAndroidDiagnostics,
    localConfigurationAvailable: config.nodeEnv !== 'production',
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/local', localRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/projects', emulatorRoutes);
app.use('/api/speech', speechRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api', (req, res) => res.status(404).json({ error: 'Route introuvable' }));

app.use(publicRoutes);

const publicDir = path.join(config.root, 'public');
app.use(express.static(publicDir, {
  extensions: ['html'],
  maxAge: '1h',
  setHeaders(res, filePath) {
    // Unversioned app-shell files must be revalidated after edits and deployments.
    if (/\.(?:html?|js|mjs|css|json|webmanifest)$/i.test(filePath)) res.setHeader('Cache-Control', 'no-cache');
  },
}));
app.get('*', (req, res) => {
  res.setHeader('Cache-Control', 'no-cache');
  res.sendFile(path.join(publicDir, 'index.html'));
});

// Gestionnaire d'erreurs
app.use((err, req, res, next) => {
  log('error', 'http.request.error', {
    requestId: req.requestId,
    method: req.method,
    path: req.path,
    ...(req.params?.id ? { projectId: req.params.id } : {}),
    ...safeError(err),
  });
  if (res.headersSent) return res.end();
  res.status(err.status || 500).json({ error: err.expose ? err.message : 'Erreur interne du serveur', ...(err.code ? { code: err.code } : {}) });
});

const orphanedProjectsRemoved = await pruneOrphanedProjects();
if (orphanedProjectsRemoved) log('info', 'project.orphans.pruned', { count: orphanedProjectsRemoved });

const server = app.listen(config.port, config.host, () => {
  const androidToolchain = nativeAndroidBuildDiagnostics();
  log('info', 'server.started', {
    host: config.host,
    port: config.port,
    environment: config.nodeEnv,
    appUrl: config.appUrl,
    aiProvider: config.aiProvider,
    modelCount: config.models.length,
    androidToolchain: {
      available: androidToolchain.available,
      javaMajorVersion: androidToolchain.javaMajorVersion,
      platformVersion: androidToolchain.platformVersion,
      buildToolsVersion: androidToolchain.buildToolsVersion,
      javaManaged: androidToolchain.javaManaged,
      androidSdkManaged: androidToolchain.androidSdkManaged,
      missing: androidToolchain.missing,
    },
  });
  const provider = getProvider(config.aiProvider);
  if ((provider?.apiKeyRequired && !config.aiKey) || (!provider?.apiKeyRequired && !config.models.length)) {
    log('warn', 'server.ai_configuration.incomplete', { provider: config.aiProvider, modelCount: config.models.length });
  }
});

async function shutdown() {
  log('info', 'server.stopping');
  server.close();
  closeAllLocalPreviewSessions();
  await shutdownAndroidEmulator();
  await flush();
  process.exit(0);
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
