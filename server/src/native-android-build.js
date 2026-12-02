import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import { createReadStream, createWriteStream, existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { config } from './config.js';
import { GRADLE_VERSION, GRADLE_DISTRIBUTION_SHA256, VERIFIED_GRADLE_DISTRIBUTIONS } from './engine/gradle-toolchain.js';
import { nativeIntroExplicitlyExcluded, normalizeNativeAndroidFiles, stripNativeAndroidWebFiles, validateNativeAndroidFiles } from './engine/native-android.js';
import { createAndroidBuildEnvironment, inspectAndroidToolchain } from './engine/android-toolchain.js';
import { projectFilenameSlug } from './engine/branding.js';
import { log, safeError } from './logger.js';

const gradleSetupPromises = new Map();
let activeNativeBuilds = 0;
const nativeBuildQueue = [];

function abortedBuildError() {
  const error = new Error('La compilation a été annulée car le projet a été supprimé.');
  error.name = 'AbortError';
  error.buildKind = 'aborted';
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

async function acquireBuildSlot(signal) {
  throwIfAborted(signal);
  if (activeNativeBuilds < 1) {
    activeNativeBuilds++;
    return;
  }
  if (nativeBuildQueue.length >= 4) throw new Error('La file des compilations Android natives est pleine. Réessayez dans quelques minutes.');
  await new Promise((resolve, reject) => {
    const waiter = {
      resolve: () => { signal?.removeEventListener('abort', waiter.abort); resolve(); },
      abort: () => {
        const index = nativeBuildQueue.indexOf(waiter);
        if (index >= 0) nativeBuildQueue.splice(index, 1);
        reject(abortedBuildError());
      },
    };
    nativeBuildQueue.push(waiter);
    signal?.addEventListener('abort', waiter.abort, { once: true });
  });
}

function releaseBuildSlot() {
  const next = nativeBuildQueue.shift();
  if (next) next.resolve();
  else activeNativeBuilds = Math.max(0, activeNativeBuilds - 1);
}

export function nativeAndroidBuildDiagnostics() {
  const toolchain = inspectAndroidToolchain({ apiLevel: 37, minimumBuildToolsMajor: 37 });
  const gradleExecutable = path.join(config.dataDir, 'build-tools', `gradle-${GRADLE_VERSION}`, 'bin', process.platform === 'win32' ? 'gradle.bat' : 'gradle');
  const available = toolchain.javaAvailable && toolchain.androidPlatformFound && toolchain.androidBuildToolsFound;
  const missing = [];
  if (!toolchain.javaAvailable) missing.push('Java 17');
  if (!toolchain.androidSdkFound) missing.push('SDK Android');
  else if (!toolchain.androidPlatformFound) missing.push('Android SDK Platform 37');
  if (toolchain.androidSdkFound && !toolchain.androidBuildToolsFound) missing.push('Android SDK Build Tools 37.0.0 ou plus récent');
  return {
    available,
    javaAvailable: toolchain.javaAvailable,
    javaMajorVersion: toolchain.javaMajorVersion,
    androidSdkFound: toolchain.androidSdkFound,
    platformInstalled: toolchain.androidPlatformFound,
    platformVersion: toolchain.androidPlatform,
    buildToolsInstalled: toolchain.androidBuildToolsFound,
    buildToolsVersion: toolchain.androidBuildTools,
    gradleVersion: GRADLE_VERSION,
    gradleDistributionCached: existsSync(gradleExecutable),
    sdkPath: toolchain.androidSdkPath,
    javaManaged: toolchain.javaManaged,
    androidSdkManaged: toolchain.androidSdkManaged,
    missing,
  };
}
export function canAutoRepairNativeAndroidBuild(error) {
  if (error?.buildKind === 'project-validation') return true;
  if (error?.buildKind !== 'gradle') return false;
  const details = `${error.message || ''}\n${error.buildLog || ''}`;
  return !/(?:could not resolve (?:all )?files|could not (?:find|download|get)|unknown host|connection timed out|connect timed out|read timed out|network is unreachable|no space left|sdk location not found|failed to install|license for package .* not accepted|permission denied|(?:http|status code)\s*40[13]|unauthorized|authentication failed|outofmemoryerror|java heap space)/i.test(details);
}

function binaryBytes(value) {
  const match = String(value || '').match(/^data:[^;,]+;base64,([\s\S]*)$/i);
  return match ? Buffer.from(match[1], 'base64') : Buffer.from(String(value ?? ''), 'utf8');
}

async function hashFile(file) {
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(file)) hash.update(chunk);
  return hash.digest('hex');
}

function powershellQuote(value) {
  return `'${String(value).replaceAll("'", "''")}'`;
}

function downloadWithWindows(url, destination, timeoutMs) {
  const seconds = Math.max(30, Math.ceil(timeoutMs / 1000));
  const script = `$ErrorActionPreference='Stop'; $ProgressPreference='SilentlyContinue'; Invoke-WebRequest -Uri ${powershellQuote(url)} -OutFile ${powershellQuote(destination)} -TimeoutSec ${seconds}`;
  return new Promise((resolve, reject) => {
    const child = spawn('powershell.exe', ['-NoLogo', '-NoProfile', '-NonInteractive', '-Command', script], {
      windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'],
    });
    let errorText = '';
    let timedOut = false;
    const timer = setTimeout(() => { timedOut = true; child.kill(); }, timeoutMs);
    child.stderr.on('data', (chunk) => { errorText = (errorText + chunk.toString()).slice(-4000); });
    child.once('error', (error) => {
      clearTimeout(timer);
      reject(new Error(`Le téléchargement Windows de Gradle n’a pas pu démarrer (${error.message}).`, { cause: error }));
    });
    child.once('close', (code) => {
      clearTimeout(timer);
      if (timedOut) reject(new Error('Le téléchargement Windows de Gradle a dépassé le délai maximal.'));
      else if (code === 0) resolve();
      else reject(new Error(`Le téléchargement Windows de Gradle a échoué (code ${code ?? 'inconnu'}).${errorText ? ` ${errorText.trim()}` : ''}`));
    });
  });
}

async function download(url, destination, timeoutMs = 8 * 60 * 1000) {
  let response;
  try { response = await fetch(url, { signal: AbortSignal.timeout(timeoutMs), redirect: 'follow' }); }
  catch (error) {
    if (process.platform !== 'win32') throw error;
    await downloadWithWindows(url, destination, timeoutMs);
    return hashFile(destination);
  }
  if (!response.ok) throw new Error(`Téléchargement du composant Android impossible (HTTP ${response.status}).`);
  if (!response.body || new URL(response.url || url).protocol !== 'https:') throw new Error('Le téléchargement Gradle n’utilise pas une connexion HTTPS valide.');
  const hash = createHash('sha256');
  const body = Readable.fromWeb(response.body);
  body.on('data', (chunk) => hash.update(chunk));
  try {
    await pipeline(body, createWriteStream(destination, { flags: 'w' }));
    return hash.digest('hex');
  } catch (error) {
    await fs.rm(destination, { force: true }).catch(() => {});
    if (process.platform === 'win32') {
      await downloadWithWindows(url, destination, timeoutMs);
      return hashFile(destination);
    }
    throw new Error(`Le téléchargement Gradle a été interrompu (${error.message}).`, { cause: error });
  }
}

function androidProjectError(message) {
  const error = new Error(message);
  error.buildKind = 'project-validation';
  return error;
}

function compareVersion(left, right) {
  const a = left.split('.').map(Number);
  const b = right.split('.').map(Number);
  for (let index = 0; index < Math.max(a.length, b.length); index++) {
    const difference = (a[index] || 0) - (b[index] || 0);
    if (difference) return Math.sign(difference);
  }
  return 0;
}

async function resolveProjectGradle(files) {
  const wrapperText = String(files['gradle/wrapper/gradle-wrapper.properties'] || '');
  const properties = new Map();
  for (const line of wrapperText.split(/\r?\n/u)) {
    const value = line.trim();
    if (!value || value.startsWith('#') || value.startsWith('!')) continue;
    const separator = value.indexOf('=');
    if (separator < 1) continue;
    properties.set(value.slice(0, separator).trim(), value.slice(separator + 1).trim().replace(/\\:/g, ':'));
  }
  const distributionUrl = properties.get('distributionUrl') || '';
  let parsedUrl;
  try { parsedUrl = new URL(distributionUrl); } catch { throw androidProjectError('Le Gradle Wrapper doit référencer une distribution Gradle officielle valide.'); }
  const match = parsedUrl.pathname.match(/^\/distributions\/gradle-(\d+\.\d+\.\d+)-bin\.zip$/u);
  if (parsedUrl.protocol !== 'https:' || parsedUrl.hostname !== 'services.gradle.org' || parsedUrl.search || parsedUrl.hash || !match) {
    throw androidProjectError('Le Gradle Wrapper doit utiliser une version stable publiée sur services.gradle.org.');
  }
  const version = match[1];
  const declaredSha256 = (properties.get('distributionSha256Sum') || '').toLowerCase();
  if (!/^[a-f0-9]{64}$/u.test(declaredSha256)) {
    throw androidProjectError('Le Gradle Wrapper doit contenir le checksum SHA-256 officiel de sa distribution.');
  }

  const rootGradle = String(files['build.gradle.kts'] || files['build.gradle'] || '');
  const agpVersion = rootGradle.match(/(?:id\s*\(\s*["']com\.android\.application["']\s*\)|id\s*["']com\.android\.application["'])\s*version\s*["'](\d+\.\d+\.\d+)["']/u)?.[1] || '';
  if (agpVersion.startsWith('9.6.') && compareVersion(version, '9.8.2') < 0) {
    throw androidProjectError(`Android Gradle Plugin ${agpVersion} exige Gradle 9.8.2 ou plus récent; le projet déclare Gradle ${version}.`);
  }

  let expectedSha256 = VERIFIED_GRADLE_DISTRIBUTIONS[version] || '';
  if (!expectedSha256) {
    const checksumUrl = `https://services.gradle.org/distributions/gradle-${version}-bin.zip.sha256`;
    let response;
    try { response = await fetch(checksumUrl, { signal: AbortSignal.timeout(15000), redirect: 'error' }); }
    catch (error) {
      const failure = new Error(`Impossible de vérifier le checksum officiel de Gradle ${version} (${error.message}).`);
      failure.buildKind = 'environment';
      throw failure;
    }
    if (!response.ok) {
      const failure = new Error(`Le checksum officiel de Gradle ${version} est indisponible (HTTP ${response.status}).`);
      failure.buildKind = 'environment';
      throw failure;
    }
    expectedSha256 = (await response.text()).trim().match(/^[a-f0-9]{64}/iu)?.[0]?.toLowerCase() || '';
  }
  if (!expectedSha256 || declaredSha256 !== expectedSha256) {
    throw androidProjectError(`Le checksum du Gradle Wrapper ${version} ne correspond pas à celui publié par Gradle.`);
  }
  return { version, expectedSha256, agpVersion };
}

async function installGradle({ version, expectedSha256 }, onProgress) {
  const root = path.join(config.dataDir, 'build-tools');
  const distribution = path.join(root, `gradle-${version}`);
  const executable = path.join(distribution, 'bin', process.platform === 'win32' ? 'gradle.bat' : 'gradle');
  await fs.mkdir(root, { recursive: true });
  const zipPath = path.join(root, `gradle-${version}-bin.zip`);
  const checksumPath = `${zipPath}.sha256`;
  const cachedChecksum = await fs.readFile(checksumPath, 'utf8').catch(() => '');
  if (existsSync(executable) && cachedChecksum.trim().toLowerCase() === expectedSha256) return executable;

  onProgress({ stage: 'Préparation de Gradle…', progress: 18 });
  let actual = existsSync(zipPath) ? await hashFile(zipPath).catch(() => '') : '';
  if (actual !== expectedSha256) {
    await fs.rm(zipPath, { force: true });
    actual = await download(`https://services.gradle.org/distributions/gradle-${version}-bin.zip`, zipPath);
  }
  if (actual !== expectedSha256) {
    await fs.rm(zipPath, { force: true });
    throw new Error(`Le ZIP Gradle ${version} ne correspond pas au SHA-256 officiel; aucune compilation n’a été lancée.`);
  }
  await fs.rm(distribution, { recursive: true, force: true });
  onProgress({ stage: 'Installation de Gradle vérifié…', progress: 24 });
  await runProcess('tar', ['-xf', zipPath, '-C', root], { cwd: root, timeoutMs: 3 * 60 * 1000 });
  const extracted = path.join(distribution, 'bin', process.platform === 'win32' ? 'gradle.bat' : 'gradle');
  if (!existsSync(extracted)) throw new Error('L’archive Gradle officielle ne contient pas le lanceur attendu.');
  await fs.chmod(extracted, 0o755).catch(() => {});
  await fs.writeFile(checksumPath, `${expectedSha256}\n`, 'utf8');
  return executable;
}

async function ensureGradle(gradleConfiguration, onProgress) {
  const key = `${gradleConfiguration.version}:${gradleConfiguration.expectedSha256}`;
  if (!gradleSetupPromises.has(key)) {
    const setup = installGradle(gradleConfiguration, onProgress).finally(() => gradleSetupPromises.delete(key));
    gradleSetupPromises.set(key, setup);
  }
  return gradleSetupPromises.get(key);
}

function persistentWorkspaceFor(projectId) {
  const token = createHash('sha256').update(String(projectId || '')).digest('hex');
  const root = path.join(config.dataDir, 'android-build-workspaces', token);
  return { root, manifest: `${root}.files.json` };
}

async function syncPersistentWorkspace(root, manifestPath, files) {
  const current = Object.keys(files);
  const previous = await fs.readFile(manifestPath, 'utf8').then((value) => JSON.parse(value)).catch(() => []);
  const currentSet = new Set(current);
  for (const relative of Array.isArray(previous) ? previous : []) {
    const name = String(relative).replace(/\\/g, '/');
    if (currentSet.has(name) || !/^[\w./-]{1,180}$/.test(name) || name.split('/').some((part) => !part || part === '.' || part === '..')) continue;
    const destination = path.resolve(root, ...name.split('/'));
    if (!destination.startsWith(`${root}${path.sep}`)) continue;
    await fs.rm(destination, { force: true });
    let parent = path.dirname(destination);
    while (parent.startsWith(`${root}${path.sep}`)) {
      try { await fs.rmdir(parent); } catch { break; }
      parent = path.dirname(parent);
    }
  }
  for (const [relative, content] of Object.entries(files)) {
    const name = String(relative).replace(/\\/g, '/');
    if (!/^[\w./-]{1,180}$/.test(name) || name.split('/').some((part) => !part || part === '.' || part === '..')) throw new Error(`Chemin de fichier Android invalide : ${name}`);
    const destination = path.resolve(root, ...name.split('/'));
    if (!destination.startsWith(`${root}${path.sep}`)) throw new Error('Un chemin de fichier Android sort du projet.');
    await fs.mkdir(path.dirname(destination), { recursive: true });
    await fs.writeFile(destination, binaryBytes(content));
  }
  await fs.writeFile(manifestPath, JSON.stringify(current), 'utf8');
}

export async function removeNativeAndroidBuildWorkspace(projectId) {
  if (!projectId) return;
  const { root, manifest } = persistentWorkspaceFor(projectId);
  await Promise.all([
    fs.rm(root, { recursive: true, force: true }),
    fs.rm(manifest, { force: true }),
  ]);
}

function runProcess(command, args, { cwd, env = process.env, timeoutMs = 30 * 60 * 1000, onOutput, failureKind = 'environment', signal = null } = {}) {
  return new Promise((resolve, reject) => {
    const windowsBatch = process.platform === 'win32' && /\.bat$/i.test(command);
    const executable = windowsBatch ? (process.env.ComSpec || 'cmd.exe') : command;
    const finalArgs = windowsBatch
      ? ['/d', '/c', `call "${command}" ${args.map((arg) => `"${String(arg).replace(/"/g, '""')}"`).join(' ')}`]
      : args;
    const child = spawn(executable, finalArgs, {
      cwd, env, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'], windowsVerbatimArguments: windowsBatch,
    });
    let logs = '';
    let settled = false;
    let timedOut = false;
    const terminate = () => {
      if (process.platform === 'win32' && child.pid) {
        const killer = spawn('taskkill.exe', ['/PID', String(child.pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore' });
        killer.on('error', () => child.kill('SIGKILL'));
        killer.on('close', (code) => { if (code !== 0) child.kill('SIGKILL'); });
      } else child.kill('SIGTERM');
    };
    const onAbort = () => terminate();
    const timer = setTimeout(() => { timedOut = true; terminate(); }, timeoutMs);
    const cleanup = () => {
      clearTimeout(timer);
      signal?.removeEventListener('abort', onAbort);
    };
    signal?.addEventListener('abort', onAbort, { once: true });
    if (signal?.aborted) onAbort();
    const capture = (chunk) => {
      const text = String(chunk);
      logs = (logs + text).slice(-60000);
      onOutput?.(text);
    };
    child.stdout.on('data', capture);
    child.stderr.on('data', capture);
    child.on('error', (error) => {
      if (settled) return;
      settled = true;
      cleanup();
      const failure = new Error(`Impossible de lancer Gradle (${error.message}).`);
      failure.buildKind = failureKind;
      reject(failure);
    });
    child.on('close', (code, processSignal) => {
      if (settled) return;
      settled = true;
      cleanup();
      if (signal?.aborted) {
        reject(abortedBuildError());
        return;
      }
      if (timedOut) {
        const failure = new Error('La tâche Gradle Android a dépassé son délai maximal.');
        failure.buildKind = 'timeout';
        failure.buildLog = logs.slice(-60000);
        reject(failure);
        return;
      }
      if (code === 0) resolve(logs);
      else {
        const lines = logs.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
        const diagnostics = lines.filter((line) => /^(?:e: |w: )|\.kt:\d+:\d+|^> Task .* FAILED|^Execution failed for task|^Caused by:/.test(line));
        const failureIndex = lines.findIndex((line) => line.startsWith('* What went wrong:'));
        let failureSummary = [];
        if (failureIndex >= 0) {
          for (let index = failureIndex; index < lines.length && failureSummary.length < 12; index++) {
            if (index > failureIndex && lines[index].startsWith('* ')) break;
            failureSummary.push(lines[index]);
          }
        }
        const detail = [...new Set([...diagnostics.slice(0, 40), ...failureSummary, ...lines.slice(-8)])].join('\n');
        const failure = new Error(processSignal ? 'La tâche Gradle Android a été interrompue.' : `Gradle a échoué (code ${code ?? 'inconnu'}).\n${detail || 'Consultez les fichiers Gradle du projet et les dépendances SDK.'}`);
        failure.buildKind = processSignal ? 'timeout' : failureKind;
        failure.buildLog = logs.slice(-60000);
        failure.exitCode = code;
        reject(failure);
      }
    });
  });
}

async function withNativeAndroidWorkspace(project, onProgress, run, { requestId = null, operation = 'build', signal = null, persistentWorkspace = false } = {}) {
  throwIfAborted(signal);
  if (project.target !== 'android-native') throw new Error('Cette opération exige un projet Android natif Kotlin.');
  const diagnostics = nativeAndroidBuildDiagnostics();
  if (!diagnostics.available) throw new Error(`Configuration Android incomplète : installez ${diagnostics.missing.join(', ')} puis redémarrez Shark.`);
  const files = stripNativeAndroidWebFiles(normalizeNativeAndroidFiles(project.files && Object.keys(project.files).length ? project.files : {}));
  const gradleConfiguration = await resolveProjectGradle(files);
  throwIfAborted(signal);
  log('info', 'android.gradle.selected', {
    requestId,
    projectId: project.id,
    operation,
    agpVersion: gradleConfiguration.agpVersion || null,
    gradleVersion: gradleConfiguration.version,
    javaMajorVersion: diagnostics.javaMajorVersion,
    androidPlatform: diagnostics.platformVersion,
    androidBuildTools: diagnostics.buildToolsVersion,
    fileCount: Object.keys(files).length,
  });
  const initialPrompt = (project.messages || []).find((message) => message.role === 'user' && !message.conversation)?.content || '';
  const issues = validateNativeAndroidFiles(files, true, { appExperience: true, skipIntro: nativeIntroExplicitlyExcluded(initialPrompt) });
  if (issues.length) {
    const error = new Error(`Le projet Android est incomplet : ${issues[0]}`);
    error.buildKind = 'project-validation';
    throw error;
  }
  if (Object.keys(files).length > 500) throw new Error('Le projet dépasse 500 fichiers; réduisez-le avant compilation.');
  const totalBytes = Object.values(files).reduce((sum, value) => sum + binaryBytes(value).length, 0);
  if (totalBytes > 64 * 1024 * 1024) throw new Error('Le projet dépasse la limite de 64 Mo de compilation.');
  await acquireBuildSlot(signal);
  let tempDir = '';
  try {
    throwIfAborted(signal);
    let root;
    if (persistentWorkspace) {
      const workspace = persistentWorkspaceFor(project.id);
      root = path.resolve(workspace.root);
      await fs.mkdir(root, { recursive: true });
      await syncPersistentWorkspace(root, workspace.manifest, files);
    } else {
      tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'shark-android-native-'));
      root = path.resolve(tempDir);
      for (const [relative, content] of Object.entries(files)) {
        throwIfAborted(signal);
        const name = String(relative).replace(/\\/g, '/');
        if (!/^[\w./-]{1,180}$/.test(name) || name.split('/').some((part) => !part || part === '.' || part === '..')) throw new Error(`Chemin de fichier Android invalide : ${name}`);
        const destination = path.resolve(root, ...name.split('/'));
        if (!destination.startsWith(`${root}${path.sep}`)) throw new Error('Un chemin de fichier Android sort du projet.');
        await fs.mkdir(path.dirname(destination), { recursive: true });
        await fs.writeFile(destination, binaryBytes(content));
      }
    }
    const gradleProgress = (update) => { if (!signal?.aborted) onProgress?.(update); };
    const executable = await raceWithAbort(ensureGradle(gradleConfiguration, gradleProgress), signal);
    throwIfAborted(signal);
    const safeEnv = Object.fromEntries(Object.entries(process.env).filter(([name]) =>
      !/(?:API[_-]?KEY|TOKEN|SECRET|PASSWORD|CREDENTIAL|PRIVATE[_-]?KEY|ACCESS[_-]?KEY)/i.test(name)));
    const env = createAndroidBuildEnvironment(safeEnv, diagnostics.sdkPath);
    return await run({ root, executable, env, diagnostics, files });
  } finally {
    if (tempDir) await fs.rm(tempDir, { recursive: true, force: true }).catch(() => {});
    releaseBuildSlot();
  }
}

export async function buildNativeAndroidArtifact(project, onProgress = () => {}, onOutput = () => {}, { requestId = null, signal = null, persistentWorkspace = false } = {}) {
  const startedAt = Date.now();
  try {
    const result = await withNativeAndroidWorkspace(project, onProgress, async ({ root, executable, env }) => {
    onProgress({ stage: 'Compilation Android debug…', progress: 32 });
    let taskCount = 0;
    log('info', 'android.gradle.command.started', { requestId, projectId: project.id, task: 'assembleDebug' });
    await runProcess(executable, ['--no-daemon', '--stacktrace', 'assembleDebug'], {
      cwd: root,
      env,
      timeoutMs: 30 * 60 * 1000,
      failureKind: 'gradle',
      signal,
      onOutput: (chunk) => {
        onOutput(chunk);
        const completedTasks = [...chunk.matchAll(/> Task /g)].length;
        if (completedTasks) {
          taskCount += completedTasks;
          onProgress({ stage: 'Compilation Android debug…', progress: Math.min(94, 34 + taskCount * 2) });
        }
      },
    });
    const apkPath = path.join(root, 'app', 'build', 'outputs', 'apk', 'debug', 'app-debug.apk');
    const buffer = await fs.readFile(apkPath).catch(() => null);
    if (!buffer?.length) {
      const error = new Error('Gradle a terminé sans produire app-debug.apk. Vérifiez la configuration de votre module app.');
      error.buildKind = 'project-validation';
      throw error;
    }
    onProgress({ stage: 'APK debug prêt à installer', progress: 100 });
    return { buffer, filename: `${projectFilenameSlug(project.name, 'shark-app')}-debug.apk`, contentType: 'application/vnd.android.package-archive' };
    }, { requestId, operation: 'apk-build', signal, persistentWorkspace });
    log('info', 'android.apk.completed', { requestId, projectId: project.id, durationMs: Date.now() - startedAt, artifactBytes: result.buffer.length });
    return result;
  } catch (error) {
    log(error.buildKind === 'environment' ? 'warn' : 'error', 'android.apk.failed', { requestId, projectId: project.id, durationMs: Date.now() - startedAt, ...safeError(error) });
    throw error;
  }
}

export async function runNativeAndroidGradleTask(project, action, onProgress = () => {}, onOutput = () => {}, { requestId = null, signal = null } = {}) {
  const tasks = {
    clean: { args: ['clean'], stage: 'Nettoyage des fichiers de compilation Android…', done: 'Nettoyage Android terminé.' },
    sync: { args: ['help', '--task', 'assembleDebug'], stage: 'Synchronisation du projet Gradle Android…', done: 'Synchronisation Gradle terminée.' },
  };
  const operation = tasks[action];
  if (!operation) throw new Error('Action Gradle Android non prise en charge.');
  const startedAt = Date.now();
  try {
    const result = await withNativeAndroidWorkspace(project, onProgress, async ({ root, executable, env }) => {
      onProgress({ stage: operation.stage, progress: 35 });
      log('info', 'android.gradle.command.started', { requestId, projectId: project.id, task: operation.args.join(' '), action });
      let taskCount = 0;
      const output = await runProcess(executable, ['--no-daemon', '--stacktrace', ...operation.args], {
        cwd: root,
        env,
        timeoutMs: 30 * 60 * 1000,
        failureKind: 'gradle',
        signal,
        onOutput(chunk) {
          onOutput(chunk);
          const completedTasks = [...chunk.matchAll(/> Task /g)].length;
          if (completedTasks) {
            taskCount += completedTasks;
            onProgress({ stage: operation.stage, progress: Math.min(94, 38 + taskCount * 3) });
          }
        },
      });
      return { output, stage: operation.done, data: { action } };
    }, { requestId, operation: `emulator-${action}`, signal, persistentWorkspace: true });
    log('info', 'android.gradle.command.completed', { requestId, projectId: project.id, action, durationMs: Date.now() - startedAt });
    return result;
  } catch (error) {
    log(error.buildKind === 'environment' ? 'warn' : 'error', 'android.gradle.command.failed', { requestId, projectId: project.id, action, durationMs: Date.now() - startedAt, ...safeError(error) });
    throw error;
  }
}

function connectedAndroidDevices(sdkPath) {
  const adb = path.join(sdkPath, 'platform-tools', process.platform === 'win32' ? 'adb.exe' : 'adb');
  const result = spawnSync(adb, ['devices'], { encoding: 'utf8', windowsHide: true, timeout: 10000 });
  if (result.error || result.status !== 0) {
    const error = new Error(`Impossible de vérifier les appareils Android connectés avec adb${result.error ? ` (${result.error.message})` : ''}.`);
    error.buildKind = 'environment';
    throw error;
  }
  return `${result.stdout || ''}\n${result.stderr || ''}`
    .split(/\r?\n/).map((line) => line.trim())
    .filter((line) => /^\S+\s+device(?:\s|$)/.test(line))
    .map((line) => line.split(/\s+/)[0]);
}

async function findXmlReports(directory, matches = []) {
  const entries = await fs.readdir(directory, { withFileTypes: true }).catch(() => []);
  for (const entry of entries) {
    const target = path.join(directory, entry.name);
    if (entry.isDirectory()) await findXmlReports(target, matches);
    else if (entry.isFile() && entry.name.toLowerCase().endsWith('.xml')) matches.push(target);
    if (matches.length >= 2000) break;
  }
  return matches;
}

async function summarizeTestReports(reportRoots) {
  const reportPaths = [];
  for (const root of reportRoots) reportPaths.push(...await findXmlReports(root));
  let tests = 0;
  let failures = 0;
  let errors = 0;
  let skipped = 0;
  let reports = 0;
  for (const reportPath of [...new Set(reportPaths)]) {
    const xml = await fs.readFile(reportPath, 'utf8').catch(() => '');
    const root = xml.match(/<(testsuite|testsuites)\b([^>]*)>/i);
    if (!root) continue;
    const attrs = root[2];
    const read = (name) => Number(attrs.match(new RegExp(`\\b${name}="(\\d+)"`, 'i'))?.[1] || 0);
    tests += read('tests');
    failures += read('failures');
    errors += read('errors');
    skipped += read('skipped');
    reports++;
  }
  return { tests, executed: Math.max(0, tests - skipped), failures, errors, skipped, reports };
}

export async function runNativeAndroidTests(project, { instrumented = false, locale = 'fr', onProgress = () => {}, onOutput = () => {}, requestId = null, signal = null } = {}) {
  const task = instrumented ? 'connectedDebugAndroidTest' : 'testDebugUnitTest';
  const startedAt = Date.now();
  try {
    if (instrumented) {
      const diagnostics = nativeAndroidBuildDiagnostics();
      if (!diagnostics.androidSdkFound) {
        const error = new Error(locale === 'en' ? 'The Android SDK is not available; connected instrumentation tests cannot start.' : locale === 'ar' ? 'حزمة Android SDK غير متاحة، لذلك لا يمكن بدء الاختبارات على جهاز.' : 'Le SDK Android est introuvable; les tests instrumentés ne peuvent pas démarrer.');
        error.buildKind = 'environment';
        throw error;
      }
      const devices = connectedAndroidDevices(diagnostics.sdkPath);
      if (!devices.length) {
        const message = locale === 'en'
          ? 'No Android emulator or device is ready. Start one or connect a USB device, then rerun the instrumented tests.'
          : locale === 'ar'
            ? 'لا يوجد محاكي أو جهاز Android جاهز. شغّل محاكيًا أو وصّل جهازًا عبر USB ثم أعد الاختبارات.'
            : 'Aucun émulateur ou appareil Android prêt n’est connecté. Démarrez-en un ou connectez un appareil USB, puis relancez les tests instrumentés.';
        const error = new Error(message);
        error.buildKind = 'environment';
        throw error;
      }
    }
    const result = await withNativeAndroidWorkspace(project, onProgress, async ({ root, executable, env }) => {
    onProgress({ stage: instrumented ? 'Tests Android sur appareil connecté…' : 'Tests unitaires Kotlin…', progress: 32 });
    let taskCount = 0;
    log('info', 'android.gradle.command.started', { requestId, projectId: project.id, task });
    const logs = await runProcess(executable, ['--no-daemon', '--stacktrace', task], {
      cwd: root,
      env,
      timeoutMs: 30 * 60 * 1000,
      failureKind: 'gradle',
      signal,
      onOutput: (chunk) => {
        onOutput(chunk);
        const completedTasks = [...chunk.matchAll(/> Task /g)].length;
        if (completedTasks) {
          taskCount += completedTasks;
          onProgress({ stage: instrumented ? 'Tests Android sur appareil connecté…' : 'Tests unitaires Kotlin…', progress: Math.min(94, 34 + taskCount * 2) });
        }
      },
    });
    const reportRoots = instrumented
      ? [path.join(root, 'app', 'build', 'outputs', 'androidTest-results')]
      : [path.join(root, 'app', 'build', 'test-results', 'testDebugUnitTest')];
    const summary = await summarizeTestReports(reportRoots);
    if (summary.tests < 1 || summary.executed < 1) {
      const message = locale === 'en'
        ? `Gradle completed ${task} without a JUnit report or any discovered tests. Add Kotlin tests to the correct source set before treating this check as successful.`
        : locale === 'ar'
          ? `اكتمل Gradle للمهمة ${task} دون تقرير JUnit أو اختبارات منفذة. أضف اختبارات Kotlin إلى source set المناسب قبل اعتبار الفحص ناجحًا.`
          : `Gradle a terminé ${task} sans rapport de test ni test exécuté. Ajoutez des tests Kotlin dans le bon source set avant de présenter ce contrôle comme réussi.`;
      const error = new Error(message);
      error.buildKind = 'project-validation';
      error.buildLog = logs;
      throw error;
    }
    if (summary.failures + summary.errors > 0) {
      const message = locale === 'en'
        ? `${summary.failures + summary.errors} Android test(s) failed out of ${summary.tests}. Review the JUnit report and Gradle output.`
        : locale === 'ar'
          ? `فشل ${summary.failures + summary.errors} من اختبارات Android البالغ عددها ${summary.tests}. راجع تقرير JUnit ومخرجات Gradle.`
          : `${summary.failures + summary.errors} test(s) Android en échec sur ${summary.tests}. Consultez le rapport JUnit et la sortie Gradle.`;
      const error = new Error(message);
      error.buildKind = 'project-validation';
      error.buildLog = logs;
      throw error;
    }
    onProgress({ stage: `${summary.executed} test(s) Android exécuté(s)`, progress: 100 });
    return { task, summary, logs, reportFiles: summary.reports };
    }, { requestId, operation: task, signal });
    log('info', 'android.tests.completed', { requestId, projectId: project.id, task, durationMs: Date.now() - startedAt, summary: result.summary });
    return result;
  } catch (error) {
    log(error.buildKind === 'environment' ? 'warn' : 'error', 'android.tests.failed', { requestId, projectId: project.id, task, durationMs: Date.now() - startedAt, ...safeError(error) });
    throw error;
  }
}
