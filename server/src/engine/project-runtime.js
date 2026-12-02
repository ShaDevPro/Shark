import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { inlineBuiltOutput } from './vite-build.js';
import { isViteProjectFiles } from './web-project.js';

const maxFiles = 300;
const maxSourceBytes = 32 * 1024 * 1024;
const installTimeoutMs = 20 * 60 * 1000;
const scriptTimeoutMs = 8 * 60 * 1000;
const customScriptTimeoutMs = 90 * 1000;
const outputLimit = 48 * 1024;
const blockedFile = /(?:^|\/)(?:\.env(?:\.[^/]*)?|local\.properties|credentials(?:\.[^/]*)?|secrets?(?:\.[^/]*)?|.*\.(?:jks|keystore|p12|pfx|pem|key))$/i;
const scriptNamePattern = /^[a-zA-Z0-9][a-zA-Z0-9:_-]{0,63}$/;

function normalizePath(value) {
  const name = String(value || '').replace(/\\/g, '/');
  if (!/^[\w./-]{1,180}$/.test(name) || name.startsWith('/')
    || name.split('/').some((part) => !part || part === '.' || part === '..')
    || name.split('/').some((part) => ['.git', 'node_modules'].includes(part.toLowerCase()))
    || ['.npmrc', '.shark-npmrc'].includes(name.split('/').at(-1)?.toLowerCase())
    || blockedFile.test(name) && name.split('/').at(-1)?.toLowerCase() !== '.env.example') {
    throw new Error(`Chemin de projet invalide pour l’exécution : ${name.slice(0, 120)}`);
  }
  return name;
}

function fileBytes(name, value) {
  const match = typeof value === 'string' && value.match(/^data:([a-z0-9.+-]+\/[a-z0-9.+-]+);base64,([a-z0-9+/=]+)$/i);
  if (match) {
    const extension = path.extname(name).slice(1).toLowerCase();
    const mimeExtension = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', ico: 'image/x-icon', woff: 'font/woff', woff2: 'font/woff2', ttf: 'font/ttf', otf: 'font/otf' };
    if (mimeExtension[extension] !== match[1].toLowerCase()) throw new Error(`Le type binaire ne correspond pas à ${name}.`);
    return Buffer.from(match[2], 'base64');
  }
  if (typeof value !== 'string' || /^data:[^;,]+;base64,/i.test(value)) throw new Error(`Le fichier ${name} ne peut pas être exécuté comme source texte.`);
  return value;
}

function parsePackageJson(files) {
  if (typeof files['package.json'] !== 'string') throw new Error('Ce projet ne contient pas de package.json.');
  let manifest;
  try { manifest = JSON.parse(files['package.json']); }
  catch { throw new Error('Le fichier package.json contient un JSON invalide.'); }
  if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest)) throw new Error('Le contenu de package.json doit être un objet JSON.');
  if (!manifest.scripts || typeof manifest.scripts !== 'object' || Array.isArray(manifest.scripts)) manifest.scripts = {};
  return manifest;
}

function dependencyFingerprint(files) {
  return createHash('sha256').update(files['package.json'] || '').update('\0').update(files['package-lock.json'] || '').digest('hex');
}

function lockContainsCredentials(value) {
  return /https?:\/\/[^\s/@:]+:[^\s/@]+@|"(?:_auth|_password|password|token|accessToken)"\s*:/i.test(value);
}

