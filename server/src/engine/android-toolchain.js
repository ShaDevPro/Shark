import { spawn, spawnSync } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import { createReadStream, existsSync, readdirSync, readFileSync } from 'node:fs';
import { createWriteStream } from 'node:fs';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import path from 'node:path';
import os from 'node:os';
import { config } from '../config.js';

const ANDROID_API_LEVEL = 37;
const ANDROID_BUILD_TOOLS_MAJOR = 37;
const ANDROID_BUILD_TOOLS_VERSION = '37.0.0';
const ANDROID_JAVA_MAJOR = 17;
const COMMAND_LINE_TOOLS_URL = 'https://dl.google.com/android/repository/commandlinetools-win-15859902_latest.zip';
const COMMAND_LINE_TOOLS_SHA256 = '90ae805d20434428bffcb699c290860f19bb5f66a67e6b330067e3de801fb04a';
const ADOPTIUM_JDK_URL = 'https://api.adoptium.net/v3/assets/latest/17/hotspot?architecture=x64&heap_size=normal&image_type=jdk&jvm_impl=hotspot&os=windows&vendor=eclipse';
const managedRoot = path.join(config.dataDir, 'toolchain');
const managedSdk = path.join(managedRoot, 'android-sdk');
const managedJdk = path.join(managedRoot, 'jdk');
const sdkPackages = ['platform-tools'];
let activeInstall = null;
let lastInstall = null;

function windowsPath(...parts) { return path.join(...parts); }

export function getManagedAndroidToolchainPaths() {
  return { root: managedRoot, sdk: managedSdk, jdk: managedJdk };
}

function sdkCandidates() {
  return [...new Set([
    managedSdk,
    process.env.ANDROID_HOME,
    process.env.ANDROID_SDK_ROOT,
    process.env.LOCALAPPDATA ? windowsPath(process.env.LOCALAPPDATA, 'Android', 'Sdk') : '',
    path.join(os.homedir(), 'Android', 'Sdk'),
  ].filter(Boolean).map((value) => path.resolve(value)))];
}

