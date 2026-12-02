import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { build } from 'vite';

const maxFiles = 300;
const maxSourceBytes = 32 * 1024 * 1024;
const maxPreviewBytes = 32 * 1024 * 1024;

function projectFileBytes(name, value) {
  const image = typeof value === 'string' && value.match(/^data:(image\/png);base64,([a-z0-9+/=]+)$/i);
  if (image) {
    if (!name.toLowerCase().endsWith('.png')) throw new Error(`Le fichier binaire ${name} doit utiliser l’extension PNG.`);
    const bytes = Buffer.from(image[2], 'base64');
    if (!bytes.length) throw new Error(`L’image PNG ${name} est invalide.`);
    return bytes;
  }
  if (typeof value !== 'string' || /^data:[^;,]+;base64,/i.test(value)) throw new Error(`Le fichier Vite ${name} doit contenir du texte ou une image PNG valide.`);
  return value;
}

function localModule(id) {
  const resolved = import.meta.resolve(id);
  if (!resolved.startsWith('file:')) throw new Error(`Le module ${id} n’est pas disponible dans Shark.`);
  return fileURLToPath(resolved);
}

const reactAliases = ['react', 'react/jsx-runtime', 'react/jsx-dev-runtime', 'react-dom', 'react-dom/client']
  .map((id) => ({ find: new RegExp(`^${id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`), replacement: localModule(id) }));

function normalizeProjectPath(raw) {
  const name = String(raw || '').replace(/\\/g, '/');
  if (!/^[\w./-]{1,180}$/.test(name) || name.startsWith('/')
    || name.split('/').some((part) => !part || part === '.' || part === '..')
    || /(?:^|\/)(?:node_modules|dist|\.git|\.vite)(?:\/|$)/i.test(name)
    || /(?:^|\/)\.env(?:\.|$)/i.test(name)) {
    throw new Error(`Chemin de fichier Vite invalide : ${name}`);
  }
  return name;
}

function assertFrameworkFiles(files) {
  const entries = Object.entries(files || {});
  if (!entries.length || entries.length > maxFiles) throw new Error(`Un projet Vite doit contenir au maximum ${maxFiles} fichiers.`);
  let totalBytes = 0;
  for (const [name, value] of entries) {
    normalizeProjectPath(name);
    totalBytes += Buffer.byteLength(projectFileBytes(name, value));
  }
  if (totalBytes > maxSourceBytes) throw new Error('Le projet Vite dépasse la limite de 32 Mo.');
  for (const required of ['index.html', 'package.json', 'vite.config.js', 'src/main.jsx', 'src/App.jsx']) {
    if (typeof files[required] !== 'string' || !files[required].trim()) throw new Error(`Le projet Vite doit contenir ${required}.`);
  }
  return totalBytes;
}

