import { spawn } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { createConnection } from 'node:net';
import fs from 'node:fs/promises';
import path from 'node:path';
import { config } from '../config.js';
import { buildNativeAndroidArtifact, removeNativeAndroidBuildWorkspace, runNativeAndroidGradleTask } from '../native-android-build.js';
import { log, safeError } from '../logger.js';
import { emulatorAvdName, getEmulatorDiagnostics, legacyProjectAvdName, prepareEmulatorSdk, resolveEmulatorSdk, runAndroidCommand } from './adb.js';
import { findUiElementAt } from './ui-tree.js';

const jobs = new Map();
const EMULATOR_BOOT_TIMEOUT_MS = 8 * 60 * 1000;
const CLEAN_EMULATOR_SNAPSHOT = 'shark-clean-device';
const emulatorDisplayProfiles = {
  phone: { width: 1080, height: 1920, density: 420 },
  tablet: { width: 1600, height: 2560, density: 240 },
  tv: { width: 1080, height: 1920, density: 160 },
};
let emulatorProcess = null;
let emulatorSerial = '';
let emulatorProjectId = '';
let emulatorOwnerId = '';
let deviceReady = false;
let emulatorError = '';
let emulatorErrorProjectId = '';
let activeStartupJob = '';
const activeEmulatorStateFile = path.join(config.dataDir, 'emulator', 'active-device.json');
const adoptedEmulatorProcess = { exitCode: null, killed: false, adopted: true };

function emulatorConsoleIsReachable(serial, timeoutMs = 1500) {
  const port = Number(String(serial).match(/^emulator-(\d+)$/)?.[1]);
  if (!Number.isInteger(port)) return Promise.resolve(false);
  return new Promise((resolve) => {
    let settled = false;
    const socket = createConnection({ host: '127.0.0.1', port });
    const finish = (reachable) => {
      if (settled) return;
      settled = true;
      socket.destroy();
      resolve(reachable);
    };
    socket.setTimeout(timeoutMs);
    socket.once('connect', () => finish(true));
    socket.once('error', () => finish(false));
    socket.once('timeout', () => finish(false));
  });
}

async function persistActiveEmulatorState() {
  if (!emulatorSerial) return;
  const state = {
    projectId: emulatorProjectId || '',
    ownerId: emulatorProjectId ? emulatorOwnerId : '',
    serial: emulatorSerial,
    avdName: emulatorAvdName(emulatorProjectId || 'shared-device'),
    updatedAt: Date.now(),
  };
  await fs.mkdir(path.dirname(activeEmulatorStateFile), { recursive: true });
  const temporary = `${activeEmulatorStateFile}.${randomUUID()}.tmp`;
  try {
    await fs.writeFile(temporary, JSON.stringify(state), { mode: 0o600 });
    await fs.rename(temporary, activeEmulatorStateFile);
  } catch (error) {
    await fs.rm(temporary, { force: true }).catch(() => {});
    throw error;
  }
}

async function clearActiveEmulatorState(projectId = '') {
  try {
    if (projectId) {
      const state = JSON.parse(await fs.readFile(activeEmulatorStateFile, 'utf8'));
      if (state.projectId !== projectId) return;
    }
    await fs.rm(activeEmulatorStateFile, { force: true });
  } catch (error) {
    if (error.code !== 'ENOENT' && !(error instanceof SyntaxError)) throw error;
  }
}

async function readActiveEmulatorState() {
  try { return JSON.parse(await fs.readFile(activeEmulatorStateFile, 'utf8')); }
  catch { return null; }
}

function activeEmulatorStateIsRecent(state) {
  const updatedAt = Number(state?.updatedAt);
  return Number.isFinite(updatedAt) && updatedAt > 0
    && Date.now() - updatedAt >= 0
    && Date.now() - updatedAt <= EMULATOR_BOOT_TIMEOUT_MS;
}

