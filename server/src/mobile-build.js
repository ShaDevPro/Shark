import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createAndroidBuildEnvironment, findAndroidSdkPath, inspectAndroidToolchain } from './engine/android-toolchain.js';
import { projectFilenameSlug } from './engine/branding.js';

const capacitorVersion = '8.6.3';
const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const configuredBuildConcurrency = Number(process.env.MOBILE_BUILD_CONCURRENCY || 1);
const buildConcurrency = Number.isFinite(configuredBuildConcurrency) ? Math.max(1, Math.min(4, configuredBuildConcurrency)) : 1;
const buildDeadlineMs = Number(process.env.MOBILE_BUILD_TIMEOUT_MS || 25 * 60 * 1000);
const maxQueuedBuilds = 8;
let activeBuilds = 0;
const buildQueue = [];
const dependencyInstallations = new Map();

function abortedBuildError() {
  const error = new Error('La compilation a été annulée car le projet a été supprimé.');
  error.name = 'AbortError';
  error.code = 'PROJECT_DELETED';
  return error;
}

function throwIfAborted(signal) {
  if (signal?.aborted) throw abortedBuildError();
}

function raceWithAbort(promise, signal) {
  if (!signal) return promise;
  if (signal.aborted) return Promise.reject(abortedBuildError());
  return new Promise((resolve, reject) => {
    const onAbort = () => reject(abortedBuildError());
    signal.addEventListener('abort', onAbort, { once: true });
    promise.then(resolve, reject).finally(() => signal.removeEventListener('abort', onAbort));
  });
}

