import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createAndroidBuildEnvironment, getManagedAndroidToolchainPaths } from '../engine/android-toolchain.js';
import { config } from '../config.js';

export const EMULATOR_API_LEVEL = 36;
export const EMULATOR_IMAGE = `system-images;android-${EMULATOR_API_LEVEL};google_apis;x86_64`;
const SHARED_AVD_NAME = 'shark-shared-device';
const SHARED_AVD_CONFIG = path.join(config.dataDir, 'emulator', 'shared-avd.json');

export function legacyProjectAvdName(projectId) {
  const id = String(projectId || '');
  if (!id) throw new Error('L’identifiant du projet est requis pour créer son téléphone virtuel.');
  return `shark-${createHash('sha256').update(id).digest('hex').slice(0, 16)}`;
}

export function emulatorAvdName(projectId) {
  if (!String(projectId || '')) throw new Error('L’identifiant du projet est requis pour créer son téléphone virtuel.');
  try {
    const saved = JSON.parse(fs.readFileSync(SHARED_AVD_CONFIG, 'utf8'));
    if (/^shark-[a-z0-9-]{1,48}$/i.test(saved.avdName || '')) return saved.avdName;
  } catch { /* choisir une AVD existante ou en créer une partagée */ }

  const avdHome = path.join(config.dataDir, 'emulator', 'avd');
  let avdName = SHARED_AVD_NAME;
  try {
    const existing = fs.readdirSync(avdHome)
      .filter((name) => /^shark-[a-z0-9-]+\.ini$/i.test(name))
      .map((name) => name.slice(0, -4))
      .filter((name) => fs.existsSync(path.join(avdHome, `${name}.avd`)))
      .sort();
    if (existing.length) avdName = existing[0];
  } catch { /* l’AVD sera créée par prepareEmulatorSdk */ }
  fs.mkdirSync(path.dirname(SHARED_AVD_CONFIG), { recursive: true });
  fs.writeFileSync(SHARED_AVD_CONFIG, JSON.stringify({ avdName }), { mode: 0o600 });
  return avdName;
}

function sdkCandidates() {
  const managed = getManagedAndroidToolchainPaths().sdk;
  const localAppData = process.env.LOCALAPPDATA ? path.join(process.env.LOCALAPPDATA, 'Android', 'Sdk') : '';
  return [...new Set([
    managed,
    process.env.ANDROID_SDK_ROOT,
    process.env.ANDROID_HOME,
    localAppData,
    path.join(os.homedir(), 'Android', 'Sdk'),
  ].filter(Boolean).map((candidate) => path.resolve(candidate)))];
}

function findSdkManager(sdk, file) {
  const suffix = process.platform === 'win32' ? '.bat' : '';
  for (const folder of ['latest', '12.0', '11.0']) {
    const candidate = path.join(sdk, 'cmdline-tools', folder, 'bin', `${file}${suffix}`);
    if (fs.existsSync(candidate)) return candidate;
  }
  return '';
}

function packageInstalled(sdk, packagePath) {
  return fs.existsSync(path.join(sdk, ...packagePath.split('/')));
}

export function resolveEmulatorSdk() {
  const emulatorName = process.platform === 'win32' ? 'emulator.exe' : 'emulator';
  const adbName = process.platform === 'win32' ? 'adb.exe' : 'adb';
  const candidates = [];
  for (const sdk of sdkCandidates()) {
    const emulator = path.join(sdk, 'emulator', emulatorName);
    const adb = path.join(sdk, 'platform-tools', adbName);
    const sdkManager = findSdkManager(sdk, 'sdkmanager');
    const avdManager = findSdkManager(sdk, 'avdmanager');
    const emulatorExists = fs.existsSync(emulator);
    if (fs.existsSync(adb) && (emulatorExists || sdkManager)) {
      candidates.push({
        sdk,
        emulator,
        adb,
        sdkManager,
        avdManager,
        emulatorExists,
        managed: path.resolve(sdk).toLowerCase() === path.resolve(getManagedAndroidToolchainPaths().sdk).toLowerCase(),
        avdHome: path.join(config.dataDir, 'emulator', 'avd'),
        imageInstalled: packageInstalled(sdk, `system-images/android-${EMULATOR_API_LEVEL}/google_apis/x86_64`),
        emulatorPackageInstalled: packageInstalled(sdk, 'emulator'),
      });
    }
  }
  candidates.sort((left, right) => {
    const score = (candidate) => Number(Boolean(candidate.sdkManager)) * 4
      + Number(Boolean(candidate.avdManager)) * 2 + Number(candidate.emulatorExists);
    return Number(right.managed) - Number(left.managed) || score(right) - score(left);
  });
  return candidates[0] || null;
}

