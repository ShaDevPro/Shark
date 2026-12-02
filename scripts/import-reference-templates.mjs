import fs from 'node:fs/promises';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sourceRoot = path.resolve(process.argv[2] || path.join(projectRoot, 'builder-main', 'src', 'templates'));
const licensePath = path.resolve(path.dirname(sourceRoot), '..', 'LICENSE');
const thirdPartyNoticePath = path.resolve(path.dirname(sourceRoot), '..', 'THIRD_PARTY_NOTICES.md');
const thirdPartyLicensesPath = path.resolve(path.dirname(sourceRoot), '..', 'licenses');
const outputRoots = [
  path.join(projectRoot, 'server', 'src', 'templates', 'reference'),
  path.join(projectRoot, 'backend', 'src', 'templates', 'reference'),
];

const chosen = [
  ['landing-page', 'Page de lancement', 'Product landing page', 'صفحة إطلاق منتج', 'Présentez un produit avec une page d’accueil, des tarifs, une FAQ et une liste d’attente.', 'Launch a product with a homepage, pricing, FAQ, and waitlist.', 'أطلق منتجاً بصفحة رئيسية وأسعار وأسئلة شائعة وقائمة انتظار.'],
  ['designer-portfolio', 'Portfolio créatif', 'Creative portfolio', 'معرض أعمال إبداعي', 'Présentez vos projets, votre parcours et vos coordonnées dans un portfolio responsive.', 'Showcase projects, background, and contact details in a responsive portfolio.', 'اعرض مشاريعك وخبراتك وبيانات التواصل في معرض أعمال متجاوب.'],
  ['link-in-bio', 'Page de liens', 'Link in bio', 'صفحة روابط شخصية', 'Rassemblez vos liens, votre profil et vos réseaux sur une page mobile élégante.', 'Bring your links, profile, and social accounts together on a polished mobile page.', 'اجمع روابطك وملفك وحساباتك الاجتماعية في صفحة أنيقة للهاتف.'],
  ['bookkeeping-service', 'Gestion comptable', 'Bookkeeping service', 'خدمات مسك الدفاتر', 'Présentez vos services, vos offres et votre prise de rendez-vous.', 'Present services, pricing, and appointment booking for a bookkeeping business.', 'اعرض الخدمات والأسعار وحجز المواعيد لخدمات مسك الدفاتر.'],
  ['convenience-store', 'Commerce de proximité', 'Neighborhood shop', 'متجر الحي', 'Créez une vitrine de commerce avec horaires, rayons et informations pratiques.', 'Create a neighborhood shop website with hours, departments, and useful details.', 'أنشئ موقعاً لمتجر محلي يتضمن ساعات العمل والأقسام والمعلومات المفيدة.'],
  ['tax-preparation', 'Préparation fiscale', 'Tax preparation', 'إعداد الضرائب', 'Expliquez vos services fiscaux et guidez les visiteurs vers une consultation.', 'Explain tax services and guide visitors toward a consultation.', 'اشرح الخدمات الضريبية ووجّه الزوار لحجز استشارة.'],
  ['plumbing-service', 'Service de plomberie', 'Plumbing service', 'خدمات السباكة', 'Présentez vos interventions, zones couvertes, avis et demande de devis.', 'Show services, coverage areas, reviews, and quote requests.', 'اعرض الخدمات ومناطق التغطية والتقييمات وطلبات الأسعار.'],
  ['laundromat', 'Laverie', 'Laundromat', 'مغسلة ملابس', 'Affichez les services, horaires, tarifs et offres de votre laverie.', 'Show laundry services, hours, pricing, and promotions.', 'اعرض خدمات المغسلة وساعات العمل والأسعار والعروض.'],
  ['insurance-agency', 'Agence d’assurance', 'Insurance agency', 'وكالة تأمين', 'Présentez vos garanties, votre équipe et un formulaire de demande de conseil.', 'Present coverage options, your team, and a request for advice form.', 'اعرض خيارات التغطية وفريقك ونموذج طلب استشارة.'],
  ['physical-therapy', 'Cabinet de kinésithérapie', 'Physical therapy clinic', 'عيادة علاج طبيعي', 'Présentez vos soins, praticiens, horaires et prise de rendez-vous.', 'Present treatments, practitioners, hours, and appointment booking.', 'اعرض العلاجات والمعالجين وساعات العمل وحجز المواعيد.'],
];