function killProcessTree(child) {
  if (!child?.pid) return;
  if (process.platform === 'win32') {
    const killer = spawn('taskkill.exe', ['/PID', String(child.pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore' });
    killer.on('error', () => child.kill('SIGKILL'));
    killer.on('close', (code) => { if (code !== 0) child.kill('SIGKILL'); });
  } else {
    try { process.kill(-child.pid, 'SIGKILL'); } catch { child.kill('SIGKILL'); }
  }
}

function safeSlug(value) {
  const slug = String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')
    .slice(0, 24) || 'app';
  return /^\d/.test(slug) ? `app${slug}` : slug;
}

function androidSdkPath() {
  return findAndroidSdkPath();
}

function commandAvailable(command, args) {
  return spawnSync(command, args, { windowsHide: true, timeout: 3000, stdio: 'ignore' }).status === 0;
}

export function mobileBuildPlatforms() {
  return mobileBuildDiagnostics().platforms;
}

export function mobileBuildDiagnostics() {
  const nodeVersion = process.versions.node;
  const nodeSupported = Number(nodeVersion.split('.')[0]) >= 22;
  const toolchain = inspectAndroidToolchain();
  const sdk = toolchain.androidSdkPath;
  const hasPlatform = toolchain.androidPlatformFound;
  const hasBuildTools = toolchain.androidBuildToolsFound;
  const javaAvailable = toolchain.javaAvailable;
  const platforms = [];
  if (nodeSupported && sdk && hasPlatform && hasBuildTools && javaAvailable) platforms.push('android');
  if (process.platform === 'darwin' && commandAvailable('xcodebuild', ['-version'])) platforms.push('ios');
  return { nodeVersion, nodeSupported, javaAvailable, androidSdkFound: Boolean(sdk), androidPlatformFound: hasPlatform, androidBuildToolsFound: hasBuildTools, platforms };
}

function relativeFilePath(rawPath) {
  const value = String(rawPath || '').replace(/\\/g, '/');
  if (!value || value.startsWith('/') || value.length > 180) return '';
  const parts = value.split('/');
  const name = parts.at(-1)?.toLowerCase();
  if (parts.some((part) => !part || part === '.' || part === '..') || !/^[\w./-]+$/.test(value)
    || name === '.env' || (name?.startsWith('.env.') && name !== '.env.example')) return '';
  return value;
}

function storedFileBytes(content) {
  if (Buffer.isBuffer(content) || content instanceof Uint8Array) return content;
  const match = typeof content === 'string' ? content.match(/^data:[^,]*;base64,([\s\S]*)$/i) : null;
  return match ? Buffer.from(match[1], 'base64') : String(content);
}

function run(command, args, { cwd, env, step, timeoutMs = 10 * 60 * 1000, onProgress, progress = 0, completedProgress = progress, signal }) {
  return new Promise((resolve, reject) => {
    onProgress?.({ stage: step, progress });
    const child = process.platform === 'win32'
      ? spawn(process.env.ComSpec || 'cmd.exe', ['/d', '/s', '/c', [command, ...args].join(' ')], { cwd, env, windowsHide: true })
      : spawn(command, args, { cwd, env, windowsHide: true });
    let output = '';
    let timedOut = false;
    let aborted = false;
    let settled = false;
    const cleanup = () => {
      clearTimeout(timer);
      signal?.removeEventListener('abort', onAbort);
    };
    const onAbort = () => { aborted = true; killProcessTree(child); };
    const collect = (chunk) => { output = (output + chunk.toString()).slice(-12000); };
    child.stdout.on('data', collect);
    child.stderr.on('data', collect);
    const timer = setTimeout(() => {
      timedOut = true;
      killProcessTree(child);
    }, timeoutMs);
    signal?.addEventListener('abort', onAbort, { once: true });
    if (signal?.aborted) onAbort();
    child.once('error', (error) => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new Error(`${step}: ${error.message}`));
    });
    child.once('close', (code) => {
      if (settled) return;
      settled = true;
      cleanup();
      if (aborted || signal?.aborted) return reject(abortedBuildError());
      if (timedOut) {
        const tail = output.trim().split(/\r?\n/).slice(-14).join('\n');
        return reject(new Error(`${step} a dépassé le délai maximal de ${Math.ceil(timeoutMs / 60000)} minutes.${tail ? `\n${tail}` : ''}`));
      }
      if (code === 0) {
        onProgress?.({ stage: step, progress: completedProgress });
        return resolve(output);
      }
      const tail = output.trim().split(/\r?\n/).slice(-14).join('\n');
      reject(new Error(`${step} (code ${code}).${tail ? `\n${tail}` : ''}`));
    });
  });
}

function capacitorManifest(platform) {
  const dependencies = { '@capacitor/core': capacitorVersion };
  if (platform === 'android') dependencies['@capacitor/android'] = capacitorVersion;
  if (platform === 'ios') dependencies['@capacitor/ios'] = capacitorVersion;
  return {
    name: 'shark-mobile-build-cache', version: '1.0.0', private: true,
    dependencies, devDependencies: { '@capacitor/cli': capacitorVersion },
  };
}

function capacitorCacheDirectory(platform) {
  const dataDir = path.resolve(projectRoot, process.env.DATA_DIR || 'data');
  const runtime = `${process.platform}-${process.arch}-node${process.versions.node.split('.')[0]}`;
  return path.join(dataDir, 'mobile-build-cache', `${runtime}-${platform}-capacitor-${capacitorVersion}`);
}

async function capacitorCacheIsReady(cacheDir, manifest) {
  try {
    await fs.access(path.join(cacheDir, 'package-lock.json'));
    for (const [name, version] of Object.entries({ ...manifest.dependencies, ...manifest.devDependencies })) {
      const installed = JSON.parse(await fs.readFile(path.join(cacheDir, 'node_modules', name, 'package.json'), 'utf8'));
      if (installed.version !== version) return false;
    }
    return true;
  } catch { return false; }
}

async function ensureCapacitorCache(platform, { env, onProgress, timeoutMs }) {
  const cacheDir = capacitorCacheDirectory(platform);
  const manifest = capacitorManifest(platform);
  const cacheKey = `${cacheDir}:${capacitorVersion}`;
  let installation = dependencyInstallations.get(cacheKey);
  if (!installation) {
    installation = (async () => {
      await fs.mkdir(cacheDir, { recursive: true });
      if (await capacitorCacheIsReady(cacheDir, manifest)) {
        onProgress({ stage: 'Réutilisation des dépendances locales…', progress: 12 });
        onProgress({ stage: 'Réutilisation des dépendances locales…', progress: 34 });
        return cacheDir;
      }
      await fs.writeFile(path.join(cacheDir, 'package.json'), JSON.stringify(manifest, null, 2));
      await run('npm', ['install', '--no-audit', '--no-fund', '--progress=false'], {
        cwd: cacheDir, env, step: 'Installation initiale des dépendances Android…',
        progress: 12, completedProgress: 34, onProgress, timeoutMs,
      });
      if (!(await capacitorCacheIsReady(cacheDir, manifest))) throw new Error('Le cache local de Capacitor est incomplet après installation. Relancez la compilation.');
      return cacheDir;
    })();
    dependencyInstallations.set(cacheKey, installation);
  }
  try { return await installation; }
  finally { if (dependencyInstallations.get(cacheKey) === installation) dependencyInstallations.delete(cacheKey); }
}

async function applyProjectIcon(androidDir, webDir) {
  const icon = await fs.readFile(path.join(webDir, 'icons', 'icon-512.png')).catch(() => null)
    || await fs.readFile(path.join(webDir, 'public', 'icons', 'icon-512.png')).catch(() => null);
  if (!icon) return;
  for (const density of ['mipmap-mdpi', 'mipmap-hdpi', 'mipmap-xhdpi', 'mipmap-xxhdpi', 'mipmap-xxxhdpi']) {
    const resources = path.join(androidDir, 'app', 'src', 'main', 'res', density);
    for (const fileName of ['ic_launcher.png', 'ic_launcher_round.png', 'ic_launcher_foreground.png']) {
      const destination = path.join(resources, fileName);
      if (existsSync(destination)) await fs.writeFile(destination, icon);
    }
  }
}

async function acquireBuildSlot(signal) {
  throwIfAborted(signal);
  if (activeBuilds < buildConcurrency) {
    activeBuilds++;
    return;
  }
  if (buildQueue.length >= maxQueuedBuilds) {
    const error = new Error('La file de compilation est pleine. Réessayez dans quelques minutes.');
    error.status = 429;
    error.expose = true;
    throw error;
  }
  await new Promise((resolve, reject) => {
    const waiter = {
      resolve: () => { signal?.removeEventListener('abort', waiter.abort); resolve(); },
      abort: () => {
        const index = buildQueue.indexOf(waiter);
        if (index >= 0) buildQueue.splice(index, 1);
        reject(abortedBuildError());
      },
    };
    buildQueue.push(waiter);
    signal?.addEventListener('abort', waiter.abort, { once: true });
  });
}

function releaseBuildSlot() {
  const next = buildQueue.shift();
  if (next) next.resolve();
  else activeBuilds = Math.max(0, activeBuilds - 1);
}

export async function buildMobileArtifact(project, platform, onProgress = () => {}, { signal = null } = {}) {
  throwIfAborted(signal);
  if (!['android', 'ios'].includes(platform)) {
    const error = new Error('Plateforme mobile inconnue.');
    error.status = 400; error.expose = true;
    throw error;
  }
  if (!mobileBuildPlatforms().includes(platform)) {
    const error = new Error(platform === 'ios'
      ? 'La compilation iOS nécessite un worker macOS équipé de Xcode.'
      : 'La compilation Android nécessite Node.js 22+, Java et le SDK Android.');
    error.status = 503; error.expose = true;
    throw error;
  }

  const sourceFiles = project.target === 'web-vite'
    ? (project.html ? { 'index.html': project.html } : {})
    : project.files && Object.keys(project.files).length
      ? project.files
      : (project.html ? { 'index.html': project.html } : {});
  // The native WebView receives only the client. Backend sources stay in the project ZIP and must be deployed separately.
  const normalizedFiles = Object.entries(sourceFiles).filter(([name]) => !/^backend\//i.test(name)).map(([name, content]) => [relativeFilePath(name), content]);
  if (!normalizedFiles.length || normalizedFiles.some(([name]) => !name) || normalizedFiles.length > 44) {
    const error = new Error('Les fichiers du projet mobile ne sont pas valides.');
    error.status = 400; error.expose = true;
    throw error;
  }
  if (!normalizedFiles.some(([name]) => name === 'index.html' || name.endsWith('/index.html'))) {
    const error = new Error('Le projet mobile ne contient pas index.html.');
    error.status = 400; error.expose = true;
    throw error;
  }
  const totalBytes = normalizedFiles.reduce((sum, [, content]) => sum + Buffer.byteLength(String(content)), 0);
  if (totalBytes > 25 * 1024 * 1024) {
    const error = new Error('Le projet dépasse la limite de 25 Mo pour une compilation mobile.');
    error.status = 413; error.expose = true;
    throw error;
  }

  await acquireBuildSlot(signal);
  onProgress({ stage: 'Préparation des fichiers…', progress: 5 });
  let tempDir = '';
  const deadline = Date.now() + Math.max(5 * 60 * 1000, Math.min(buildDeadlineMs, 60 * 60 * 1000));
  const stepTimeout = (maximum) => {
    const remaining = deadline - Date.now();
    if (remaining <= 0) throw new Error('La compilation a dépassé son délai global de 25 minutes.');
    return Math.min(maximum, remaining);
  };
  try {
    throwIfAborted(signal);
    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), `shark-${platform}-${randomUUID().slice(0, 8)}-`));
    const webDir = path.join(tempDir, 'www');
    const slug = safeSlug(project.name);
    const artifactSlug = projectFilenameSlug(project.name, 'shark-app');
    const env = createAndroidBuildEnvironment(process.env, platform === 'android' ? androidSdkPath() : '');

    for (const [fileName, content] of normalizedFiles) {
      throwIfAborted(signal);
      const destination = path.resolve(webDir, ...fileName.split('/'));
      if (!destination.startsWith(`${webDir}${path.sep}`)) throw new Error('Chemin de fichier mobile invalide.');
      await fs.mkdir(path.dirname(destination), { recursive: true });
      const bytes = storedFileBytes(content);
      await fs.writeFile(destination, bytes, typeof bytes === 'string' ? 'utf8' : undefined);
    }
    const manifest = capacitorManifest(platform);
    manifest.name = slug;
    await fs.writeFile(path.join(tempDir, 'package.json'), JSON.stringify(manifest, null, 2));
    const cacheProgress = (update) => { if (!signal?.aborted) onProgress?.(update); };
    const cacheDir = await raceWithAbort(ensureCapacitorCache(platform, { env, onProgress: cacheProgress, timeoutMs: stepTimeout(8 * 60 * 1000) }), signal);
    throwIfAborted(signal);
    const cacheLock = JSON.parse(await fs.readFile(path.join(cacheDir, 'package-lock.json'), 'utf8'));
    cacheLock.name = manifest.name;
    if (cacheLock.packages?.['']) cacheLock.packages[''].name = manifest.name;
    await fs.writeFile(path.join(tempDir, 'package-lock.json'), JSON.stringify(cacheLock));
    await fs.symlink(path.join(cacheDir, 'node_modules'), path.join(tempDir, 'node_modules'), process.platform === 'win32' ? 'junction' : 'dir');
    const projectId = String(project.id || randomUUID()).replace(/[^a-z0-9]/gi, '').toLowerCase().slice(0, 32);
    await fs.writeFile(path.join(tempDir, 'capacitor.config.json'), JSON.stringify({
      appId: `com.shark.p${projectId || randomUUID().replace(/-/g, '').slice(0, 32)}`,
      appName: String(project.name || 'Shark app').slice(0, 60),
      webDir: 'www',
    }, null, 2));

    await run('npx', ['cap', 'add', platform], { cwd: tempDir, env, step: 'Configuration du projet Android…', progress: 38, completedProgress: 47, onProgress, timeoutMs: stepTimeout(5 * 60 * 1000), signal });
    await run('npx', ['cap', 'sync', platform], { cwd: tempDir, env, step: 'Synchronisation de l’application…', progress: 51, completedProgress: 60, onProgress, timeoutMs: stepTimeout(5 * 60 * 1000), signal });

    if (platform === 'android') {
      const androidDir = path.join(tempDir, 'android');
      await applyProjectIcon(androidDir, webDir);
      const wrapperProperties = path.join(androidDir, 'gradle', 'wrapper', 'gradle-wrapper.properties');
      const wrapperConfig = await fs.readFile(wrapperProperties, 'utf8');
      await fs.writeFile(wrapperProperties, wrapperConfig.replace(/-all\.zip(?=\s|$)/g, '-bin.zip'));
      const gradleCommand = process.platform === 'win32' ? 'gradlew.bat' : './gradlew';
      await run(gradleCommand, ['assembleRelease'], { cwd: androidDir, env, step: 'Compilation Gradle de l’APK…', progress: 65, completedProgress: 96, onProgress, timeoutMs: stepTimeout(15 * 60 * 1000), signal });
      const apkPath = path.join(androidDir, 'app', 'build', 'outputs', 'apk', 'release', 'app-release-unsigned.apk');
      const buffer = await fs.readFile(apkPath);
      onProgress({ stage: 'APK prêt au téléchargement', progress: 100 });
      return { buffer, filename: `${artifactSlug}-unsigned.apk`, contentType: 'application/vnd.android.package-archive' };
    }

    const iosDir = path.join(tempDir, 'ios');
    const derivedData = path.join(tempDir, 'derived-data');
    await run('xcodebuild', [
      '-project', path.join(iosDir, 'App', 'App.xcodeproj'),
      '-scheme', 'App',
      '-sdk', 'iphoneos',
      '-configuration', 'Release',
      '-destination', 'generic/platform=iOS',
      '-derivedDataPath', derivedData,
      'CODE_SIGNING_ALLOWED=NO',
      'build',
    ], { cwd: tempDir, env, step: 'Compilation de l’application iOS non signée', progress: 65, completedProgress: 96, onProgress, timeoutMs: stepTimeout(15 * 60 * 1000), signal });
    const appPath = path.join(derivedData, 'Build', 'Products', 'Release-iphoneos', 'App.app');
    const payloadDir = path.join(tempDir, 'Payload');
    await fs.mkdir(payloadDir, { recursive: true });
    await fs.cp(appPath, path.join(payloadDir, 'App.app'), { recursive: true });
    const ipaPath = path.join(tempDir, `${artifactSlug}-unsigned.ipa`);
    await run('ditto', ['-c', '-k', '--sequesterRsrc', '--keepParent', payloadDir, ipaPath], { cwd: tempDir, env, step: 'Création du paquet IPA', signal });
    const buffer = await fs.readFile(ipaPath);
    onProgress({ stage: 'IPA prêt au téléchargement', progress: 100 });
    return { buffer, filename: `${artifactSlug}-unsigned.ipa`, contentType: 'application/octet-stream' };
  } catch (error) {
    const wrapped = new Error(error.message || `La compilation ${platform} a échoué.`);
    wrapped.status = 500; wrapped.expose = true;
    if (error.code === 'PROJECT_DELETED' || signal?.aborted) { wrapped.name = 'AbortError'; wrapped.code = 'PROJECT_DELETED'; }
    throw wrapped;
  } finally {
    releaseBuildSlot();
    if (tempDir) await fs.rm(tempDir, { recursive: true, force: true }).catch(() => {});
  }
}