export async function runAndroidCommand(command, args, {
  sdk = '', timeoutMs = 15000, input = '', onOutput = () => {}, env = {}, cwd, maxOutputBytes = 12000, signal,
} = {}) {
  if (signal?.aborted) {
    const error = new Error('Opération Android annulée.');
    error.code = 'ABORT_ERR';
    throw error;
  }
  const runEnv = { ...createAndroidBuildEnvironment(process.env, sdk), ...env };
  let executable = command;
  let runArgs = args.map((arg) => String(arg));
  let windowsVerbatimArguments = false;
  if (process.platform === 'win32' && /\.bat$/i.test(command)) {
    const quote = (value) => `"${String(value).replace(/"/g, '""')}"`;
    // Prefix with `call` so cmd.exe sees a command token before the quoted
    // batch path. With `/s /c`, starting the command string with a quote makes
    // cmd strip the wrong pair of quotes when the SDK path contains spaces.
    const commandLine = `call ${[quote(command), ...runArgs.map(quote)].join(' ')}`;
    executable = process.env.ComSpec || 'cmd.exe';
    runArgs = ['/d', '/s', '/c', commandLine];
    windowsVerbatimArguments = true;
  }

  return await new Promise((resolve, reject) => {
    let output = '';
    let settled = false;
    const child = spawn(executable, runArgs, {
      cwd,
      env: runEnv,
      windowsHide: true,
      windowsVerbatimArguments,
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    const terminateCommandTree = () => {
      if (process.platform === 'win32' && Number.isInteger(child.pid)) {
        const systemRoot = process.env.SystemRoot || 'C:\\Windows';
        const killer = spawn(path.join(systemRoot, 'System32', 'taskkill.exe'), ['/PID', String(child.pid), '/T', '/F'], {
          windowsHide: true,
          stdio: 'ignore',
        });
        killer.once('error', () => { try { child.kill(); } catch { /* child already exited */ } });
        killer.unref();
        return;
      }
      try { child.kill('SIGKILL'); } catch { /* child already exited */ }
    };
    const append = (chunk, stream) => {
      const text = chunk.toString();
      output = (output + text).slice(-maxOutputBytes);
      onOutput(text, stream);
    };
    child.stdout.on('data', (chunk) => append(chunk, 'stdout'));
    child.stderr.on('data', (chunk) => append(chunk, 'stderr'));
    const timer = setTimeout(() => {
      terminateCommandTree();
      if (!settled) {
        settled = true;
        signal?.removeEventListener('abort', abort);
        const error = new Error(`Android SDK commande timed out after ${timeoutMs}ms.`);
        error.code = 'ANDROID_COMMAND_TIMEOUT';
        error.output = output;
        reject(error);
      }
    }, timeoutMs);
    timer.unref?.();
    const abort = () => {
      terminateCommandTree();
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      signal?.removeEventListener('abort', abort);
      const error = new Error('Opération Android annulée.');
      error.code = 'ABORT_ERR';
      signal?.removeEventListener('abort', abort);
      reject(error);
    };
    signal?.addEventListener('abort', abort, { once: true });
    if (signal?.aborted) abort();
    child.once('error', (cause) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      signal?.removeEventListener('abort', abort);
      const error = new Error(`Impossible de lancer l’outil Android (${cause.message}).`);
      error.code = 'ANDROID_COMMAND_START_FAILED';
      error.output = output;
      reject(error);
    });
    child.once('close', (code) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      signal?.removeEventListener('abort', abort);
      if (code === 0) resolve(output);
      else {
        const error = new Error(`La commande Android a échoué (code ${code ?? 'inconnu'}).`);
        error.code = 'ANDROID_COMMAND_FAILED';
        error.output = output;
        reject(error);
      }
    });
    if (input) child.stdin.end(input);
    else child.stdin.end();
  });
}

export async function getEmulatorDiagnostics({ avdName = '' } = {}) {
  const tools = resolveEmulatorSdk();
  if (!tools) return {
    available: false,
    sdkFound: false,
    emulatorInstalled: false,
    imageInstalled: false,
    avdCreated: false,
    sdkManagerFound: false,
    avdManagerFound: false,
    canPrepare: false,
    licensesRequired: false,
    error: 'SDK Android avec émulateur et adb introuvable sur ce PC.',
  };

  let avdCreated = false;
  try {
    const avds = await runAndroidCommand(tools.emulator, ['-list-avds'], { sdk: tools.sdk, timeoutMs: 10000, env: { ANDROID_AVD_HOME: tools.avdHome } });
    avdCreated = avds.split(/\r?\n/).some((name) => name.trim() === avdName);
  } catch { /* le statut ci-dessous signalera les outils manquants */ }

  return {
    available: Boolean(tools.emulatorPackageInstalled && tools.imageInstalled && avdCreated),
    sdkFound: true,
    emulatorInstalled: tools.emulatorPackageInstalled,
    imageInstalled: tools.imageInstalled,
    avdCreated,
    sdkManagerFound: Boolean(tools.sdkManager),
    avdManagerFound: Boolean(tools.avdManager),
    canPrepare: Boolean(
      tools.sdkManager && tools.avdManager
      || tools.emulatorPackageInstalled && tools.imageInstalled && (avdCreated || tools.avdManager),
    ),
    licensesRequired: (!tools.imageInstalled || !tools.emulatorPackageInstalled) && Boolean(tools.sdkManager),
    error: !(
      tools.sdkManager && tools.avdManager
      || tools.emulatorPackageInstalled && tools.imageInstalled && (avdCreated || tools.avdManager)
    )
      ? 'Les outils de ligne de commande Android (sdkmanager et avdmanager) sont requis pour préparer l’émulateur.'
      : '',
  };
}