function redactOutput(value) {
  return String(value)
    .replace(/(https?:\/\/)[^/\s:@]+:[^/\s@]+@/gi, '$1[redacted]@')
    .replace(/\b(_authToken|_password|password|token|api[_-]?key)\s*([=:])\s*[^\s"'&]+/gi, '$1$2[redacted]');
}

function isPackageLockMismatch(error) {
  const output = `${error?.message || ''}\n${error?.buildLog || ''}`;
  return /npm\s+error\s+`?npm\s+ci`?\s+can only install packages when your package\.json and package-lock\.json or npm-shrinkwrap\.json are in sync|Missing:\s+.+\s+from lock file|Invalid:\s+.+\s+from lock file/i.test(output);
}

function minimalProcessEnvironment(npmrcPath, globalNpmrcPath) {
  const allowed = new Set([
    'PATH', 'PATHEXT', 'SYSTEMROOT', 'WINDIR', 'COMSPEC', 'TEMP', 'TMP', 'TMPDIR',
    'USERPROFILE', 'HOME', 'APPDATA', 'LOCALAPPDATA', 'PROGRAMFILES', 'PROGRAMFILES(X86)',
    'JAVA_HOME', 'ANDROID_HOME', 'ANDROID_SDK_ROOT',
  ]);
  const env = {};
  for (const [key, value] of Object.entries(process.env)) if (allowed.has(key.toUpperCase()) && value) env[key] = value;
  env.CI = 'true';
  env.FORCE_COLOR = '0';
  env.npm_config_audit = 'false';
  env.npm_config_fund = 'false';
  env.npm_config_update_notifier = 'false';
  env.npm_config_userconfig = npmrcPath;
  env.npm_config_globalconfig = globalNpmrcPath;
  return env;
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

function runProcess(command, args, { cwd, env, signal, timeoutMs, onOutput }) {
  return new Promise((resolve, reject) => {
    const windowsBatch = process.platform === 'win32' && /\.cmd$/i.test(command);
    const executable = windowsBatch ? (process.env.ComSpec || 'cmd.exe') : command;
    const commandText = windowsBatch ? [command, ...args].join(' ') : '';
    const finalArgs = windowsBatch ? ['/d', '/s', '/c', commandText] : args;
    const child = spawn(executable, finalArgs, {
      cwd, env, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'], detached: process.platform !== 'win32',
    });
    let logs = '';
    let settled = false;
    let timedOut = false;
    let forceTimer = null;
    const finishError = (error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      clearTimeout(forceTimer);
      signal?.removeEventListener('abort', onAbort);
      const failure = error instanceof Error ? error : new Error(String(error));
      failure.buildLog = logs.slice(-outputLimit);
      failure.exitCode ??= null;
      reject(failure);
    };
    const onAbort = () => {
      killProcessTree(child);
      finishError(new Error('La commande du projet a été annulée.'));
    };
    const timer = setTimeout(() => {
      timedOut = true;
      killProcessTree(child);
      forceTimer = setTimeout(() => {
        const failure = new Error(`La commande du projet a dépassé le délai de ${Math.round(timeoutMs / 60000)} minutes.`);
        finishError(failure);
      }, 5000);
    }, timeoutMs);
    signal?.addEventListener('abort', onAbort, { once: true });
    if (signal?.aborted) { onAbort(); return; }
    const capture = (chunk) => {
      const text = redactOutput(String(chunk).replace(/\x1b\[[0-9;]*m/g, ''));
      logs = (logs + text).slice(-outputLimit);
      onOutput?.(text.slice(-1200));
    };
    child.stdout.on('data', capture);
    child.stderr.on('data', capture);
    child.on('error', (error) => finishError(new Error(`Impossible de lancer ${command} : ${error.message}`)));
    child.on('close', (code) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      clearTimeout(forceTimer);
      signal?.removeEventListener('abort', onAbort);
      if (timedOut) {
        const failure = new Error(`La commande du projet a dépassé le délai de ${Math.round(timeoutMs / 60000)} minutes.`);
        failure.buildLog = logs.slice(-outputLimit);
        failure.exitCode = code;
        reject(failure);
      } else if (code === 0) resolve({ logs: logs.slice(-outputLimit), exitCode: 0 });
      else {
        const failure = new Error(`${command} a échoué (code ${code ?? 'inconnu'}).\n${logs.slice(-9000).trim() || 'Consultez les journaux de la commande.'}`);
        failure.buildLog = logs.slice(-outputLimit);
        failure.exitCode = code;
        reject(failure);
      }
    });
  });
}

export function createWebProjectRuntime({ signal, onOutput } = {}) {
  let tempDir = '';
  let npmrcPath = '';
  let globalNpmrcPath = '';
  let knownFiles = new Set();
  let installedFingerprint = '';
  let disposed = false;

  async function ensureDirectory() {
    if (disposed) throw new Error('L’environnement du projet est déjà fermé.');
    if (tempDir) return;
    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'shark-web-project-'));
    npmrcPath = path.join(tempDir, '.shark-npmrc');
    globalNpmrcPath = path.join(tempDir, '.shark-global-npmrc');
    await fs.writeFile(npmrcPath, 'fund=false\naudit=false\n', 'utf8');
    await fs.writeFile(globalNpmrcPath, '', 'utf8');
  }

  async function syncFiles(files) {
    await ensureDirectory();
    const entries = Object.entries(files || {});
    if (!entries.length || entries.length > maxFiles) throw new Error(`Le projet doit contenir entre 1 et ${maxFiles} fichiers pour exécuter une tâche.`);
    let totalBytes = 0;
    const currentFiles = new Set();
    for (const [rawPath, value] of entries) {
      const name = normalizePath(rawPath);
      const bytes = fileBytes(name, value);
      totalBytes += Buffer.byteLength(bytes);
      currentFiles.add(name);
    }
    if (totalBytes > maxSourceBytes) throw new Error('Le projet dépasse la limite de 32 Mo pour une tâche locale.');
    for (const oldPath of knownFiles) {
      if (currentFiles.has(oldPath)) continue;
      await fs.rm(path.resolve(tempDir, ...oldPath.split('/')), { force: true, recursive: true });
    }
    for (const [rawPath, value] of entries) {
      const name = normalizePath(rawPath);
      const destination = path.resolve(tempDir, ...name.split('/'));
      if (!destination.startsWith(`${tempDir}${path.sep}`)) throw new Error('Un fichier du projet sort du dossier temporaire.');
      await fs.mkdir(path.dirname(destination), { recursive: true });
      const bytes = fileBytes(name, value);
      await fs.writeFile(destination, bytes, Buffer.isBuffer(bytes) ? undefined : 'utf8');
    }
    knownFiles = currentFiles;
  }

  async function installDependencies(files, manifest, onProgress) {
    const lock = typeof files['package-lock.json'] === 'string' ? files['package-lock.json'] : '';
    const fingerprint = dependencyFingerprint(files);
    if (installedFingerprint === fingerprint && await fs.stat(path.join(tempDir, 'node_modules')).then(() => true).catch(() => false)) return { installed: false, logs: '' };
    const env = minimalProcessEnvironment(npmrcPath, globalNpmrcPath);
    const useCi = Boolean(lock);
    const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
    const installArgs = ['install', '--no-audit', '--no-fund', '--no-progress', '--foreground-scripts'];
    const ciArgs = ['ci', '--no-audit', '--no-fund', '--no-progress', '--foreground-scripts'];
    const saveGeneratedLock = async () => {
      const generatedLock = await fs.readFile(path.join(tempDir, 'package-lock.json'), 'utf8').catch(() => '');
      if (!generatedLock) return false;
      if (Buffer.byteLength(generatedLock) > 8 * 1024 * 1024) throw new Error('package-lock.json dépasse la taille maximale autorisée et n’est pas enregistré dans le projet.');
      if (lockContainsCredentials(generatedLock)) throw new Error('package-lock.json contient une URL avec des identifiants. Le verrouillage est gardé dans le dossier temporaire et n’est pas enregistré dans le projet.');
      files['package-lock.json'] = generatedLock;
      return true;
    };
    let result;
    if (useCi) {
      onProgress?.('Installation reproductible avec package-lock.json');
      try {
        result = await runProcess(npm, ciArgs, { cwd: tempDir, env, signal, timeoutMs: installTimeoutMs, onOutput });
      } catch (error) {
        if (!isPackageLockMismatch(error)) throw error;
        onProgress?.('Réparation de package-lock.json');
        try {
          await runProcess(npm, ['install', '--package-lock-only', '--ignore-scripts', '--no-audit', '--no-fund', '--no-progress'], {
            cwd: tempDir, env, signal, timeoutMs: installTimeoutMs, onOutput,
          });
          await saveGeneratedLock();
          onProgress?.('Nouvelle installation reproductible avec package-lock.json');
          result = await runProcess(npm, ciArgs, { cwd: tempDir, env, signal, timeoutMs: installTimeoutMs, onOutput });
        } catch (repairError) {
          const combined = new Error(`package-lock.json a été désynchronisé; Shark a tenté de le réparer automatiquement. ${repairError.message || 'La réparation a échoué.'}`);
          combined.buildLog = [error.buildLog, repairError.buildLog].filter(Boolean).join('\n--- réparation du verrou ---\n').slice(-outputLimit);
          combined.exitCode = repairError.exitCode ?? error.exitCode;
          throw combined;
        }
      }
    } else {
      onProgress?.('Installation des dépendances npm');
      result = await runProcess(npm, installArgs, { cwd: tempDir, env, signal, timeoutMs: installTimeoutMs, onOutput });
    }
    await saveGeneratedLock();
    installedFingerprint = dependencyFingerprint(files);
    return { installed: true, logs: result.logs, manifest };
  }

  return {
    async run(files, { task, script = '', onProgress: progress } = {}) {
      await syncFiles(files);
      const manifest = parsePackageJson(files);
      const env = minimalProcessEnvironment(npmrcPath, globalNpmrcPath);
      if (task === 'web_install_dependencies') return { ...(await installDependencies(files, manifest, progress)), scripts: Object.keys(manifest.scripts) };
      if (task === 'web_build') script = 'build';
      if (task === 'web_test') script = ['test', 'test:unit'].find((name) => typeof manifest.scripts[name] === 'string') || 'test';
      if (task === 'web_lint') script = ['lint', 'check:lint'].find((name) => typeof manifest.scripts[name] === 'string') || 'lint';
      if (task === 'web_typecheck') script = ['typecheck', 'type-check', 'check:types'].find((name) => typeof manifest.scripts[name] === 'string') || 'typecheck';
      if (task === 'web_check') script = ['check', 'verify'].find((name) => typeof manifest.scripts[name] === 'string') || 'check';
      if (!scriptNamePattern.test(script)) throw new Error('Le nom du script doit contenir uniquement des lettres, chiffres, deux-points, tirets ou tirets bas.');
      if (typeof manifest.scripts[script] !== 'string') throw new Error(`Le script npm « ${script} » n’existe pas. Scripts disponibles : ${Object.keys(manifest.scripts).join(', ') || 'aucun'}.`);
      const installation = await installDependencies(files, manifest, progress);
      progress?.(`Exécution de npm run ${script}`);
      const viteBuildArgs = task === 'web_build' && isViteProjectFiles(files) && /\bvite\s+build\b/i.test(manifest.scripts[script])
        ? ['--', '--base=./']
        : [];
      const timeoutMs = task === 'web_script' ? customScriptTimeoutMs : scriptTimeoutMs;
      const result = await runProcess(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['run', script, ...viteBuildArgs], {
        cwd: tempDir, env, signal, timeoutMs, onOutput,
      });
      let previewHtml = '';
      if (task === 'web_build') {
        const outputDir = path.join(tempDir, 'dist');
        const builtHtml = await fs.readFile(path.join(outputDir, 'index.html'), 'utf8').catch(() => '');
        if (builtHtml) {
          previewHtml = await inlineBuiltOutput(builtHtml, outputDir);
          if (!/<script\b[^>]*type=["']module["']/i.test(previewHtml) || Buffer.byteLength(previewHtml) > maxSourceBytes) {
            throw new Error('Le build npm ne fournit pas un aperçu Web statique complet.');
          }
        }
      }
      const generatedLock = await fs.readFile(path.join(tempDir, 'package-lock.json'), 'utf8').catch(() => '');
      if (generatedLock && Buffer.byteLength(generatedLock) <= 8 * 1024 * 1024 && !lockContainsCredentials(generatedLock)) files['package-lock.json'] = generatedLock;
      return { ...result, script, installed: installation.installed, scripts: Object.keys(manifest.scripts), previewHtml };
    },
    async dispose() {
      disposed = true;
      if (tempDir) await fs.rm(tempDir, { recursive: true, force: true }).catch(() => {});
    },
  };
}

export async function buildViteProjectWithNpm(files, { signal, onProgress } = {}) {
  const runtime = createWebProjectRuntime({ signal });
  try {
    const result = await runtime.run(files, { task: 'web_build', onProgress });
    if (!result.previewHtml) throw new Error('Le build npm a réussi, mais aucun dist/index.html compilé n’a été produit.');
    return result;
  } finally {
    await runtime.dispose();
  }
}