const mimeTypes = {
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif',
  '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf',
  '.mp4': 'video/mp4', '.webm': 'video/webm', '.mp3': 'audio/mpeg', '.pdf': 'application/pdf',
};

async function walkFiles(directory, relative = '') {
  const entries = await fs.readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    if (entry.name === '.DS_Store') continue;
    const rel = relative ? `${relative}/${entry.name}` : entry.name;
    if (entry.isDirectory()) files.push(...await walkFiles(path.join(directory, entry.name), rel));
    else files.push(rel);
  }
  return files;
}

function stripReferenceRuntime(html) {
  return String(html)
    .replace(/<script\b[^>]*src=["']https?:\/\/builder\.puter\.com\/runtime\.js["'][^>]*>\s*<\/script\s*>/gi, '')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, (script) => /window\.onerror\s*=|window\.parent\.postMessage/.test(script) ? '' : script);
}

async function makeThumbnail(sourceFile, targetFile) {
  const magick = spawnSync('magick', [sourceFile, '-resize', '756x473^', '-gravity', 'center', '-extent', '756x473', '-strip', '-quality', '76', targetFile], { windowsHide: true, stdio: 'ignore' });
  if (magick.status !== 0) await fs.copyFile(sourceFile, targetFile.replace(/\.webp$/i, '.png'));
  return magick.status === 0 ? 'thumbnail.webp' : 'thumbnail.png';
}

const manifest = [];
for (const [slug, name, nameEn, nameAr, description, descriptionEn, descriptionAr] of chosen) {
  const sourceFiles = path.join(sourceRoot, slug, 'files');
  await fs.access(sourceFiles);
  const metadataModule = await import(`${pathToFileURL(path.join(sourceRoot, slug, 'template.js')).href}?import=${Date.now()}`);
  const original = metadataModule.default;
  if ((original.workers || []).length) throw new Error(`Refusing worker-dependent template: ${slug}`);
  const outputRecord = { slug, name, nameEn, nameAr, description, descriptionEn, descriptionAr, category: 'Website' };
  manifest.push(outputRecord);

  for (const outputRoot of outputRoots) {
    const templateRoot = path.join(outputRoot, slug);
    const targetFiles = path.join(templateRoot, 'files');
    await fs.mkdir(targetFiles, { recursive: true });
    for (const relative of await walkFiles(sourceFiles)) {
      const from = path.join(sourceFiles, ...relative.split('/'));
      const to = path.join(targetFiles, ...relative.split('/'));
      await fs.mkdir(path.dirname(to), { recursive: true });
      if (relative.toLowerCase().endsWith('.html')) await fs.writeFile(to, stripReferenceRuntime(await fs.readFile(from, 'utf8')));
      else await fs.copyFile(from, to);
    }
    const screenshot = path.join(sourceRoot, slug, 'screenshot.png');
    try { outputRecord.thumbnail = await makeThumbnail(screenshot, path.join(templateRoot, 'thumbnail.webp')); }
    catch { outputRecord.thumbnail = ''; }
    await fs.writeFile(path.join(outputRoot, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
  }
}

const license = await fs.readFile(licensePath, 'utf8');
const notice = `# Third-party template notices\n\nThe bundled website templates are adapted from the Apache-2.0-licensed Puter AI Builder reference project. Template names, descriptions, and the Shark integration are maintained by Shark. Original project: https://github.com/HeyPuter/builder\n\nThe templates are supplied as independent starting points. Their contents may be edited or removed by the user.\n`;
for (const outputRoot of outputRoots) {
  await fs.mkdir(outputRoot, { recursive: true });
  await fs.writeFile(path.join(outputRoot, 'LICENSE-APACHE-2.0.txt'), license);
  await fs.copyFile(thirdPartyNoticePath, path.join(outputRoot, 'THIRD_PARTY_NOTICES.md'));
  await fs.cp(thirdPartyLicensesPath, path.join(outputRoot, 'licenses'), { recursive: true, force: true });
  await fs.writeFile(path.join(outputRoot, 'NOTICE.md'), notice);
  await fs.writeFile(path.join(outputRoot, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
}
console.log(`Imported ${manifest.length} static templates into the local and hosted Shark backends.`);

function pathToFileURL(filePath) {
  return new URL(`file:///${path.resolve(filePath).replace(/\\/g, '/')}`);
}