export async function prepareEmulatorSdk({ projectId, acceptLicenses, onProgress = () => {}, signal }) {
  if (process.platform !== 'win32') {
    const error = new Error('L’émulateur local de Shark est actuellement pris en charge sous Windows 11.');
    error.code = 'EMULATOR_PLATFORM_UNSUPPORTED';
    throw error;
  }
  const tools = resolveEmulatorSdk();
  if (!tools) {
    const error = new Error('Installez d’abord Android Studio ou ajoutez Android SDK et Platform Tools à ce PC.');
    error.code = 'EMULATOR_SDK_MISSING';
    throw error;
  }
  const avdName = emulatorAvdName(projectId);
  if ((!tools.sdkManager || !tools.avdManager) && (!tools.imageInstalled || !tools.emulatorPackageInstalled)) {
    const error = new Error('Les outils de ligne de commande Android (sdkmanager et avdmanager) sont requis pour préparer l’émulateur.');
    error.code = 'EMULATOR_COMMAND_LINE_TOOLS_MISSING';
    throw error;
  }
  const missing = [];
  if (!tools.emulatorPackageInstalled) missing.push('emulator');
  if (!tools.imageInstalled) missing.push(EMULATOR_IMAGE);
  if (missing.length && !acceptLicenses) {
    const error = new Error('Acceptez les licences Android avant de télécharger les composants de l’émulateur.');
    error.code = 'EMULATOR_LICENSE_REQUIRED';
    throw error;
  }

  await fsPromisesMkdir(tools.avdHome);
  if (missing.length) {
    onProgress({ stage: 'Vérification des licences Android…', progress: 8 });
    await runAndroidCommand(tools.sdkManager, [`--sdk_root=${tools.sdk}`, '--licenses'], {
      sdk: tools.sdk, input: 'y\n'.repeat(80), timeoutMs: 10 * 60 * 1000, signal,
    });
    onProgress({ stage: 'Téléchargement de l’image Android 36 et des outils…', progress: 18 });
    let outputLines = 0;
    await runAndroidCommand(tools.sdkManager, [`--sdk_root=${tools.sdk}`, '--install', ...missing], {
      sdk: tools.sdk,
      input: 'y\n'.repeat(80),
      timeoutMs: 60 * 60 * 1000,
      signal,
      onOutput(chunk) {
        outputLines += (chunk.match(/\r?\n/g) || []).length;
        onProgress({ stage: 'Installation des composants Android…', progress: Math.min(72, 20 + Math.floor(outputLines / 3)) });
      },
    });
  }

  if (signal?.aborted) {
    const error = new Error('Préparation de l’émulateur Android annulée.');
    error.code = 'ABORT_ERR';
    throw error;
  }
  const refreshedTools = resolveEmulatorSdk();
  if (!refreshedTools?.imageInstalled || !refreshedTools?.emulatorPackageInstalled) {
    const error = new Error('L’image Android 36 ne s’est pas installée correctement.');
    error.code = 'EMULATOR_IMAGE_INSTALL_FAILED';
    throw error;
  }
  let avds = '';
  try { avds = await runAndroidCommand(refreshedTools.emulator, ['-list-avds'], { sdk: refreshedTools.sdk, timeoutMs: 10000, env: { ANDROID_AVD_HOME: refreshedTools.avdHome } }); } catch {}
  if (!avds.split(/\r?\n/).some((name) => name.trim() === avdName)) {
    onProgress({ stage: 'Création du téléphone virtuel Shark…', progress: 78 });
    await runAndroidCommand(refreshedTools.avdManager, [
      'create', 'avd', '--force', '--name', avdName,
      '--package', EMULATOR_IMAGE, '--device', 'pixel_7',
    ], { sdk: refreshedTools.sdk, input: 'no\n', timeoutMs: 120000, env: { ANDROID_AVD_HOME: refreshedTools.avdHome }, signal });
  }
  onProgress({ stage: 'Composants Android prêts.', progress: 84 });
  return refreshedTools;
}

const fsPromisesMkdir = async (directory) => {
  const fsPromises = await import('node:fs/promises');
  await fsPromises.mkdir(directory, { recursive: true });
};
