import path from 'node:path';
import vm from 'node:vm';
import { spawnSync } from 'node:child_process';

function relativeAsset(from, reference) {
  const value = String(reference || '').trim();
  if (!value || /^(?:[a-z][a-z\d+.-]*:|\/\/|#)/i.test(value)) return null;
  let decoded;
  try { decoded = decodeURIComponent(value.split(/[?#]/)[0]); } catch { return null; }
  const result = path.posix.normalize(path.posix.join(path.posix.dirname(from), decoded));
  return result.startsWith('../') || result === '..' ? null : result;
}

function balancedCss(source) {
  let depth = 0, quote = '', comment = false, escape = false;
  for (let i = 0; i < source.length; i++) {
    const c = source[i], next = source[i + 1];
    if (comment) { if (c === '*' && next === '/') { comment = false; i++; } continue; }
    if (quote) { if (escape) escape = false; else if (c === '\\') escape = true; else if (c === quote) quote = ''; continue; }
    if (c === '/' && next === '*') { comment = true; i++; continue; }
    if (c === '"' || c === "'") { quote = c; continue; }
    if (c === '{') depth++;
    if (c === '}' && --depth < 0) return false;
  }
  return depth === 0 && !quote && !comment;
}

export function validateGeneratedFiles(files = {}, complete = true, { backend = false, appExperience = false } = {}) {
  const issues = [];
  const html = files['index.html'];
  if (!html) return ['Le fichier index.html est absent.'];
  if (!complete || !/<\/html\s*>/i.test(html)) issues.push('Le document HTML est incomplet ou sa balise de fermeture manque.');
  if (!/<meta\b[^>]*name\s*=\s*["']?viewport\b/i.test(html)) issues.push('La balise meta viewport manque dans index.html.');

  if (appExperience) {
    const textFiles = Object.entries(files).filter(([, value]) => typeof value === 'string' && !/^data:[^;,]+;base64,/i.test(value));
    const source = textFiles.map(([, value]) => value).join('\n');
    const styles = textFiles.filter(([file]) => /\.css$/i.test(file)).map(([, value]) => value).join('\n');
    const scripts = textFiles.filter(([file]) => /\.(?:js|mjs|jsx|ts|tsx)$/i.test(file)).map(([, value]) => value).join('\n');
    if (!/<main\b/i.test(source) || !/<h1\b/i.test(source)) issues.push('Conseil qualité : ajoute une structure principale et un titre de page accessibles.');
    if (!styles || !scripts) issues.push('Conseil qualité : sépare l’interface en modules de styles et de logique lorsque le projet le justifie.');
    if (!/@media\b|\bclamp\s*\(|\bminmax\s*\(/i.test(styles)) issues.push('Conseil qualité : améliore l’adaptation aux petits et grands écrans.');
    if (!/(?:prefers-color-scheme\s*:\s*dark|\[data-theme\s*=\s*["']dark|\.theme-dark|\.dark-theme|\.dark(?:\s|[,:{]))/i.test(styles)
        || !/(?:theme|th[eè]me).{0,120}(?:toggle|switch|bouton|button)|(?:toggle|switch|bouton|button).{0,120}(?:theme|th[eè]me)/is.test(scripts)) {
      issues.push('Conseil qualité : ajoute des thèmes clair et sombre ainsi qu’un contrôle accessible pour les basculer.');
    }
    if (!/\bfr\s*[:=]/i.test(source) || !/\ben\s*[:=]/i.test(source) || !/\bar\s*[:=]/i.test(source)
        || !/navigator\.(?:languages?|language)|Intl\.Locale/i.test(scripts)
        || !/(?:dir.{0,48}rtl|rtl.{0,48}dir|setAttribute\(\s*["']dir["']|\[dir\s*=\s*["']rtl)/i.test(source)) {
      issues.push('Conseil qualité : ajoute le français, l’anglais et l’arabe, détecte la locale du navigateur et active le RTL en arabe.');
    }
  }

  if (backend) {
    const required = [
      'api/config.js', 'backend/package.json', 'backend/.env.example', 'backend/.gitignore', 'backend/README.md',
      'backend/src/server.js', 'backend/src/app.js', 'backend/src/config/env.js', 'backend/src/routes/index.js',
      'backend/src/routes/health.js', 'backend/src/middleware/error-handler.js',
    ];
    for (const file of required) if (files[file] === undefined) issues.push(`Le projet full-stack doit inclure ${file}.`);
    try {
      const manifest = JSON.parse(files['backend/package.json'] || '{}');
      if (manifest.type !== 'module' || !manifest.scripts?.start || !manifest.dependencies?.express) {
        issues.push('backend/package.json doit déclarer ES modules, Express et un script start.');
      }
    } catch { /* le contrôle JSON principal signale déjà cette erreur */ }
  }

  const references = [];
  for (const match of html.matchAll(/<(?:script|img|source|video|audio|iframe|link)\b[^>]*?\b(?:src|href|poster)\s*=\s*(["'])(.*?)\1/gi)) {
    if (match[2]) references.push({ from: 'index.html', ref: match[2] });
  }
  for (const [file, source] of Object.entries(files)) {
    const ext = path.posix.extname(file).toLowerCase();
    if (ext === '.css') {
      if (!balancedCss(source)) issues.push(`Les accolades ou chaînes CSS ne sont pas équilibrées dans ${file}.`);
      for (const match of source.matchAll(/url\(\s*(["']?)(.*?)\1\s*\)/gi)) references.push({ from: file, ref: match[2] });
    }
    if (['.js', '.mjs'].includes(ext)) {
      if (source.length > 500000) { issues.push(`Le fichier JavaScript ${file} dépasse la taille de contrôle.`); continue; }
      if (file.startsWith('backend/')) {
        const checked = spawnSync(process.execPath, ['--check', '--input-type=module'], { input: source, encoding: 'utf8', timeout: 3000, windowsHide: true });
        if (checked.error || checked.status !== 0) {
          const detail = String(checked.stderr || checked.error?.message || 'syntaxe invalide').trim().split('\n').at(-1);
          issues.push(`Erreur de syntaxe JavaScript dans ${file} : ${detail}.`);
        }
      } else {
        try { new vm.Script(source, { filename: file }); }
        catch (error) { issues.push(`Erreur de syntaxe JavaScript dans ${file} : ${error.message.split('\n')[0]}.`); }
      }
    }
    if (ext === '.json') {
      try { JSON.parse(source); } catch { issues.push(`Le fichier JSON ${file} n'est pas valide.`); }
    }
  }
  for (const match of html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style\s*>/gi)) {
    if (!balancedCss(match[1])) issues.push('Le CSS intégré dans index.html contient des accolades ou des chaînes non équilibrées.');
    for (const asset of match[1].matchAll(/url\(\s*(["']?)(.*?)\1\s*\)/gi)) references.push({ from: 'index.html', ref: asset[2] });
  }
  for (const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)) {
    const attributes = match[1];
    if (/\bsrc\s*=|\btype\s*=\s*["'](?:application\/json|application\/ld\+json|text\/template)/i.test(attributes) || /\btype\s*=\s*["']module/i.test(attributes)) continue;
    if (match[2].length > 500000) { issues.push('Le JavaScript intégré dans index.html dépasse la taille de contrôle.'); continue; }
    try { new vm.Script(match[2], { filename: 'index.html <script>' }); }
    catch (error) { issues.push(`Erreur de syntaxe JavaScript intégrée dans index.html : ${error.message.split('\n')[0]}.`); }
  }
  for (const { from, ref } of references) {
    const asset = relativeAsset(from, ref);
    if (asset && files[asset] === undefined && files[`public/${asset}`] === undefined) issues.push(`La ressource locale ${ref} référencée dans ${from} est absente.`);
  }
  return [...new Set(issues)].slice(0, 12);
}
