import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { bundleFiles } from './engine/prompts.js';
import { buildViteProject } from './engine/vite-build.js';

const catalogRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), 'templates', 'reference');
const textExtensions = new Set(['.html', '.css', '.js', '.jsx', '.mjs', '.ts', '.tsx', '.json', '.txt', '.md', '.xml', '.svg', '.webmanifest']);
const mimeTypes = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.svg': 'image/svg+xml' };

function validSlug(value) { return /^[a-z0-9-]{1,60}$/.test(String(value || '')); }
export async function listReferenceTemplates() {
  return JSON.parse(await fs.readFile(path.join(catalogRoot, 'manifest.json'), 'utf8'));
}
export async function getReferenceThumbnail(slug) {
  if (!validSlug(slug)) return null;
  const records = await listReferenceTemplates();
  const record = records.find((item) => item.slug === slug);
  if (!record?.thumbnail) return null;
  const target = path.join(catalogRoot, slug, record.thumbnail);
  const data = await fs.readFile(target).catch(() => null);
  if (!data) return null;
  return { data, contentType: mimeTypes[path.extname(target).toLowerCase()] || 'application/octet-stream' };
}
export async function getReferenceTemplate(slug, locale = 'fr') {
  if (!validSlug(slug)) return null;
  const records = await listReferenceTemplates();
  const metadata = records.find((item) => item.slug === slug);
  if (!metadata) return null;
  const base = path.join(catalogRoot, slug, 'files');
  const files = {};
  async function visit(directory, relative = '') {
    const entries = await fs.readdir(directory, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.name === '.DS_Store') continue;
      const filePath = relative ? `${relative}/${entry.name}` : entry.name;
      if (entry.isSymbolicLink()) throw new Error('Template symbolic links are not supported.');
      const absolute = path.join(directory, entry.name);
      if (entry.isDirectory()) await visit(absolute, filePath);
      else {
        const data = await fs.readFile(absolute);
        const extension = path.extname(entry.name).toLowerCase();
        files[filePath] = textExtensions.has(extension)
          ? data.toString('utf8')
          : `data:${mimeTypes[extension] || 'application/octet-stream'};base64,${data.toString('base64')}`;
      }
    }
  }
  await visit(base);
  const language = ['fr', 'en', 'ar'].includes(locale) ? locale : 'fr';
  files['index.html'] = files['index.html'].replace(/(<html\b[^>]*\blang=["'])[^"']+(["'])/i, `$1${language}$2`);
  if (metadata.origin === 'Shark') {
    files['LICENSE-MIT.txt'] = await fs.readFile(path.join(catalogRoot, 'LICENSE-MIT.txt'), 'utf8');
    files['THIRD-PARTY-NOTICES.md'] = '# Avis sur les modèles\n\nCe modèle de départ est créé et maintenu par Shark.\n';
  } else if (metadata.framework === 'vite-react') {
    files['LICENSE-VITE-MIT.txt'] = await fs.readFile(path.join(catalogRoot, 'LICENSE-VITE-MIT.txt'), 'utf8');
    files['THIRD-PARTY-NOTICES.md'] = await fs.readFile(path.join(catalogRoot, 'VITE_TEMPLATE_NOTICES.md'), 'utf8');
  } else {
    const license = await fs.readFile(path.join(catalogRoot, 'LICENSE-APACHE-2.0.txt'), 'utf8');
    const notice = await fs.readFile(path.join(catalogRoot, 'NOTICE.md'), 'utf8');
    const thirdParty = await fs.readFile(path.join(catalogRoot, 'THIRD_PARTY_NOTICES.md'), 'utf8');
    files['LICENSE-APACHE-2.0.txt'] = license;
    files['THIRD-PARTY-NOTICES.md'] = `${notice}\n\n${thirdParty}`;
    const licenseDirectory = path.join(catalogRoot, 'licenses');
    async function visitLicenses(directory, relative = '') {
      for (const entry of await fs.readdir(directory, { withFileTypes: true })) {
        const filePath = relative ? `${relative}/${entry.name}` : entry.name;
        const absolute = path.join(directory, entry.name);
        if (entry.isDirectory()) await visitLicenses(absolute, filePath);
        else files[`licenses/${filePath}`] = await fs.readFile(absolute, 'utf8');
      }
    }
    await visitLicenses(licenseDirectory);
  }
  const fileCount = Object.keys(files).length;
  const totalBytes = Object.values(files).reduce((sum, value) => sum + Buffer.byteLength(value), 0);
  if (!files['index.html'] || fileCount > 40 || totalBytes > 4 * 1024 * 1024) {
    throw new Error('The selected template exceeds the import limits.');
  }
  const html = metadata.framework === 'vite-react'
    ? await buildViteProject(files, { locale: ['fr', 'en', 'ar'].includes(locale) ? locale : 'fr' })
    : bundleFiles(files);
  if (!html) throw new Error('The selected template has no valid index.html.');
  return { metadata, files, html, target: metadata.framework === 'vite-react' ? 'web-vite' : 'web' };
}