function sdkSubdirectory(sdk, name) {
  try { return readdirSync(path.join(sdk, name), { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name); }
  catch { return []; }
}

function platformApi(sdk, directoryName) {
  const platformDir = path.join(sdk, 'platforms', directoryName);
  if (!existsSync(path.join(platformDir, 'android.jar'))) return 0;
  let source = '';
  try { source = readFileSync(path.join(platformDir, 'source.properties'), 'utf8'); } catch { /* SDK folder name can supply the API level */ }
  return Number.parseInt(source.match(/^AndroidVersion\.ApiLevel\s*=\s*(\d+)/m)?.[1] || directoryName.match(/^android-(\d+)/)?.[1] || '0', 10);
}

function findPlatform(sdk, apiLevel = ANDROID_API_LEVEL) {
  const directories = sdkSubdirectory(sdk, 'platforms')
    .map((name) => ({ name, api: platformApi(sdk, name) }))
    .filter((item) => item.api && (!apiLevel || item.api === apiLevel))
    .sort((left, right) => right.api - left.api);
  return directories[0] ? path.join(sdk, 'platforms', directories[0].name) : '';
}

function findBuildTools(sdk, minimumMajor = ANDROID_BUILD_TOOLS_MAJOR) {
  const exact = path.join(sdk, 'build-tools', ANDROID_BUILD_TOOLS_VERSION);
  const aapt2 = process.platform === 'win32' ? 'aapt2.exe' : 'aapt2';
  if (minimumMajor === ANDROID_BUILD_TOOLS_MAJOR && existsSync(path.join(exact, aapt2))) return exact;
  const directories = sdkSubdirectory(sdk, 'build-tools')
    .map((name) => ({ name, parts: name.split('.').map(Number) }))
    .filter((item) => /^\d+\.\d+\.\d+$/.test(item.name) && item.parts[0] >= minimumMajor)
    .sort((left, right) => {
      for (let index = 0; index < 3; index++) {
        const difference = right.parts[index] - left.parts[index];
        if (difference) return difference;
      }
      return 0;
    });
  return directories[0] ? path.join(sdk, 'build-tools', directories[0].name) : '';
}

function hasPlatformTools(sdk) {
  return Boolean(sdk && existsSync(path.join(sdk, 'platform-tools', process.platform === 'win32' ? 'adb.exe' : 'adb')));
}

export function findAndroidSdkPath({ apiLevel = 0, minimumBuildToolsMajor = 0 } = {}) {
  return sdkCandidates().find((sdk) => existsSync(sdk)
    && findPlatform(sdk, apiLevel)
    && findBuildTools(sdk, minimumBuildToolsMajor)) || '';
}

function javaExecutable(home) {
  return home ? path.join(home, 'bin', process.platform === 'win32' ? 'java.exe' : 'java') : '';
}

function javaVersion(home) {
  const executable = javaExecutable(home);
  if (!executable || !existsSync(executable)) return 0;
  const result = spawnSync(executable, ['-version'], { encoding: 'utf8', windowsHide: true, timeout: 4000 });
  const text = `${result.stdout || ''}\n${result.stderr || ''}`;
  const match = text.match(/(?:version\s+"|openjdk\s+|java\s+)(?:1\.)?(\d+)/i);
  return result.status === 0 && match ? Number(match[1]) : 0;
}

function isJdk(home) {
  return Boolean(home && existsSync(javaExecutable(home))
    && existsSync(path.join(home, 'bin', process.platform === 'win32' ? 'javac.exe' : 'javac'))
    && javaVersion(home) === ANDROID_JAVA_MAJOR);
}

function javaCandidates() {
  const candidates = [managedJdk, process.env.JAVA_HOME].filter(Boolean);
  const programFiles = [process.env.ProgramW6432, process.env.ProgramFiles, process.env['ProgramFiles(x86)']].filter(Boolean);
  for (const root of programFiles) {
    for (const folder of ['Java', 'Eclipse Adoptium', 'Microsoft', 'Amazon Corretto']) {
      const base = path.join(root, folder);
      candidates.push(base);
      try {
        for (const entry of readdirSync(base, { withFileTypes: true })) if (entry.isDirectory()) candidates.push(path.join(base, entry.name));
      } catch { /* optional JDK vendor directory */ }
    }
  }
  const where = process.platform === 'win32' ? spawnSync('where.exe', ['java.exe'], { encoding: 'utf8', windowsHide: true, timeout: 3000 }) : null;
  for (const line of String(where?.stdout || '').split(/\r?\n/).filter(Boolean)) {
    const binary = line.trim();
    if (path.basename(path.dirname(binary)).toLowerCase() === 'bin' && !/\\javapath\\/i.test(binary)) candidates.push(path.dirname(path.dirname(binary)));
  }
  return [...new Set(candidates.map((candidate) => path.resolve(candidate)))];
}

export function findJavaHome() {
  const homes = javaCandidates().filter(isJdk);
  homes.sort((left, right) => Number(path.resolve(right).toLowerCase() === path.resolve(managedJdk).toLowerCase())
    - Number(path.resolve(left).toLowerCase() === path.resolve(managedJdk).toLowerCase()));
  return homes[0] || '';
}

export function inspectAndroidToolchain({ apiLevel = 0, minimumBuildToolsMajor = 0 } = {}) {
  const sdkPath = findAndroidSdkPath({ apiLevel, minimumBuildToolsMajor });
  const javaHome = findJavaHome();
  const platformPath = sdkPath ? findPlatform(sdkPath, apiLevel) : '';
  const buildToolsPath = sdkPath ? findBuildTools(sdkPath, minimumBuildToolsMajor) : '';
  return {
    javaAvailable: Boolean(javaHome),
    javaMajorVersion: javaVersion(javaHome),
    javaHome,
    javaManaged: Boolean(javaHome && path.resolve(javaHome).toLowerCase() === path.resolve(managedJdk).toLowerCase()),
    androidSdkFound: Boolean(sdkPath),
    androidPlatformFound: Boolean(platformPath),
    androidBuildToolsFound: Boolean(buildToolsPath),
    androidSdkPath: sdkPath,
    androidSdkManaged: Boolean(sdkPath && path.resolve(sdkPath).toLowerCase() === path.resolve(managedSdk).toLowerCase()),
    androidPlatform: platformPath ? path.basename(platformPath) : '',
    androidBuildTools: buildToolsPath ? path.basename(buildToolsPath) : '',
  };
}

export function createAndroidBuildEnvironment(base = process.env, sdkPath = '') {
  const env = { ...base };
  const javaHome = findJavaHome();
  const sdk = sdkPath || findAndroidSdkPath();
  if (javaHome) {
    env.JAVA_HOME = javaHome;
    const pathKey = Object.keys(env).find((key) => key.toLowerCase() === 'path') || 'Path';
    const bin = path.join(javaHome, 'bin');
    const existing = String(env[pathKey] || '').split(path.delimiter).filter((entry) => path.resolve(entry).toLowerCase() !== path.resolve(bin).toLowerCase());
    env[pathKey] = [bin, ...existing].join(path.delimiter);
  }
  if (sdk) {
    env.ANDROID_HOME = sdk;
    env.ANDROID_SDK_ROOT = sdk;
  }
  return env;
}

function updateInstall(patch) {
  if (activeInstall) Object.assign(activeInstall, patch, { updatedAt: Date.now() });
}

function publicInstall(job) {
  if (!job) return { status: 'idle', progress: 0, stage: '' };
  const { id, status, progress, stage, error, updatedAt } = job;
  return { id, status, progress, stage, error: error || '', updatedAt };
}

export function getAndroidToolchainInstallStatus(id = '') {
  const job = activeInstall || lastInstall;
  if (id && job?.id !== id) return null;
  return publicInstall(job);
}

async function copyTree(source, destination) {
  if (!source || !existsSync(source)) return false;
  await fs.mkdir(path.dirname(destination), { recursive: true });
  if (process.platform !== 'win32') {
    await fs.cp(source, destination, { recursive: true, force: true, preserveTimestamps: true });
    return true;
  }
  await new Promise((resolve, reject) => {
    const child = spawn('robocopy.exe', [
      source, destination, '/E', '/COPY:DAT', '/DCOPY:DAT', '/MT:16', '/R:1', '/W:1',
      '/NFL', '/NDL', '/NJH', '/NJS', '/NP',
    ], { windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'] });
    let errorText = '';
    child.stderr.on('data', (chunk) => { errorText = (errorText + chunk.toString()).slice(-4000); });
    child.once('error', (error) => reject(new Error(`Robocopy n’a pas pu démarrer (${error.message}).`)));
    child.once('close', (code) => {
      if (Number.isInteger(code) && code <= 7) resolve();
      else reject(new Error(`Robocopy a échoué (code ${code ?? 'inconnu'}).${errorText ? ` ${errorText.trim()}` : ''}`));
    });
  });
  return true;
}

async function swapTree(source, destination) {
  const stage = `${destination}.stage-${randomUUID()}`;
  await copyTree(source, stage);
  await fs.rm(destination, { recursive: true, force: true });
  let renameError = null;
  for (let attempt = 0; attempt < 6; attempt++) {
    try {
      await fs.rename(stage, destination);
      renameError = null;
      break;
    } catch (error) {
      renameError = error;
      if (process.platform !== 'win32' || !['EPERM', 'EBUSY', 'EACCES'].includes(error?.code) || attempt === 5) break;
      await new Promise((resolve) => setTimeout(resolve, 250 + attempt * 350));
    }
  }
  if (renameError) throw renameError;
}

function sdkPackageIsComplete(destination) {
  if (!existsSync(destination)) return false;
  const packageType = path.relative(managedSdk, destination).split(path.sep)[0].toLowerCase();
  const executable = (name) => path.join(destination, name);
  if (packageType === 'platforms') return existsSync(executable('android.jar'));
  if (packageType === 'build-tools') return existsSync(executable(process.platform === 'win32' ? 'aapt2.exe' : 'aapt2'));
  if (packageType === 'platform-tools') return existsSync(executable(process.platform === 'win32' ? 'adb.exe' : 'adb'));
  if (packageType === 'cmdline-tools') return existsSync(executable(path.join('bin', process.platform === 'win32' ? 'sdkmanager.bat' : 'sdkmanager')));
  if (packageType === 'licenses') return sdkSubdirectory(managedSdk, 'licenses').length > 0 || readdirSync(destination).length > 0;
  return false;
}

function installedJdkSource() {
  return javaCandidates().filter((home) => isJdk(home) && path.resolve(home).toLowerCase() !== path.resolve(managedJdk).toLowerCase())[0] || '';
}

async function cleanupInterruptedStages() {
  const uuid = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
  const parents = [managedRoot, ...['platforms', 'build-tools', 'platform-tools', 'cmdline-tools', 'licenses'].map((name) => path.join(managedSdk, name))];
  for (const parent of parents) {
    const root = path.resolve(parent);
    let entries = [];
    try { entries = await fs.readdir(root, { withFileTypes: true }); } catch { continue; }
    for (const entry of entries) {
      if (!entry.isDirectory() || !new RegExp(`^[A-Za-z0-9._-]+\\.stage-${uuid}$`, 'i').test(entry.name)) continue;
      const candidate = path.resolve(root, entry.name);
      if (path.dirname(candidate).toLowerCase() !== root.toLowerCase()) continue;
      await fs.rm(candidate, { recursive: true, force: true });
    }
  }
}

async function hashFile(file) {
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(file)) hash.update(chunk);
  return hash.digest('hex');
}

async function downloadToFile(url, destination, expectedSha256, progressText) {
  const response = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(30 * 60 * 1000) });
  if (!response.ok || !response.body) throw new Error(`Téléchargement impossible (HTTP ${response.status}).`);
  const receivedUrl = new URL(response.url || url);
  if (receivedUrl.protocol !== 'https:') throw new Error('Le téléchargement a quitté une connexion sécurisée.');
  await fs.mkdir(path.dirname(destination), { recursive: true });
  await pipeline(Readable.fromWeb(response.body), createWriteStream(destination, { flags: 'w' }));
  const actual = await hashFile(destination);
  if (actual.toLowerCase() !== expectedSha256.toLowerCase()) {
    await fs.rm(destination, { force: true });
    throw new Error(`Le fichier téléchargé pour ${progressText} ne correspond pas à sa somme de contrôle officielle.`);
  }
}

function runCommand(command, args, { cwd, env, input = '', timeoutMs = 30 * 60 * 1000, onOutput = () => {} } = {}) {
  return new Promise((resolve, reject) => {
    const windowsBatch = process.platform === 'win32' && /\.bat$/i.test(command);
    const executable = windowsBatch ? (process.env.ComSpec || 'cmd.exe') : command;
    const finalArgs = windowsBatch
      ? ['/d', '/s', '/c', `call "${command}" ${args.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(' ')}`]
      : args;
    const child = spawn(executable, finalArgs, { cwd, env, windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'], windowsVerbatimArguments: windowsBatch });
    let output = '';
    const append = (chunk) => {
      const text = String(chunk);
      output = (output + text).slice(-12000);
      onOutput(text);
    };
    child.stdout.on('data', append);
    child.stderr.on('data', append);
    const timer = setTimeout(() => child.kill('SIGTERM'), timeoutMs);
    child.once('error', (error) => { clearTimeout(timer); reject(new Error(`Impossible de lancer l’outil Android (${error.message}).`)); });
    child.once('close', (code) => {
      clearTimeout(timer);
      if (code === 0) resolve(output);
      else reject(new Error(`L’outil Android a échoué (code ${code ?? 'inconnu'}).\n${output.split(/\r?\n/).slice(-14).join('\n')}`));
    });
    if (input) child.stdin.end(input);
    else child.stdin.end();
  });
}

async function ensureManagedJdk(onProgress) {
  if (isJdk(managedJdk)) return;
  await fs.mkdir(managedRoot, { recursive: true });
  const source = installedJdkSource();
  if (source) {
    updateInstall({ stage: 'Intégration de Java dans les outils locaux de Shark…', progress: 12 });
    await swapTree(source, managedJdk);
    if (isJdk(managedJdk)) return;
    throw new Error('Java copié dans Shark, mais le JDK local ne passe pas la vérification.');
  }

  updateInstall({ stage: 'Téléchargement vérifié de Java…', progress: 8 });
  const response = await fetch(ADOPTIUM_JDK_URL, { signal: AbortSignal.timeout(30000) });
  if (!response.ok) throw new Error('Impossible de récupérer la version JDK recommandée depuis Adoptium.');
  const assets = await response.json();
  const pkg = assets?.[0]?.binary?.package;
  if (!pkg?.link || !/^[a-f\d]{64}$/i.test(pkg.checksum || '')) throw new Error('Adoptium n’a pas fourni de paquet JDK vérifiable.');
  if (new URL(pkg.link).protocol !== 'https:') throw new Error('Le lien du JDK n’utilise pas HTTPS.');
  const staging = path.join(managedRoot, `jdk-download-${randomUUID()}`);
  const archive = path.join(staging, 'jdk.zip');
  const extracted = path.join(staging, 'extracted');
  try {
    await fs.mkdir(extracted, { recursive: true });
    await downloadToFile(pkg.link, archive, pkg.checksum, 'Java');
    updateInstall({ stage: 'Décompression de Java vérifié…', progress: 22 });
    await runCommand(process.platform === 'win32' ? 'tar.exe' : 'tar', ['-xf', archive, '-C', extracted], { cwd: staging });
    const root = (await fs.readdir(extracted, { withFileTypes: true })).find((entry) => entry.isDirectory());
    const sourceHome = root ? path.join(extracted, root.name) : extracted;
    if (!isJdk(sourceHome)) throw new Error('Le paquet Adoptium ne contient pas un JDK Windows utilisable.');
    await swapTree(sourceHome, managedJdk);
  } finally { await fs.rm(staging, { recursive: true, force: true }).catch(() => {}); }
  if (!isJdk(managedJdk)) throw new Error('Le JDK local n’a pas passé la vérification après installation.');
  onProgress?.();
}

function findSdkManager(sdk) {
  const managed = path.join(sdk, 'cmdline-tools', 'latest', 'bin', process.platform === 'win32' ? 'sdkmanager.bat' : 'sdkmanager');
  if (existsSync(managed)) return managed;
  for (const folder of sdkSubdirectory(sdk, 'cmdline-tools')) {
    const candidate = path.join(sdk, 'cmdline-tools', folder, 'bin', process.platform === 'win32' ? 'sdkmanager.bat' : 'sdkmanager');
    if (existsSync(candidate)) return candidate;
  }
  for (const candidateSdk of sdkCandidates()) {
    for (const folder of sdkSubdirectory(candidateSdk, 'cmdline-tools')) {
      const candidate = path.join(candidateSdk, 'cmdline-tools', folder, 'bin', process.platform === 'win32' ? 'sdkmanager.bat' : 'sdkmanager');
      if (existsSync(candidate)) return candidate;
    }
  }
  return '';
}

async function ensureCommandLineTools(onProgress) {
  const existing = findSdkManager(managedSdk);
  if (existing) return existing;
  const globalSdk = sdkCandidates().find((sdk) => path.resolve(sdk).toLowerCase() !== path.resolve(managedSdk).toLowerCase() && findSdkManager(sdk));
  if (globalSdk) {
    const folders = sdkSubdirectory(globalSdk, 'cmdline-tools');
    const source = folders.map((folder) => path.join(globalSdk, 'cmdline-tools', folder)).find((dir) => existsSync(path.join(dir, 'bin', process.platform === 'win32' ? 'sdkmanager.bat' : 'sdkmanager')));
    if (source) {
      updateInstall({ stage: 'Intégration des outils SDK Android dans Shark…', progress: 42 });
      await swapTree(source, path.join(managedSdk, 'cmdline-tools', 'latest'));
      return findSdkManager(managedSdk);
    }
  }

  updateInstall({ stage: 'Téléchargement vérifié des outils Android…', progress: 38 });
  const staging = path.join(managedRoot, `android-tools-${randomUUID()}`);
  const archive = path.join(staging, 'command-line-tools.zip');
  const extracted = path.join(staging, 'extracted');
  try {
    await fs.mkdir(extracted, { recursive: true });
    await downloadToFile(COMMAND_LINE_TOOLS_URL, archive, COMMAND_LINE_TOOLS_SHA256, 'les outils de ligne de commande Android');
    updateInstall({ stage: 'Décompression des outils Android vérifiés…', progress: 45 });
    await runCommand(process.platform === 'win32' ? 'tar.exe' : 'tar', ['-xf', archive, '-C', extracted], { cwd: staging });
    const source = path.join(extracted, 'cmdline-tools');
    const manager = path.join(source, 'bin', process.platform === 'win32' ? 'sdkmanager.bat' : 'sdkmanager');
    if (!existsSync(manager)) throw new Error('Les outils Android téléchargés ne contiennent pas sdkmanager.');
    const destination = path.join(managedSdk, 'cmdline-tools', 'latest');
    await fs.mkdir(path.dirname(destination), { recursive: true });
    await swapTree(source, destination);
  } finally { await fs.rm(staging, { recursive: true, force: true }).catch(() => {}); }
  const manager = findSdkManager(managedSdk);
  if (!manager) throw new Error('sdkmanager ne se trouve pas dans l’installation locale.');
  onProgress?.();
  return manager;
}

async function copySdkPackage(source, destination) {
  if (!source || !existsSync(source)) return false;
  if (path.resolve(source).toLowerCase() === path.resolve(destination).toLowerCase()) return true;
  if (sdkPackageIsComplete(destination)) return true;
  await swapTree(source, destination);
  return sdkPackageIsComplete(destination);
}

async function integrateExistingSdk(onProgress) {
  const sourceSdk = sdkCandidates().find((sdk) => path.resolve(sdk).toLowerCase() !== path.resolve(managedSdk).toLowerCase()
    && findPlatform(sdk, ANDROID_API_LEVEL) && findBuildTools(sdk, ANDROID_BUILD_TOOLS_MAJOR));
  if (!sourceSdk) return false;
  const platform = findPlatform(sourceSdk, ANDROID_API_LEVEL);
  const buildTools = findBuildTools(sourceSdk, ANDROID_BUILD_TOOLS_MAJOR);
  updateInstall({ stage: 'Intégration de la plateforme Android dans Shark…', progress: 34 });
  await copySdkPackage(platform, path.join(managedSdk, 'platforms', path.basename(platform)));
  updateInstall({ stage: 'Intégration des outils de compilation Android…', progress: 48 });
  await copySdkPackage(buildTools, path.join(managedSdk, 'build-tools', path.basename(buildTools)));
  for (const folder of sdkPackages) {
    const source = path.join(sourceSdk, folder);
    if (existsSync(source)) {
      updateInstall({ stage: 'Intégration des outils de plateforme…', progress: 58 });
      await copySdkPackage(source, path.join(managedSdk, folder));
    }
  }
  for (const folder of ['licenses']) {
    const source = path.join(sourceSdk, folder);
    if (existsSync(source)) await copySdkPackage(source, path.join(managedSdk, folder));
  }
  const commandLineFolder = sdkSubdirectory(sourceSdk, 'cmdline-tools')
    .map((folder) => path.join(sourceSdk, 'cmdline-tools', folder))
    .find((folder) => existsSync(path.join(folder, 'bin', process.platform === 'win32' ? 'sdkmanager.bat' : 'sdkmanager')));
  if (commandLineFolder) {
    await copySdkPackage(commandLineFolder, path.join(managedSdk, 'cmdline-tools', 'latest'));
  }
  return Boolean(findPlatform(managedSdk, ANDROID_API_LEVEL)
    && findBuildTools(managedSdk, ANDROID_BUILD_TOOLS_MAJOR)
    && hasPlatformTools(managedSdk)
    && findSdkManager(managedSdk));
}

async function installMissingSdkPackages(acceptAndroidLicenses) {
  const manager = await ensureCommandLineTools();
  const env = createAndroidBuildEnvironment(process.env, managedSdk);
  const licenseOutput = await runCommand(manager, [`--sdk_root=${managedSdk}`, '--licenses'], {
    cwd: managedRoot, env, input: 'y\n'.repeat(80), timeoutMs: 8 * 60 * 1000,
  });
  if (/license.*not accepted|not accepted.*license/i.test(licenseOutput)) {
    if (!acceptAndroidLicenses) throw new Error('Les licences Android n’ont pas été acceptées dans la fenêtre de configuration locale.');
    throw new Error('Impossible d’accepter les licences Android. Réessayez depuis la configuration locale.');
  }
  updateInstall({ stage: 'Installation des composants Android nécessaires (sans émulateur)…', progress: 62 });
  await runCommand(manager, [
    `--sdk_root=${managedSdk}`, '--install',
    `platforms;android-${ANDROID_API_LEVEL}`,
    `build-tools;${ANDROID_BUILD_TOOLS_VERSION}`,
    'platform-tools',
  ], { cwd: managedRoot, env, input: 'y\n'.repeat(80), timeoutMs: 45 * 60 * 1000 });
}

async function provisionManagedAndroidToolchain(acceptAndroidLicenses) {
  if (process.platform !== 'win32') throw new Error('L’intégration automatique des outils est disponible sur Windows 11.');
  await fs.mkdir(managedRoot, { recursive: true });
  await cleanupInterruptedStages();
  updateInstall({ stage: 'Vérification des outils Android disponibles…', progress: 4 });
  await ensureManagedJdk();
  const ready = Boolean(findPlatform(managedSdk, ANDROID_API_LEVEL)
    && findBuildTools(managedSdk, ANDROID_BUILD_TOOLS_MAJOR)
    && hasPlatformTools(managedSdk)
    && findSdkManager(managedSdk));
  if (!ready) {
    const copied = await integrateExistingSdk();
    if (!copied) {
      updateInstall({ stage: 'Préparation de sdkmanager…', progress: 30 });
      const manager = await ensureCommandLineTools();
      if (!manager) throw new Error('Impossible de préparer le gestionnaire Android SDK.');
    }
    if (!findPlatform(managedSdk, ANDROID_API_LEVEL) || !findBuildTools(managedSdk, ANDROID_BUILD_TOOLS_MAJOR) || !hasPlatformTools(managedSdk)) {
      if (!acceptAndroidLicenses) throw new Error('L’installation des composants Android requiert l’acceptation de leurs licences.');
      await installMissingSdkPackages(acceptAndroidLicenses);
    }
  }
  if (!findPlatform(managedSdk, ANDROID_API_LEVEL)
    || !findBuildTools(managedSdk, ANDROID_BUILD_TOOLS_MAJOR)
    || !hasPlatformTools(managedSdk)
    || !findSdkManager(managedSdk)) {
    throw new Error('L’installation locale ne contient pas Android Platform 37, Build Tools 37.0.0 et les outils requis.');
  }
}

export function startAndroidToolchainInstall({ acceptAndroidLicenses = false } = {}) {
  if (activeInstall?.status === 'running') return publicInstall(activeInstall);
  const id = randomUUID();
  activeInstall = { id, status: 'running', progress: 1, stage: 'Démarrage de l’intégration des outils…', error: '', updatedAt: Date.now() };
  lastInstall = activeInstall;
  const job = activeInstall;
  job.promise = provisionManagedAndroidToolchain(acceptAndroidLicenses)
    .then(() => updateInstall({ status: 'complete', progress: 100, stage: 'Java et SDK Android intégrés dans les données locales de Shark.', error: '' }))
    .catch((error) => updateInstall({ status: 'failed', progress: 100, stage: 'L’intégration des outils a échoué.', error: error?.message || 'Impossible d’intégrer les outils Android.' }))
    .finally(() => { if (activeInstall?.id === id) { lastInstall = activeInstall; activeInstall = null; } });
  return publicInstall(job);
}