async function adoptRunningEmulator({ projectId = '', ownerId = '' } = {}) {
  if (emulatorProcess?.adopted) {
    const sdk = resolveEmulatorSdk();
    const stillOnline = sdk && emulatorSerial && await deviceIsOnline(sdk, emulatorSerial).catch(() => false);
    if (!stillOnline) {
      const savedState = await readActiveEmulatorState();
      const startupStillRecent = savedState?.serial === emulatorSerial
        && savedState.projectId === emulatorProjectId
        && savedState.ownerId === emulatorOwnerId
        && savedState.avdName === emulatorAvdName(emulatorProjectId || 'shared-device')
        && activeEmulatorStateIsRecent(savedState);
      if (startupStillRecent) {
        deviceReady = false;
        return;
      }
      const lostProjectId = emulatorProjectId;
      log('warn', 'android.emulator.process.disappeared', { projectId: lostProjectId, serial: emulatorSerial });
      emulatorProcess = null;
      emulatorSerial = '';
      emulatorProjectId = '';
      emulatorOwnerId = '';
      deviceReady = false;
      emulatorError = '';
      emulatorErrorProjectId = '';
      await clearActiveEmulatorState(lostProjectId).catch(() => {});
    } else {
      const ready = await booted(sdk, emulatorSerial).catch(() => false);
      if (ready && !deviceReady) {
        deviceReady = true;
        await persistActiveEmulatorState().catch(() => {});
        log('info', 'android.emulator.process.ready.recovered', { projectId: emulatorProjectId, serial: emulatorSerial });
      } else if (!ready) deviceReady = false;
      return;
    }
  }
  if (emulatorProcess) return;
  const sdk = resolveEmulatorSdk();
  if (!sdk) return;

  const state = await readActiveEmulatorState();
  const stateValid = state
    && Boolean(state.projectId) === Boolean(state.ownerId)
    && /^emulator-\d+$/.test(String(state.serial || ''))
    && state.avdName === emulatorAvdName(state.projectId || 'shared-device');
  if (stateValid && await deviceIsOnline(sdk, state.serial).catch(() => false)) {
    const avdOutput = await runAndroidCommand(sdk.adb, ['-s', state.serial, 'emu', 'avd', 'name'], { sdk: sdk.sdk, timeoutMs: 8000 }).catch(() => '');
    if (avdOutput.trim() === state.avdName) {
      emulatorProcess = adoptedEmulatorProcess;
      emulatorSerial = state.serial;
      emulatorProjectId = state.projectId || '';
      emulatorOwnerId = state.ownerId || '';
      deviceReady = await booted(sdk, emulatorSerial).catch(() => false);
      emulatorError = '';
      emulatorErrorProjectId = '';
      log('info', 'android.emulator.process.adopted', { projectId: emulatorProjectId, serial: emulatorSerial, ready: deviceReady, recoveredFromDevice: false });
      return;
    }
  }
  if (stateValid && activeEmulatorStateIsRecent(state)) {
    emulatorProcess = adoptedEmulatorProcess;
    emulatorSerial = state.serial;
    emulatorProjectId = state.projectId || '';
    emulatorOwnerId = state.ownerId || '';
    deviceReady = false;
    emulatorError = '';
    emulatorErrorProjectId = '';
    log('info', 'android.emulator.process.starting.recovered', {
      projectId: emulatorProjectId,
      serial: emulatorSerial,
      updatedAt: state.updatedAt,
    });
    return;
  }
  if (state) await clearActiveEmulatorState().catch(() => {});

  // Recover an emulator that survived a Shark/server restart before the old
  // process could write active-device.json. Never start a second instance of
  // the same AVD just because Shark lost its in-memory child-process handle.
  const expectedAvdName = emulatorAvdName(projectId || 'shared-device');
  const devices = await runAndroidCommand(sdk.adb, ['devices'], { sdk: sdk.sdk, timeoutMs: 8000 }).catch(() => '');
  const serials = devices.split(/\r?\n/)
    .map((line) => line.trim().match(/^(emulator-\d+)\s+device$/)?.[1])
    .filter(Boolean);
  for (const serial of serials) {
    const avdOutput = await runAndroidCommand(sdk.adb, ['-s', serial, 'emu', 'avd', 'name'], { sdk: sdk.sdk, timeoutMs: 8000 }).catch(() => '');
    if (avdOutput.trim() !== expectedAvdName) continue;
    const belongsToRequestedProject = Boolean(projectId) && legacyProjectAvdName(projectId) === avdOutput.trim();
    emulatorProcess = adoptedEmulatorProcess;
    emulatorSerial = serial;
    emulatorProjectId = belongsToRequestedProject ? projectId : '';
    emulatorOwnerId = belongsToRequestedProject ? ownerId : '';
    deviceReady = await booted(sdk, serial).catch(() => false);
    emulatorError = '';
    emulatorErrorProjectId = '';
    await persistActiveEmulatorState().catch((error) => {
      log('warn', 'android.emulator.state.persist.failed', { projectId: emulatorProjectId, ...safeError(error) });
    });
    log('info', 'android.emulator.process.adopted', {
      projectId: emulatorProjectId,
      serial,
      ready: deviceReady,
      recoveredFromDevice: true,
    });
    return;
  }
}

function publicJob(job) {
  if (!job) return null;
  return { id: job.id, type: job.type, status: job.status, stage: job.stage, progress: job.progress, error: job.error || '', result: job.result || null, logs: job.logs || [], updatedAt: job.updatedAt };
}

function updateJob(job, patch) {
  Object.assign(job, patch, { updatedAt: Date.now() });
}

function commitJobLogLine(job, line) {
  const value = String(line || '').trimEnd();
  if (!value.trim()) return;
  job.logs.push(value.slice(0, 1200));
  if (job.logs.length > 240) job.logs.splice(0, job.logs.length - 240);
  let size = job.logs.reduce((total, entry) => total + entry.length, 0);
  while (size > 36000 && job.logs.length > 1) size -= job.logs.shift().length;
  job.updatedAt = Date.now();
}

