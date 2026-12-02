function parseManifest(files) {
  try {
    const value = JSON.parse(files?.['package.json'] || '');
    return value && typeof value === 'object' && !Array.isArray(value) ? value : null;
  } catch {
    return null;
  }
}

export function isViteProjectFiles(files = {}) {
  const manifest = parseManifest(files);
  const html = typeof files['index.html'] === 'string' ? files['index.html'] : '';
  if (!manifest || !html) return false;

  const dependencies = {
    ...(manifest.dependencies || {}),
    ...(manifest.devDependencies || {}),
    ...(manifest.peerDependencies || {}),
  };
  const scripts = manifest.scripts || {};
  const hasVite = Boolean(dependencies.vite)
    || Object.values(scripts).some((script) => typeof script === 'string' && /(?:^|\s|&)vite(?:\s|$|&)/i.test(script));
  if (!hasVite) return false;

  const entrypoints = [...html.matchAll(/<script\b([^>]*\bsrc\s*=\s*(["'])(.*?)\2[^>]*)>/gi)]
    .filter(([, attributes]) => /\btype\s*=\s*(["'])module\1/i.test(attributes))
    .map(([, , , source]) => String(source).split(/[?#]/)[0].replace(/^\.\//, '').replace(/^\//, ''));
  return entrypoints.some((entry) => entry.startsWith('src/')
    && /\.(?:[cm]?[jt]sx?)$/i.test(entry)
    && typeof files[entry] === 'string');
}

export function isCompiledVitePreview(html = '') {
  if (typeof html !== 'string' || !html.trim()) return false;
  if (/\bsrc\s*=\s*["'](?:\/|\.\/)?src\/[^"']+\.(?:[cm]?[jt]sx?)(?:[?#][^"']*)?["']/i.test(html)) return false;
  return /<script\b(?=[^>]*\btype\s*=\s*(["'])module\1)[^>]*>\s*[\s\S]+?<\/script\s*>/i.test(html);
}
