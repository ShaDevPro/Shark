import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs/promises';
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const capacitorVersion = '8.6.3';
const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const configuredBuildConcurrency = Number(process.env.MOBILE_BUILD_CONCURRENCY || 1);
const buildConcurrency = Number.isFinite(configuredBuildConcurrency) ? Math.max(1, Math.min(4, configuredBuildConcurrency)) : 1;
const maxQueuedBuilds = 8;
let activeBuilds = 0;
const buildQueue = [];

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
  const candidates = [
    process.env.ANDROID_HOME,
    process.env.ANDROID_SDK_ROOT,
    process.env.LOCALAPPDATA ? path.join(process.env.LOCALAPPDATA, 'Android', 'Sdk') : '',
    path.join(os.homedir(), 'Android', 'Sdk'),
  ].filter(Boolean);
  return candidates.find((candidate) => existsSync(path.join(candidate, 'platform-tools', process.platform === 'win32' ? 'adb.exe' : 'adb'))) || '';
}

function fsSyncEntries(target) {
  try { return readdirSync(target); } catch { return []; }
}

function commandAvailable(command, args) {
  return spawnSync(command, args, { windowsHide: true, timeout: 3000, stdio: 'ignore' }).status === 0;
}

export function mobileBuildPlatforms() {
  if (Number(process.versions.node.split('.')[0]) < 22) return [];
  const platforms = [];
  const sdk = androidSdkPath();
  if (sdk) {
    const hasPlatform = fsSyncEntries(path.join(sdk, 'platforms')).some((name) => /^android-\d/.test(name));
    const hasBuildTools = fsSyncEntries(path.join(sdk, 'build-tools')).length > 0;
    if (hasPlatform && hasBuildTools && commandAvailable('java', ['-version'])) platforms.push('android');
  }
  if (process.platform === 'darwin' && commandAvailable('xcodebuild', ['-version'])) platforms.push('ios');
  return platforms;
}

function relativeFilePath(rawPath) {
  const value = String(rawPath || '').replace(/\\/g, '/');
  if (!value || value.startsWith('/') || value.length > 180) return '';
  const parts = value.split('/');
  if (parts.some((part) => !part || part === '.' || part === '..') || !/^[\w./-]+$/.test(value)) return '';
  return value;
}

function run(command, args, { cwd, env, step }) {
  return new Promise((resolve, reject) => {
    const child = process.platform === 'win32'
      ? spawn(process.env.ComSpec || 'cmd.exe', ['/d', '/s', '/c', [command, ...args].join(' ')], { cwd, env, windowsHide: true })
      : spawn(command, args, { cwd, env, windowsHide: true });
    let output = '';
    const collect = (chunk) => { output = (output + chunk.toString()).slice(-12000); };
    child.stdout.on('data', collect);
    child.stderr.on('data', collect);
    child.once('error', (error) => reject(new Error(`${step}: ${error.message}`)));
    child.once('close', (code) => {
      if (code === 0) return resolve(output);
      const tail = output.trim().split(/\r?\n/).slice(-14).join('\n');
      reject(new Error(`${step} (code ${code}).${tail ? `\n${tail}` : ''}`));
    });
  });
}

async function applySharkIcon(androidDir) {
  const icon = await fs.readFile(path.join(projectRoot, 'icons', 'icon-512.png')).catch(() => null);
  if (!icon) return;
  for (const density of ['mipmap-mdpi', 'mipmap-hdpi', 'mipmap-xhdpi', 'mipmap-xxhdpi', 'mipmap-xxxhdpi']) {
    const resources = path.join(androidDir, 'app', 'src', 'main', 'res', density);
    for (const fileName of ['ic_launcher.png', 'ic_launcher_round.png', 'ic_launcher_foreground.png']) {
      const destination = path.join(resources, fileName);
      if (existsSync(destination)) await fs.writeFile(destination, icon);
    }
  }
}

async function acquireBuildSlot() {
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
  await new Promise((resolve) => buildQueue.push(resolve));
}

function releaseBuildSlot() {
  const next = buildQueue.shift();
  if (next) next();
  else activeBuilds = Math.max(0, activeBuilds - 1);
}