function resolveBuiltAsset(reference, outputDir) {
  let decoded;
  try { decoded = decodeURIComponent(String(reference || '').split(/[?#]/)[0]); } catch { return null; }
  if (!decoded || /^(?:[a-z]+:|\/\/|data:|blob:)/i.test(decoded)) return null;
  const relative = decoded.replace(/^\/+/, '').replace(/^\.\//, '');
  const candidate = path.resolve(outputDir, ...relative.replace(/\\/g, '/').split('/'));
  if (!candidate.startsWith(`${path.resolve(outputDir)}${path.sep}`)) return null;
  return candidate;
}

const mimeTypes = {
  '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json',
  '.ico': 'image/x-icon', '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.otf': 'font/otf',
};

async function assetDataUrl(reference, outputDir) {
  const target = resolveBuiltAsset(reference, outputDir);
  if (!target) return null;
  const bytes = await fs.readFile(target).catch(() => null);
  if (!bytes) return null;
  const mime = mimeTypes[path.extname(target).toLowerCase()] || 'application/octet-stream';
  return `data:${mime};base64,${bytes.toString('base64')}`;
}

export async function inlineBuiltOutput(html, outputDir) {
  html = html.replace(/<link\b(?=[^>]*\brel=["']modulepreload["'])[^>]*>/gi, '');
  html = await replaceAsync(html, /<script\b([^>]*\bsrc\s*=\s*(["'])(.*?)\2[^>]*)>\s*<\/script\s*>/gi, async (tag, attrs, _quote, src) => {
    if (!/\btype\s*=\s*(["'])module\1/i.test(attrs)) return tag;
    const target = resolveBuiltAsset(src, outputDir);
    if (!target) return tag;
    const script = await fs.readFile(target, 'utf8').catch(() => null);
    return script === null ? tag : `<script type="module">\n${script.replace(/<\/script/gi, '<\\/script')}\n</script>`;
  });
  html = await replaceAsync(html, /<link\b([^>]*\brel\s*=\s*(["'])stylesheet\2[^>]*)>/gi, async (tag, attrs) => {
    const href = attrs.match(/\bhref\s*=\s*(["'])(.*?)\1/i)?.[2];
    if (!href) return tag;
    const target = resolveBuiltAsset(href, outputDir);
    if (!target) return tag;
    const css = await fs.readFile(target, 'utf8').catch(() => null);
    return css === null ? tag : `<style>\n${css.replace(/<\/style/gi, '<\\/style')}\n</style>`;
  });
  html = await replaceAsync(html, /\b(src|href|poster|xlink:href)\s*=\s*(["'])(.*?)\2/gi, async (tag, attr, quote, ref) => {
    const dataUrl = await assetDataUrl(ref, outputDir);
    return dataUrl ? `${attr}=${quote}${dataUrl}${quote}` : tag;
  });
  return html;
}

async function replaceAsync(value, regex, replacer) {
  const matches = [...value.matchAll(regex)];
  if (!matches.length) return value;
  const replacements = await Promise.all(matches.map((match) => replacer(...match, match.index, value)));
  let output = '';
  let cursor = 0;
  matches.forEach((match, index) => {
    output += value.slice(cursor, match.index) + replacements[index];
    cursor = match.index + match[0].length;
  });
  return output + value.slice(cursor);
}

export async function buildViteProject(files = {}, { locale = 'fr' } = {}) {
  assertFrameworkFiles(files);
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'shark-vite-project-'));
  const outputDir = path.join(tempDir, 'dist');
  try {
    for (const [rawPath, content] of Object.entries(files)) {
      const name = normalizeProjectPath(rawPath);
      const destination = path.resolve(tempDir, ...name.split('/'));
      if (!destination.startsWith(`${tempDir}${path.sep}`)) throw new Error('Un chemin Vite sort du dossier de compilation.');
      await fs.mkdir(path.dirname(destination), { recursive: true });
      const bytes = projectFileBytes(name, content);
      await fs.writeFile(destination, bytes, typeof bytes === 'string' ? 'utf8' : undefined);
    }

    await build({
      configFile: false,
      root: tempDir,
      base: './',
      logLevel: 'error',
      plugins: [react()],
      define: { 'import.meta.env.VITE_SHARK_LOCALE': JSON.stringify(['fr', 'en', 'ar'].includes(locale) ? locale : 'fr') },
      resolve: { alias: reactAliases, dedupe: ['react', 'react-dom'] },
      build: {
        outDir: outputDir,
        emptyOutDir: true,
        cssCodeSplit: false,
        assetsInlineLimit: 8 * 1024 * 1024,
        rollupOptions: { output: { inlineDynamicImports: true } },
      },
    });

    const sourceHtml = await fs.readFile(path.join(outputDir, 'index.html'), 'utf8');
    const html = await inlineBuiltOutput(sourceHtml, outputDir);
    if (!/<script\b[^>]*type=["']module["']/i.test(html) || Buffer.byteLength(html) > maxPreviewBytes) {
      throw new Error('L’aperçu Vite est incomplet ou dépasse la limite de taille.');
    }
    return html;
  } catch (error) {
    const details = String(error?.message || error).replace(/\x1b\[[0-9;]*m/g, '').slice(0, 1800);
    throw new Error(`Compilation Vite impossible : ${details}`);
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true }).catch(() => {});
  }
}
