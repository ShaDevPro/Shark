import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { config, resolveLocalAIKey, saveLocalAISettings } from '../config.js';
import { rateLimiter } from '../auth.js';
import { rememberModels } from '../models.js';
import { mobileBuildDiagnostics } from '../mobile-build.js';
import { nativeAndroidBuildDiagnostics } from '../native-android-build.js';
import { getAndroidToolchainInstallStatus, getManagedAndroidToolchainPaths, startAndroidToolchainInstall } from '../engine/android-toolchain.js';
import { discoverModels } from '../providers/models.js';
import { getProvider, normalizeBaseUrl, providerHeaders, providerUrl } from '../providers/registry.js';

const router = Router();

function isLoopbackAddress(address = '') {
  return address === '::1' || address === '127.0.0.1' || address.startsWith('::ffff:127.');
}

function isLoopbackHost(host = '') {
  try {
    const hostname = new URL(`http://${host}`).hostname.toLowerCase();
    return hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]';
  } catch { return false; }
}

function localOnly(req, res, next) {
  if (config.nodeEnv === 'production' || !isLoopbackAddress(req.socket.remoteAddress) || !isLoopbackHost(req.get('host'))) {
    return res.status(404).json({ error: 'Configuration locale indisponible.' });
  }
  const origin = req.get('origin');
  if (origin) {
    const normalized = origin.replace(/\/$/, '');
    const localOrigin = normalized === `http://localhost:${config.port}`
      || normalized === `http://127.0.0.1:${config.port}`
      || config.allowedOrigins.includes(normalized);
    if (!localOrigin) return res.status(403).json({ error: 'Origine non autorisée.' });
  }
  next();
}

router.post('/ai', localOnly, rateLimiter({
  windowMs: 60 * 1000,
  max: 8,
  key: (req) => `local-ai-setup:${req.ip}`,
}), async (req, res) => {
  const provider = String(req.body?.provider || '').trim().toLowerCase();
  const selected = getProvider(provider);
  if (!selected) return res.status(400).json({ error: 'Fournisseur IA non pris en charge.' });
  const apiKey = resolveLocalAIKey(provider, req.body?.apiKey);
  if (apiKey && (apiKey.length < 8 || apiKey.length > 512 || /[\r\n]/.test(apiKey))) return res.status(400).json({ error: 'La clé API semble invalide.' });
  if (selected.apiKeyRequired && !apiKey) return res.status(400).json({ error: 'Une clé API est requise pour ce fournisseur.' });

  try {
    const baseUrl = normalizeBaseUrl(req.body?.baseUrl || selected.baseUrl);
    const models = await discoverModels({ provider, apiKey, baseUrl, timeoutMs: 12000 });
    await saveLocalAISettings({ provider, apiKey, baseUrl });
    rememberModels(models);
    res.setHeader('Cache-Control', 'no-store');
    return res.json({ ok: true, provider, models: config.models, defaultModel: config.defaultModel });
  } catch (error) {
    const networkFailure = ['AbortError', 'TimeoutError'].includes(error.name) || /fetch failed|network|délai de connexion/i.test(error.message || '');
    const message = networkFailure
      ? 'Impossible de joindre le fournisseur IA. Vérifiez la connexion Internet puis réessayez.'
      : error.message || 'Impossible d’enregistrer la configuration locale.';
    const status = networkFailure ? 503 : error.code ? 500 : error.status === 429 ? 429 : error.status >= 500 ? 503 : 400;
    return res.status(status).json({ error: message });
  }
});

router.get('/diagnostics', localOnly, async (req, res) => {
  const diagnostics = mobileBuildDiagnostics();
  const nativeDiagnostics = nativeAndroidBuildDiagnostics();
  let storageWritable = false;
  let storageFreeBytes = null;
  const probePath = path.join(config.dataDir, `.shark-storage-check-${randomUUID()}`);
  try {
    await fs.mkdir(config.dataDir, { recursive: true });
    await fs.writeFile(probePath, '', { flag: 'wx', mode: 0o600 });
    await fs.unlink(probePath);
    storageWritable = true;
    const stats = await fs.statfs(config.dataDir);
    storageFreeBytes = Number(stats.bavail) * Number(stats.bsize);
  } catch {
    await fs.unlink(probePath).catch(() => {});
  }

  let providerReachable = false;
  const selected = getProvider(config.aiProvider);
  try {
    const response = await fetch(providerUrl(selected, config.aiBaseUrl, selected.modelsPath || 'models'), {
      headers: providerHeaders(selected, config.aiKey), signal: AbortSignal.timeout(4000),
    });
    providerReachable = response.status < 500;
  } catch { /* affiche l'échec réseau sans retarder le démarrage */ }

  res.setHeader('Cache-Control', 'no-store');
  res.json({
    nodeVersion: diagnostics.nodeVersion,
    nodeSupported: diagnostics.nodeSupported,
    javaAvailable: diagnostics.javaAvailable,
    androidSdkFound: diagnostics.androidSdkFound,
    androidPlatformFound: diagnostics.androidPlatformFound,
    androidBuildToolsFound: diagnostics.androidBuildToolsFound,
    androidBuildAvailable: diagnostics.platforms.includes('android'),
    nativeAndroidBuildAvailable: nativeDiagnostics.available,
    javaManaged: nativeDiagnostics.javaManaged,
    androidSdkManaged: nativeDiagnostics.androidSdkManaged,
    androidToolchainManaged: nativeDiagnostics.javaManaged && nativeDiagnostics.androidSdkManaged,
    toolchainLocation: getManagedAndroidToolchainPaths().root,
    storageWritable,
    storageFreeBytes,
    providerReachable,
    serverReachable: true,
  });
});

router.get('/toolchain/status', localOnly, (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const paths = getManagedAndroidToolchainPaths();
  const diagnostics = nativeAndroidBuildDiagnostics();
  res.json({
    installation: getAndroidToolchainInstallStatus(),
    managed: diagnostics.javaManaged && diagnostics.androidSdkManaged,
    ready: diagnostics.available,
    storageLocation: paths.root,
  });
});

router.get('/toolchain/install/:id', localOnly, (req, res) => {
  const status = getAndroidToolchainInstallStatus(req.params.id);
  if (!status) return res.status(404).json({ error: 'Installation locale introuvable.' });
  res.setHeader('Cache-Control', 'no-store');
  return res.json(status);
});

router.post('/toolchain/install', localOnly, rateLimiter({
  windowMs: 60 * 60 * 1000,
  max: 3,
  key: (req) => `local-toolchain-install:${req.ip}`,
}), async (req, res) => {
  try {
    const installation = startAndroidToolchainInstall({ acceptAndroidLicenses: req.body?.acceptAndroidLicenses === true });
    res.setHeader('Cache-Control', 'no-store');
    return res.status(202).json({ installation });
  } catch (error) {
    return res.status(400).json({ error: error.message || 'Impossible de démarrer l’intégration locale.' });
  }
});

export default router;