export async function buildMobileArtifact(project, platform) {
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

  const sourceFiles = project.files && Object.keys(project.files).length
    ? project.files
    : (project.html ? { 'index.html': project.html } : {});
  const normalizedFiles = Object.entries(sourceFiles).map(([name, content]) => [relativeFilePath(name), content]);
  if (!normalizedFiles.length || normalizedFiles.some(([name]) => !name) || normalizedFiles.length > 40) {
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

  await acquireBuildSlot();
  let tempDir = '';
  try {
    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), `shark-${platform}-${randomUUID().slice(0, 8)}-`));
    const webDir = path.join(tempDir, 'www');
    const slug = safeSlug(project.name);
    const env = { ...process.env, ANDROID_HOME: androidSdkPath(), ANDROID_SDK_ROOT: androidSdkPath() };

    for (const [fileName, content] of normalizedFiles) {
      const destination = path.resolve(webDir, ...fileName.split('/'));
      if (!destination.startsWith(`${webDir}${path.sep}`)) throw new Error('Chemin de fichier mobile invalide.');
      await fs.mkdir(path.dirname(destination), { recursive: true });
      await fs.writeFile(destination, String(content), 'utf8');
    }
    const dependencies = { '@capacitor/core': capacitorVersion };
    if (platform === 'android') dependencies['@capacitor/android'] = capacitorVersion;
    if (platform === 'ios') dependencies['@capacitor/ios'] = capacitorVersion;
    await fs.writeFile(path.join(tempDir, 'package.json'), JSON.stringify({
      name: `shark-${slug}`,
      version: '1.0.0',
      private: true,
      dependencies,
      devDependencies: { '@capacitor/cli': capacitorVersion },
    }, null, 2));
    const projectId = String(project.id || randomUUID()).replace(/[^a-z0-9]/gi, '').toLowerCase().slice(0, 32);
    await fs.writeFile(path.join(tempDir, 'capacitor.config.json'), JSON.stringify({
      appId: `com.shark.p${projectId || randomUUID().replace(/-/g, '').slice(0, 32)}`,
      appName: String(project.name || 'Shark app').slice(0, 60),
      webDir: 'www',
    }, null, 2));

    await run('npm', ['install', '--no-audit', '--no-fund', '--progress=false'], { cwd: tempDir, env, step: 'Installation de Capacitor' });
    await run('npx', ['cap', 'add', platform], { cwd: tempDir, env, step: `Préparation du projet ${platform}` });
    await run('npx', ['cap', 'sync', platform], { cwd: tempDir, env, step: 'Synchronisation de l’application' });

    if (platform === 'android') {
      const androidDir = path.join(tempDir, 'android');
      await applySharkIcon(androidDir);
      const wrapperProperties = path.join(androidDir, 'gradle', 'wrapper', 'gradle-wrapper.properties');
      const wrapperConfig = await fs.readFile(wrapperProperties, 'utf8');
      await fs.writeFile(wrapperProperties, wrapperConfig.replace(/-all\.zip(?=\s|$)/g, '-bin.zip'));
      const gradleCommand = process.platform === 'win32' ? 'gradlew.bat' : './gradlew';
      await run(gradleCommand, ['assembleRelease'], { cwd: androidDir, env, step: 'Compilation de l’APK Android non signé' });
      const apkPath = path.join(androidDir, 'app', 'build', 'outputs', 'apk', 'release', 'app-release-unsigned.apk');
      return { buffer: await fs.readFile(apkPath), filename: `${slug}-unsigned.apk`, contentType: 'application/vnd.android.package-archive' };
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
    ], { cwd: tempDir, env, step: 'Compilation de l’application iOS non signée' });
    const appPath = path.join(derivedData, 'Build', 'Products', 'Release-iphoneos', 'App.app');
    const payloadDir = path.join(tempDir, 'Payload');
    await fs.mkdir(payloadDir, { recursive: true });
    await fs.cp(appPath, path.join(payloadDir, 'App.app'), { recursive: true });
    const ipaPath = path.join(tempDir, `${slug}-unsigned.ipa`);
    await run('ditto', ['-c', '-k', '--sequesterRsrc', '--keepParent', payloadDir, ipaPath], { cwd: tempDir, env, step: 'Création du paquet IPA' });
    return { buffer: await fs.readFile(ipaPath), filename: `${slug}-unsigned.ipa`, contentType: 'application/octet-stream' };
  } catch (error) {
    const wrapped = new Error(error.message || `La compilation ${platform} a échoué.`);
    wrapped.status = 500; wrapped.expose = true;
    throw wrapped;
  } finally {
    releaseBuildSlot();
    if (tempDir) await fs.rm(tempDir, { recursive: true, force: true }).catch(() => {});
  }
}