function appendJobLog(job, chunk) {
  const cleaned = String(chunk || '')
    .replace(/\u001b\[[0-?]*[ -/]*[@-~]/g, '')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
    .replace(/\r\n?/g, '\n');
  const lines = `${job.logBuffer || ''}${cleaned}`.split('\n');
  job.logBuffer = lines.pop() || '';
  for (const line of lines) commitJobLogLine(job, line);
}

function flushJobLog(job) {
  if (job.logBuffer) commitJobLogLine(job, job.logBuffer);
  job.logBuffer = '';
}

function createJob(type, projectId = '', ownerId = '') {
  const now = Date.now();
  const job = { id: randomUUID(), type, projectId, ownerId, status: 'running', stage: 'Préparation…', progress: 1, error: '', result: null, logs: [], logBuffer: '', startedAt: now, updatedAt: now, controller: new AbortController() };
  jobs.set(job.id, job);
  const cleanup = setTimeout(() => jobs.delete(job.id), 60 * 60 * 1000);
  cleanup.unref?.();
  return job;
}

async function runJob(job, operation) {
  try {
    const result = await operation(({ stage, progress }) => {
      if (stage && stage !== job.stage) {
        flushJobLog(job);
        commitJobLogLine(job, stage);
        log('info', 'android.emulator.operation.progress', {
          requestId: job.requestId || '', projectId: job.projectId || '', jobId: job.id, operation: job.type, stage, progress,
        });
      }
      updateJob(job, { stage, progress });
    });
    flushJobLog(job);
    updateJob(job, { status: 'complete', stage: result?.stage || 'Terminé.', progress: 100, result: result?.data || null });
  } catch (error) {
    flushJobLog(job);
    commitJobLogLine(job, error?.message || 'L’opération Android a échoué.');
    updateJob(job, { status: 'failed', stage: 'Échec', progress: 100, error: error?.message || 'L’opération Android a échoué.' });
  }
}

export function getEmulatorJob(id) {
  return publicJob(jobs.get(id));
}

async function deviceIsOnline(sdk, serial) {
  const output = await runAndroidCommand(sdk.adb, ['devices'], { sdk: sdk.sdk, timeoutMs: 8000 });
  const listed = output.split(/\r?\n/).some((line) => line.trim().split(/\s+/)[0] === serial && /\sdevice(?:\s|$)/.test(line));
  return listed && await emulatorConsoleIsReachable(serial);
}

async function booted(sdk, serial) {
  const value = await runAndroidCommand(sdk.adb, ['-s', serial, 'shell', 'getprop', 'sys.boot_completed'], { sdk: sdk.sdk, timeoutMs: 8000 });
  return value.trim().endsWith('1');
}

async function hasCleanEmulatorSnapshot(sdk, avdName) {
  const sharedName = emulatorAvdName(emulatorProjectId || 'shared-device');
  if (emulatorProcess && emulatorSerial && sharedName === avdName) {
    const output = await runAndroidCommand(sdk.adb, ['-s', emulatorSerial, 'emu', 'avd', 'snapshot', 'list'], {
      sdk: sdk.sdk,
      timeoutMs: 15_000,
    }).catch(() => '');
    return output.split(/\r?\n/).some((line) => line.includes(CLEAN_EMULATOR_SNAPSHOT));
  }

  // `emulator -snapshot-list` boots a QEMU helper on Windows and can leave the
  // child process holding the AVD lock after its parent times out. Inspect the
  // saved snapshot metadata directly instead of launching a second emulator.
  const snapshotFile = path.join(sdk.avdHome, `${avdName}.avd`, 'snapshots', CLEAN_EMULATOR_SNAPSHOT, 'snapshot.pb');
  try {
    const snapshot = await fs.stat(snapshotFile);
    return snapshot.isFile() && snapshot.size > 0;
  } catch {
    return false;
  }
}

async function clearEmulatorUserApps(sdk, serial) {
  const packages = await runAndroidCommand(sdk.adb, ['-s', serial, 'shell', 'pm', 'list', 'packages', '-3'], {
    sdk: sdk.sdk,
    timeoutMs: 30_000,
  }).catch(() => '');
  for (const match of packages.matchAll(/^package:([A-Za-z0-9._]+)\s*$/gm)) {
    await runAndroidCommand(sdk.adb, ['-s', serial, 'uninstall', match[1]], { sdk: sdk.sdk, timeoutMs: 30_000 }).catch(() => {});
  }
  await runAndroidCommand(sdk.adb, [
    '-s', serial, 'shell', 'rm', '-rf',
    '/sdcard/Download/*', '/sdcard/Documents/*', '/sdcard/DCIM/*', '/sdcard/Pictures/*',
    '/sdcard/Movies/*', '/sdcard/Music/*', '/sdcard/Android/data/*', '/sdcard/Android/obb/*', '/sdcard/Android/media/*',
  ], { sdk: sdk.sdk, timeoutMs: 30_000 }).catch(() => {});
}

async function saveCleanEmulatorSnapshot(sdk, serial, avdName) {
  if (await hasCleanEmulatorSnapshot(sdk, avdName)) return false;
  await clearEmulatorUserApps(sdk, serial);
  const display = await applyAndroidDisplaySettings(sdk, serial, 'phone', 'portrait');
  await runAndroidCommand(sdk.adb, ['-s', serial, 'emu', 'avd', 'snapshot', 'save', CLEAN_EMULATOR_SNAPSHOT], {
    sdk: sdk.sdk,
    timeoutMs: 180_000,
  });
  if (!await hasCleanEmulatorSnapshot(sdk, avdName)) throw new Error('L’instantané Android propre n’a pas pu être enregistré.');
  log('info', 'android.emulator.clean_snapshot.saved', { serial, ...display });
  return true;
}

async function restoreCleanEmulatorSnapshot(sdk, serial, avdName) {
  if (!await hasCleanEmulatorSnapshot(sdk, avdName)) {
    await saveCleanEmulatorSnapshot(sdk, serial, avdName);
    return applyAndroidDisplaySettings(sdk, serial, 'phone', 'portrait');
  }
  await runAndroidCommand(sdk.adb, ['-s', serial, 'emu', 'avd', 'snapshot', 'load', CLEAN_EMULATOR_SNAPSHOT], {
    sdk: sdk.sdk,
    timeoutMs: 45_000,
  });
  const deadline = Date.now() + 90_000;
  while (Date.now() < deadline) {
    if (await deviceIsOnline(sdk, serial).catch(() => false) && await booted(sdk, serial).catch(() => false)) {
      return applyAndroidDisplaySettings(sdk, serial, 'phone', 'portrait');
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error('Le téléphone Android n’a pas repris son instantané propre à temps.');
}

async function applyAndroidDisplaySettings(sdk, serial, formFactor, orientation) {
  const profile = emulatorDisplayProfiles[formFactor];
  if (!profile) {
    const error = new Error('Format d’écran Android non pris en charge.');
    error.status = 400;
    throw error;
  }
  const effectiveOrientation = formFactor === 'tv' ? 'landscape' : orientation;
  const rotation = effectiveOrientation === 'landscape' ? '1' : '0';
  const commands = [
    ['shell', 'settings', 'put', 'system', 'accelerometer_rotation', '0'],
    ['shell', 'settings', 'put', 'system', 'user_rotation', '0'],
    ['shell', 'wm', 'size', `${profile.width}x${profile.height}`],
    ['shell', 'wm', 'density', String(profile.density)],
    ['shell', 'settings', 'put', 'system', 'user_rotation', rotation],
  ];
  for (const args of commands) await runAndroidCommand(sdk.adb, ['-s', serial, ...args], { sdk: sdk.sdk, timeoutMs: 15000 });
  const width = effectiveOrientation === 'landscape' ? profile.height : profile.width;
  const height = effectiveOrientation === 'landscape' ? profile.width : profile.height;
  return { formFactor, orientation: effectiveOrientation, width, height, density: profile.density };
}

async function findPort(sdk) {
  const output = await runAndroidCommand(sdk.adb, ['devices'], { sdk: sdk.sdk, timeoutMs: 8000 }).catch(() => '');
  const used = new Set(output.split(/\r?\n/).map((line) => line.trim().match(/^emulator-(\d+)/)?.[1]).filter(Boolean).map(Number));
  for (let port = 5554; port <= 5584; port += 2) if (!used.has(port)) return port;
  throw new Error('Tous les ports réservés aux émulateurs Android sont occupés. Fermez un émulateur Android puis réessayez.');
}

function launchEmulator(sdk, port, avdName, cleanSnapshotAvailable = false) {
  const args = ['-avd', avdName];
  if (cleanSnapshotAvailable) args.push('-snapshot', CLEAN_EMULATOR_SNAPSHOT);
  // Use a single clean baseline for every project. User apps and data are
  // cleared before that baseline is saved, and never overwrite it on exit.
  args.push('-no-snapshot-save', '-no-window', '-no-boot-anim', '-no-audio', '-no-metrics',
    '-gpu', 'swiftshader_indirect', '-port', String(port));
  return spawn(sdk.emulator, args, {
    cwd: sdk.sdk,
    env: { ...process.env, ANDROID_HOME: sdk.sdk, ANDROID_SDK_ROOT: sdk.sdk, ANDROID_AVD_HOME: sdk.avdHome },
    windowsHide: true,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

function waitForChildExit(child, timeoutMs) {
  if (!child || child.exitCode !== null) return Promise.resolve(true);
  return new Promise((resolve) => {
    const finish = (exited) => {
      clearTimeout(timer);
      child.removeListener('exit', onExit);
      resolve(exited);
    };
    const onExit = () => finish(true);
    const timer = setTimeout(() => finish(false), timeoutMs);
    child.once('exit', onExit);
  });
}

export async function getAndroidEmulatorStatus({ projectId = '', ownerId = '' } = {}) {
  await adoptRunningEmulator({ projectId, ownerId });
  const diagnostics = await getEmulatorDiagnostics({ avdName: projectId ? emulatorAvdName(projectId) : '' });
  const processRunning = Boolean(emulatorProcess && emulatorProcess.exitCode === null && !emulatorProcess.killed);
  const startupJob = jobs.get(activeStartupJob);
  const activeJob = startupJob?.projectId === projectId && startupJob?.ownerId === ownerId
    ? startupJob
    : [...jobs.values()].find((job) => job.status === 'running' && job.projectId === projectId && job.ownerId === ownerId);
  const anyOperationBusy = Boolean(activeStartupJob || [...jobs.values()].some((job) => job.status === 'running'));
  const projectMatches = processRunning && emulatorProjectId === projectId;
  const ownerMatches = processRunning && (!ownerId || emulatorOwnerId === ownerId);
  const starting = projectMatches && ownerMatches && !deviceReady;
  return {
    ...diagnostics,
    running: projectMatches && ownerMatches && deviceReady,
    starting,
    otherProjectRunning: processRunning && Boolean(emulatorProjectId) && !projectMatches,
    warmDeviceAvailable: processRunning && !emulatorProjectId && deviceReady,
    busy: anyOperationBusy || starting,
    otherOperationBusy: anyOperationBusy && !activeJob,
    activeJob: activeJob ? publicJob(activeJob) : null,
    serial: projectMatches ? emulatorSerial : '',
    error: (projectMatches || emulatorErrorProjectId === projectId) && emulatorError || diagnostics.error || '',
  };
}

export function startAndroidEmulator({ projectId, ownerId = '', acceptLicenses = false, requestId = '' } = {}) {
  if (!projectId) throw new Error('Le projet est requis pour démarrer son émulateur Android.');
  if (activeStartupJob) {
    const existing = jobs.get(activeStartupJob);
    if (existing?.projectId === projectId && existing?.ownerId === ownerId) return publicJob(existing);
    const error = new Error('Un autre projet est en cours de démarrage sur l’émulateur Android. Réessayez dans un instant.');
    error.status = 409;
    throw error;
  }
  if (emulatorProcess && !emulatorProcess.adopted && emulatorProcess.exitCode === null && deviceReady && emulatorProjectId === projectId && emulatorOwnerId === ownerId) {
    return { status: 'complete', stage: 'Émulateur déjà démarré.', progress: 100, result: { running: true, serial: emulatorSerial } };
  }
  const job = createJob('start', projectId, ownerId);
  job.requestId = requestId;
  activeStartupJob = job.id;
  emulatorError = '';
  emulatorErrorProjectId = '';
  log('info', 'android.emulator.start.accepted', { requestId, jobId: job.id, acceptLicenses });
  job.promise = runJob(job, async (progress) => {
    let emulatorDiagnosticTail = '';
    try {
      await adoptRunningEmulator({ projectId, ownerId });
      const sdk = emulatorProcess
        ? resolveEmulatorSdk()
        : await prepareEmulatorSdk({ projectId, acceptLicenses, onProgress: progress, signal: job.controller.signal });
      if (!sdk) throw new Error('SDK Android introuvable pour démarrer le téléphone virtuel.');
      if (job.controller.signal.aborted) throw new Error('Préparation de l’émulateur Android annulée.');
      const avdName = emulatorAvdName(projectId);
      if (emulatorProcess && !deviceReady) {
        const adoptionDeadline = Date.now() + EMULATOR_BOOT_TIMEOUT_MS;
        while (Date.now() < adoptionDeadline && !deviceReady) {
          if (job.controller.signal.aborted) throw new Error('Démarrage de l’émulateur Android annulé.');
          if (await deviceIsOnline(sdk, emulatorSerial).catch(() => false) && await booted(sdk, emulatorSerial).catch(() => false)) deviceReady = true;
          else {
            progress({ stage: 'Reconnexion au téléphone Android déjà démarré…', progress: 90 });
            await new Promise((resolve) => setTimeout(resolve, 1000));
          }
        }
        if (!deviceReady) throw new Error('Le téléphone Android existant ne répond pas encore. Réessayez après son démarrage.');
      }
      if (emulatorProcess && deviceReady && emulatorProjectId === projectId && emulatorOwnerId === ownerId) {
        return { stage: 'Téléphone Android déjà prêt.', data: { running: true, serial: emulatorSerial, reused: true } };
      }
      if (emulatorProcess && deviceReady) {
        progress({ stage: 'Réinitialisation du téléphone virtuel pour le nouveau projet…', progress: 94 });
        const display = await restoreCleanEmulatorSnapshot(sdk, emulatorSerial, avdName);
        if (job.controller.signal.aborted) throw new Error('Préparation de l’émulateur Android annulée.');
        emulatorProjectId = projectId;
        emulatorOwnerId = ownerId;
        deviceReady = true;
        emulatorError = '';
        await persistActiveEmulatorState().catch((error) => {
          log('warn', 'android.emulator.state.persist.failed', { requestId, projectId, ...safeError(error) });
        });
        log('info', 'android.emulator.project.switched', { requestId, jobId: job.id, projectId, serial: emulatorSerial, ...display });
        return { stage: 'Téléphone Android prêt.', data: { running: true, serial: emulatorSerial, display, reused: true } };
      }
      if (emulatorProcess) await stopCurrentEmulator({ requestId });
      progress({ stage: 'Vérification de l’accélération Android…', progress: 86 });
      const port = await findPort(sdk);
      const cleanSnapshotAvailable = await hasCleanEmulatorSnapshot(sdk, avdName);
      const bootStartedAt = Date.now();
      const child = launchEmulator(sdk, port, avdName, cleanSnapshotAvailable);
      emulatorProcess = child;
      emulatorSerial = `emulator-${port}`;
      emulatorProjectId = projectId;
      emulatorOwnerId = ownerId;
      deviceReady = false;
      await persistActiveEmulatorState().catch((error) => {
        log('warn', 'android.emulator.state.persist.failed', { requestId, projectId, ...safeError(error) });
      });
      const captureDiagnostic = (stream, chunk) => {
        emulatorDiagnosticTail = `${emulatorDiagnosticTail}${stream}: ${chunk.toString()}`.slice(-8000);
      };
      child.stdout?.on('data', (chunk) => captureDiagnostic('stdout', chunk));
      child.stderr?.on('data', (chunk) => captureDiagnostic('stderr', chunk));
      child.once('error', (error) => {
        emulatorError = `Impossible de lancer l’émulateur Android : ${error.message}`;
        emulatorErrorProjectId = projectId;
        log('error', 'android.emulator.process.error', { requestId, jobId: job.id, serial: emulatorSerial, ...safeError(error) });
      });
      child.once('exit', (code) => {
        if (emulatorProcess === child) {
          const exitedProjectId = emulatorProjectId;
          emulatorProcess = null;
          deviceReady = false;
          emulatorProjectId = '';
          emulatorOwnerId = '';
          void clearActiveEmulatorState(exitedProjectId).catch(() => {});
          emulatorError = code === 0 ? '' : `L’émulateur Android s’est arrêté pendant le démarrage (code ${code ?? 'inconnu'}). Consultez les journaux du serveur pour le détail.`;
          emulatorErrorProjectId = code === 0 ? '' : exitedProjectId;
          log(code === 0 ? 'info' : 'warn', 'android.emulator.process.exited', {
            requestId, serial: emulatorSerial, exitCode: code,
            ...(emulatorDiagnosticTail ? { emulatorDiagnosticTail } : {}),
          });
        }
      });
      log('info', 'android.emulator.process.started', {
        requestId, jobId: job.id, serial: emulatorSerial, pid: child.pid, quickBootEnabled: cleanSnapshotAvailable,
      });
      const deadline = Date.now() + EMULATOR_BOOT_TIMEOUT_MS;
      let slowBootLogged = false;
      while (Date.now() < deadline) {
        if (job.controller.signal.aborted) throw new Error('Démarrage de l’émulateur Android annulé.');
        if (child.exitCode !== null || child.killed) {
          throw new Error(emulatorError || 'L’émulateur Android s’est arrêté pendant le démarrage. Consultez les journaux du serveur pour le détail.');
        }
        if (await deviceIsOnline(sdk, emulatorSerial)) {
          progress({ stage: 'Démarrage du téléphone Android…', progress: 91 });
          if (await booted(sdk, emulatorSerial)) {
            progress({ stage: 'Finalisation de l’écran Android…', progress: 96 });
            // The emulator is usable as soon as Android has booted and the display is configured.
            // Creating the clean snapshot can take minutes and must not block APK installation;
            // the baseline is saved when stopping or switching projects instead.
            const display = await applyAndroidDisplaySettings(sdk, emulatorSerial, 'phone', 'portrait');
            deviceReady = true;
            emulatorError = '';
            emulatorErrorProjectId = '';
            await persistActiveEmulatorState().catch((error) => {
              log('warn', 'android.emulator.state.persist.failed', { requestId, projectId, ...safeError(error) });
            });
            log('info', 'android.emulator.ready', { requestId, jobId: job.id, serial: emulatorSerial, bootMs: Date.now() - bootStartedAt, ...display });
            return { stage: 'Téléphone Android prêt.', data: { running: true, serial: emulatorSerial, display } };
          }
        }
        const bootElapsedMs = Date.now() - bootStartedAt;
        const slowBoot = bootElapsedMs >= 90 * 1000;
        progress({
          stage: slowBoot ? 'Android met plus de temps que prévu à démarrer…' : 'Démarrage du téléphone Android…',
          progress: slowBoot ? 90 : 89,
        });
        if (bootElapsedMs >= 3 * 60 * 1000 && !slowBootLogged) {
          slowBootLogged = true;
          log('warn', 'android.emulator.boot.slow', {
            requestId, jobId: job.id, projectId, serial: emulatorSerial, elapsedMs: bootElapsedMs,
            ...(emulatorDiagnosticTail ? { emulatorDiagnosticTail } : {}),
          });
        }
        await new Promise((resolve) => setTimeout(resolve, 1600));
      }
      log('error', 'android.emulator.boot.timeout', {
        requestId, jobId: job.id, projectId, serial: emulatorSerial, timeoutMs: EMULATOR_BOOT_TIMEOUT_MS,
        ...(emulatorDiagnosticTail ? { emulatorDiagnosticTail } : {}),
      });
      throw new Error('Le téléphone Android n’a pas terminé son démarrage après 8 minutes. Consultez les journaux du serveur pour identifier la cause avant de réessayer.');
    } catch (error) {
      emulatorError = error?.message || 'L’émulateur Android n’a pas démarré.';
      emulatorErrorProjectId = projectId;
      const child = emulatorProcess;
      if (child && !deviceReady) {
        const sdk = resolveEmulatorSdk();
        if (sdk && emulatorSerial) await runAndroidCommand(sdk.adb, ['-s', emulatorSerial, 'emu', 'kill'], { sdk: sdk.sdk, timeoutMs: 3000 }).catch(() => {});
        const exited = await waitForChildExit(child, 10_000);
        if (!exited && child.exitCode === null) child.kill();
        if (emulatorProcess === child) emulatorProcess = null;
        emulatorProjectId = '';
        emulatorOwnerId = '';
      }
      log('error', 'android.emulator.start.failed', {
        requestId, jobId: job.id, ...safeError(error),
        ...(emulatorDiagnosticTail ? { emulatorDiagnosticTail } : {}),
      });
      throw error;
    } finally {
      activeStartupJob = '';
    }
  });
  return publicJob(job);
}

async function stopCurrentEmulator({ requestId = '' } = {}) {
  const child = emulatorProcess;
  const serial = emulatorSerial;
  if (!child) return { running: false };
  const projectId = emulatorProjectId;
  const sdk = resolveEmulatorSdk();
  if (sdk && serial && deviceReady) {
    await restoreCleanEmulatorSnapshot(sdk, serial, emulatorAvdName(projectId || 'shared-device')).catch((error) => {
      log('warn', 'android.emulator.clean_snapshot.restore_before_stop.failed', {
        requestId, projectId, serial, ...safeError(error),
      });
    });
  }
  if (sdk && serial) await runAndroidCommand(sdk.adb, ['-s', serial, 'emu', 'kill'], { sdk: sdk.sdk, timeoutMs: 5000 }).catch(() => {});
  // Let the emulator exit cleanly so it can write its Quick Boot snapshot.
  let exited;
  if (child.adopted) {
    const deadline = Date.now() + 20_000;
    exited = false;
    while (Date.now() < deadline) {
      if (!sdk || !await deviceIsOnline(sdk, serial).catch(() => false)) { exited = true; break; }
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
    if (!exited) throw new Error('L’émulateur Android répond encore. Réessayez son arrêt dans quelques secondes.');
  } else {
    exited = await waitForChildExit(child, 15_000);
    if (!exited && child.exitCode === null) child.kill();
  }
  if (emulatorProcess === child) emulatorProcess = null;
  deviceReady = false;
  emulatorProjectId = '';
  emulatorOwnerId = '';
  emulatorError = '';
  emulatorErrorProjectId = '';
  await clearActiveEmulatorState(projectId).catch(() => {});
  log('info', 'android.emulator.stopped', { requestId, serial, projectId });
  return { running: false };
}

export async function stopAndroidEmulator({ projectId = '', ownerId = '', requestId = '' } = {}) {
  if (activeStartupJob) {
    const job = jobs.get(activeStartupJob);
    if (job && (!projectId || job.projectId === projectId) && (!ownerId || job.ownerId === ownerId)) {
      job.controller?.abort();
      updateJob(job, { status: 'failed', stage: 'Arrêté', error: 'Le démarrage a été interrompu.' });
      activeStartupJob = '';
      await job.promise?.catch(() => {});
    }
  }
  if (emulatorProcess && projectId && emulatorProjectId !== projectId) {
    const error = new Error('Cet émulateur appartient à un autre projet.');
    error.status = 404;
    throw error;
  }
  if (emulatorProcess && ownerId && emulatorOwnerId !== ownerId) {
    const error = new Error('Cet émulateur appartient à un autre compte.');
    error.status = 404;
    throw error;
  }
  return stopCurrentEmulator({ requestId });
}

function execBuffer(command, args, { timeoutMs = 10000, maxBytes = 5 * 1024 * 1024 } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
    const chunks = [];
    let length = 0;
    let errorText = '';
    const timer = setTimeout(() => { child.kill(); reject(new Error('La capture de l’écran Android a expiré.')); }, timeoutMs);
    timer.unref?.();
    child.stdout.on('data', (chunk) => {
      length += chunk.length;
      if (length > maxBytes) { child.kill(); reject(new Error('La capture Android dépasse la taille autorisée.')); return; }
      chunks.push(chunk);
    });
    child.stderr.on('data', (chunk) => { errorText = (errorText + chunk.toString()).slice(-2000); });
    child.once('error', (error) => { clearTimeout(timer); reject(new Error(`Impossible de capturer l’écran Android (${error.message}).`)); });
    child.once('close', (code) => {
      clearTimeout(timer);
      if (code === 0 && length) resolve(Buffer.concat(chunks, length));
      else reject(new Error(errorText.trim() || 'L’écran de l’émulateur Android est indisponible.'));
    });
  });
}

export async function captureAndroidScreen(projectId, ownerId = '') {
  await adoptRunningEmulator({ projectId, ownerId });
  const sdk = resolveEmulatorSdk();
  if (!sdk || !deviceReady || !emulatorSerial || emulatorProjectId !== projectId) {
    const error = new Error('Démarrez l’émulateur Android avant de charger son écran.');
    error.status = 409;
    throw error;
  }
  return execBuffer(sdk.adb, ['-s', emulatorSerial, 'exec-out', 'screencap', '-p']);
}

export async function getAndroidEmulatorLogcat(projectId, ownerId = '', tag = '') {
  await adoptRunningEmulator({ projectId, ownerId });
  const sdk = resolveEmulatorSdk();
  if (!sdk || !deviceReady || !emulatorSerial || emulatorProjectId !== projectId || emulatorOwnerId !== ownerId) {
    const error = new Error('Démarrez l’émulateur Android pour consulter Logcat.');
    error.status = 409;
    throw error;
  }
  const normalizedTag = String(tag || '').trim();
  if (normalizedTag && !/^[A-Za-z0-9_.-]{1,80}$/.test(normalizedTag)) {
    const error = new Error('Le tag Logcat contient des caractères non autorisés.');
    error.status = 400;
    throw error;
  }
  const args = ['-s', emulatorSerial, 'logcat', '-d', '-t', '250', '-v', 'threadtime'];
  if (normalizedTag) args.push(`${normalizedTag}:V`, '*:S');
  const output = await runAndroidCommand(sdk.adb, args, { sdk: sdk.sdk, timeoutMs: 15000, maxOutputBytes: 96 * 1024 });
  const lines = output.split(/\r?\n/).map((line) => line.trimEnd()).filter(Boolean).slice(-200).map((line) => line.slice(0, 1200));
  return { lines, tag: normalizedTag, available: true, updatedAt: Date.now() };
}

export async function setAndroidEmulatorDisplay(projectId, { formFactor = 'phone', orientation = 'portrait' } = {}, ownerId = '') {
  await adoptRunningEmulator({ projectId, ownerId });
  const sdk = resolveEmulatorSdk();
  if (!sdk || !deviceReady || !emulatorSerial || emulatorProjectId !== projectId) {
    const error = new Error('Démarrez l’émulateur Android avant de changer son format d’écran.');
    error.status = 409;
    throw error;
  }
  if (!['portrait', 'landscape'].includes(orientation)) {
    const error = new Error('Orientation Android non prise en charge.');
    error.status = 400;
    throw error;
  }
  const display = await applyAndroidDisplaySettings(sdk, emulatorSerial, formFactor, orientation);
  log('info', 'android.emulator.display.changed', { projectId, serial: emulatorSerial, ...display });
  return { ok: true, display };
}

function coordinate(value) {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 0 || parsed > 12000) {
    const error = new Error('Coordonnée tactile invalide.');
    error.status = 400;
    throw error;
  }
  return String(parsed);
}

export async function sendAndroidInput(projectId, input = {}, ownerId = '') {
  await adoptRunningEmulator({ projectId, ownerId });
  const sdk = resolveEmulatorSdk();
  if (!sdk || !deviceReady || !emulatorSerial || emulatorProjectId !== projectId) {
    const error = new Error('L’émulateur Android n’est pas démarré.');
    error.status = 409;
    throw error;
  }
  let args;
  let type = String(input.type || '');
  if (type === 'tap') args = ['shell', 'input', 'tap', coordinate(input.x), coordinate(input.y)];
  else if (type === 'swipe') args = ['shell', 'input', 'swipe', coordinate(input.x1), coordinate(input.y1), coordinate(input.x2), coordinate(input.y2), '180'];
  else if (type === 'key') {
    const keys = { back: '4', home: '3', overview: '187', enter: '66', delete: '67' };
    if (!keys[input.key]) {
      const error = new Error('Touche Android non autorisée.');
      error.status = 400;
      throw error;
    }
    args = ['shell', 'input', 'keyevent', keys[input.key]];
  } else {
    const error = new Error('Action tactile Android non prise en charge.');
    error.status = 400;
    throw error;
  }
  await runAndroidCommand(sdk.adb, ['-s', emulatorSerial, ...args], { sdk: sdk.sdk, timeoutMs: 10000 });
  return { ok: true };
}

export async function selectAndroidElementAt(projectId, x, y) {
  const sdk = resolveEmulatorSdk();
  if (!sdk || !deviceReady || !emulatorSerial || emulatorProjectId !== projectId) {
    const error = new Error('Démarrez l’émulateur Android avant de sélectionner un élément.');
    error.status = 409;
    throw error;
  }
  const xml = await runAndroidCommand(sdk.adb, ['-s', emulatorSerial, 'exec-out', 'uiautomator', 'dump', '/dev/tty'], {
    sdk: sdk.sdk, timeoutMs: 15000, maxOutputBytes: 256 * 1024,
  });
  const element = findUiElementAt(xml, Number(x), Number(y));
  if (!element) {
    const error = new Error('Aucun élément accessible trouvé à cet endroit. Essayez de cliquer au centre d’un bouton ou d’un texte.');
    error.status = 404;
    throw error;
  }
  return element;
}

function packageNameFor(project) {
  const gradle = project.files?.['app/build.gradle.kts'] || project.files?.['app/build.gradle'] || '';
  const id = String(gradle).match(/applicationId\s*(?:=\s*)?["']([A-Za-z][\w]*(?:\.[A-Za-z][\w]*)+)["']/)?.[1];
  if (id) return id;
  const manifest = project.files?.['app/src/main/AndroidManifest.xml'] || '';
  return String(manifest).match(/<manifest\b[^>]*\bpackage=["']([A-Za-z][\w]*(?:\.[A-Za-z][\w]*)+)["']/)?.[1] || '';
}

function projectStorageToken(projectId) {
  return createHash('sha256').update(String(projectId || '')).digest('hex').slice(0, 16);
}

export function installProjectOnEmulator(project, { requestId = '', ownerId = '' } = {}) {
  if (!deviceReady || !emulatorSerial || emulatorProjectId !== project.id) {
    const error = new Error('Démarrez le téléphone Android avant d’installer le projet.');
    error.status = 409;
    throw error;
  }
  const packageName = packageNameFor(project);
  if (!packageName) {
    const error = new Error('Identifiant Android introuvable dans app/build.gradle.kts.');
    error.status = 400;
    throw error;
  }
  const activeProjectJob = [...jobs.values()].find((job) => job.projectId === project.id && job.ownerId === ownerId && job.status === 'running');
  if (activeProjectJob?.type === 'install') return publicJob(activeProjectJob);
  if (activeProjectJob) {
    const error = new Error('Une autre opération Android est déjà en cours pour ce projet.');
    error.status = 409;
    throw error;
  }
  const job = createJob('install', project.id, ownerId);
  job.requestId = requestId;
  log('info', 'android.emulator.install.accepted', { requestId, projectId: project.id, jobId: job.id, packageName });
  job.promise = runJob(job, async (progress) => {
    let apkPath = '';
    let apkBuffer = null;
    try {
      progress({ stage: 'Compilation de l’APK du projet…', progress: 1 });
      const artifact = await buildNativeAndroidArtifact(project, progress, (chunk) => appendJobLog(job, chunk), { requestId, operation: 'emulator-install', signal: job.controller.signal, persistentWorkspace: true });
      apkBuffer = artifact.buffer;
      const folder = path.join(config.dataDir, 'emulator', 'temporary-apks');
      await fs.mkdir(folder, { recursive: true });
      apkPath = path.join(folder, `${projectStorageToken(project.id)}-${randomUUID()}.apk`);
      await fs.writeFile(apkPath, apkBuffer, { mode: 0o600 });
      progress({ stage: 'Installation de l’application sur le téléphone…', progress: 94 });
      const sdk = resolveEmulatorSdk();
      if (!sdk) throw new Error('SDK Android introuvable pendant l’installation.');
      const installOutput = await runAndroidCommand(sdk.adb, ['-s', emulatorSerial, 'install', '-r', '-t', apkPath], { sdk: sdk.sdk, timeoutMs: 3 * 60 * 1000, signal: job.controller.signal, onOutput: (chunk) => appendJobLog(job, chunk) });
      let launchWarning = '';
      try {
        await runAndroidCommand(sdk.adb, ['-s', emulatorSerial, 'shell', 'monkey', '-p', packageName, '1'], { sdk: sdk.sdk, timeoutMs: 20000, signal: job.controller.signal, onOutput: (chunk) => appendJobLog(job, chunk) });
      } catch (error) { launchWarning = error.message || 'L’APK a été installé mais Android n’a pas pu ouvrir son écran initial.'; }
      log('info', 'android.emulator.install.completed', { requestId, projectId: project.id, jobId: job.id, packageName, serial: emulatorSerial, output: installOutput.trim().slice(-300) });
      return { stage: 'APK installé sur le téléphone Android.', data: { installed: true, packageName, launchWarning } };
    } catch (error) {
      log('error', 'android.emulator.install.failed', { requestId, projectId: project.id, jobId: job.id, ...safeError(error) });
      throw error;
    } finally {
      if (apkPath) await fs.rm(apkPath, { force: true }).catch(() => {});
      apkBuffer?.fill(0);
    }
  });
  return publicJob(job);
}

export function runAndroidProjectAction(project, action, { requestId = '', ownerId = '' } = {}) {
  if (action === 'rebuild') return installProjectOnEmulator(project, { requestId, ownerId });
  if (!['clean', 'sync'].includes(action)) {
    const error = new Error('Action Android non prise en charge.');
    error.status = 400;
    throw error;
  }
  const existing = [...jobs.values()].find((job) => job.status === 'running' && job.projectId === project.id && job.ownerId === ownerId);
  if (existing) {
    const error = new Error('Une autre opération Android est déjà en cours pour ce projet.');
    error.status = 409;
    throw error;
  }
  const job = createJob(action, project.id, ownerId);
  job.requestId = requestId;
  log('info', `android.gradle.${action}.accepted`, { requestId, projectId: project.id, jobId: job.id });
  job.promise = runJob(job, async (progress) => {
    const result = await runNativeAndroidGradleTask(project, action, progress, (chunk) => appendJobLog(job, chunk), {
      requestId,
      signal: job.controller.signal,
    });
    return { stage: result.stage, data: result.data };
  });
  return publicJob(job);
}

export async function removeProjectEmulatorData(projectId, ownerId, { requestId = '' } = {}) {
  const relatedJobs = [...jobs.values()].filter((job) => job.projectId === projectId && job.ownerId === ownerId && job.status === 'running');
  for (const job of relatedJobs) job.controller?.abort();
  await Promise.allSettled(relatedJobs.map((job) => job.promise).filter(Boolean));
  await removeNativeAndroidBuildWorkspace(projectId);

  await adoptRunningEmulator({ projectId, ownerId });
  if (emulatorProjectId === projectId && emulatorOwnerId === ownerId && emulatorProcess && deviceReady) {
    const sdk = resolveEmulatorSdk();
    if (sdk) {
      await restoreCleanEmulatorSnapshot(sdk, emulatorSerial, emulatorAvdName(projectId));
      emulatorProjectId = '';
      emulatorOwnerId = '';
      deviceReady = true;
      emulatorError = '';
      emulatorErrorProjectId = '';
      await persistActiveEmulatorState();
      log('info', 'android.emulator.project_data.reset', { requestId, projectId, serial: emulatorSerial });
    } else await stopAndroidEmulator({ projectId, ownerId, requestId });
  }

  const tools = resolveEmulatorSdk();
  const avdHome = tools?.avdHome || path.join(config.dataDir, 'emulator', 'avd');
  const legacyAvdName = legacyProjectAvdName(projectId);
  const sharedAvdName = emulatorAvdName(projectId);
  const removeLegacyAvd = legacyAvdName !== sharedAvdName;
  const avdPath = path.join(avdHome, `${legacyAvdName}.avd`);
  const configPath = path.join(avdHome, `${legacyAvdName}.ini`);
  const tempApkDirectory = path.join(config.dataDir, 'emulator', 'temporary-apks');
  const tempApks = await fs.readdir(tempApkDirectory).catch(() => []);
  const projectApks = tempApks.filter((name) => name.startsWith(`${projectStorageToken(projectId)}-`) && name.endsWith('.apk'));
  const [legacyAvdExists, configExists] = await Promise.all([
    fs.stat(avdPath).then(() => true, () => false),
    fs.stat(configPath).then(() => true, () => false),
  ]);
  await Promise.all([
    ...(removeLegacyAvd ? [fs.rm(avdPath, { recursive: true, force: true }), fs.rm(configPath, { force: true })] : []),
    ...projectApks.map((name) => fs.rm(path.join(tempApkDirectory, name), { force: true })),
  ]);
  log('info', 'android.emulator.project_data.purged', {
    requestId, projectId, avdRemoved: removeLegacyAvd && legacyAvdExists, avdConfigRemoved: removeLegacyAvd && configExists,
    sharedAvdPreserved: true, tempApkCount: projectApks.length, cancelledJobs: relatedJobs.length,
  });
  return { removed: removeLegacyAvd && (legacyAvdExists || configExists) };
}

export async function shutdownAndroidEmulator() {
  if (!emulatorProcess || emulatorProcess.exitCode !== null || emulatorProcess.killed) return;
  await persistActiveEmulatorState();
  log('info', 'android.emulator.preserved_for_server_restart', {
    projectId: emulatorProjectId,
    serial: emulatorSerial,
  });
}
