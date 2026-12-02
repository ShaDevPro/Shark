import zlib from 'node:zlib';

const FONT = {
  A: ['01110','10001','10001','11111','10001','10001','10001'], B: ['11110','10001','10001','11110','10001','10001','11110'],
  C: ['01111','10000','10000','10000','10000','10000','01111'], D: ['11110','10001','10001','10001','10001','10001','11110'],
  E: ['11111','10000','10000','11110','10000','10000','11111'], F: ['11111','10000','10000','11110','10000','10000','10000'],
  G: ['01111','10000','10000','10111','10001','10001','01110'], H: ['10001','10001','10001','11111','10001','10001','10001'],
  I: ['11111','00100','00100','00100','00100','00100','11111'], J: ['00111','00010','00010','00010','10010','10010','01100'],
  K: ['10001','10010','10100','11000','10100','10010','10001'], L: ['10000','10000','10000','10000','10000','10000','11111'],
  M: ['10001','11011','10101','10101','10001','10001','10001'], N: ['10001','11001','10101','10011','10001','10001','10001'],
  O: ['01110','10001','10001','10001','10001','10001','01110'], P: ['11110','10001','10001','11110','10000','10000','10000'],
  Q: ['01110','10001','10001','10001','10101','10010','01101'], R: ['11110','10001','10001','11110','10100','10010','10001'],
  S: ['01111','10000','10000','01110','00001','00001','11110'], T: ['11111','00100','00100','00100','00100','00100','00100'],
  U: ['10001','10001','10001','10001','10001','10001','01110'], V: ['10001','10001','10001','10001','10001','01010','00100'],
  W: ['10001','10001','10001','10101','10101','10101','01010'], X: ['10001','10001','01010','00100','01010','10001','10001'],
  Y: ['10001','10001','01010','00100','00100','00100','00100'], Z: ['11111','00001','00010','00100','01000','10000','11111'],
  0: ['01110','10001','10011','10101','11001','10001','01110'], 1: ['00100','01100','00100','00100','00100','00100','01110'],
  2: ['01110','10001','00001','00010','00100','01000','11111'], 3: ['11110','00001','00001','01110','00001','00001','11110'],
  4: ['00010','00110','01010','10010','11111','00010','00010'], 5: ['11111','10000','10000','11110','00001','00001','11110'],
  6: ['01110','10000','10000','11110','10001','10001','01110'], 7: ['11111','00001','00010','00100','01000','01000','01000'],
  8: ['01110','10001','10001','01110','10001','10001','01110'], 9: ['01110','10001','10001','01111','00001','00001','01110'],
};
const DEFAULT_GLYPH = ['00100','01110','11111','01110','00100','00000','00000'];

const CATEGORY_PATHS = {
  operations: 'M29 34H79V78H29Z M29 46H79 M40 28V40 M68 28V40 M38 56L43 61L51 52 M57 56H70 M38 68L43 73L51 64 M57 68H70',
  commerce: 'M30 40H78L74 78H34Z M40 40V34C40 23 68 23 68 34V40 M43 52H65',
  finance: 'M27 78H81 M34 70V55H46V70 M53 70V43H65V70 M72 70V30H82V70 M33 47L52 37L65 41L81 25',
  health: 'M44 27H64V43H81V63H64V80H44V63H27V43H44Z',
  food: 'M34 27V51 M27 27V41 M41 27V41 M34 51V80 M69 27V80 M69 27C84 39 84 53 69 60',
  education: 'M20 37L54 48L88 37L54 26Z M20 37V67L54 80V48 M88 37V67L54 80 M77 41V61',
  travel: 'M54 82C45 68 31 53 31 43A23 23 0 1 1 77 43C77 53 63 68 54 82Z M46 43A8 8 0 1 0 62 43A8 8 0 1 0 46 43',
  communication: 'M27 30H81V68H51L34 81V68H27Z M39 48H40 M54 48H55 M69 48H70',
  spark: 'M54 22L63 45L86 54L63 63L54 86L45 63L22 54L45 45Z',
};

const STOP_WORDS = new Set(`a an the my your new create creates created build make develop design generate construct implement please for to of in on with an app application applications web website site mobile android native kotlin jetpack compose responsive moderne modern une un des du de la le les l d au aux mon ma mes notre votre pour avec et qui que ou dans projet projets texte joint jointe attache attachee attached described decrit decrite decrits decrites description changes changement changements modification modifications correction corrige corriger applique appliquer appliquez modifie modifier improve improve update updates change apply fix bug existing current this that app appli apps internet natif native cree creer creer concevoir developpe developper realise realiser faire moi veux souhaite voudrais aimerais petit petite test demo sample destiné destinée destinés destinées afin permettant dont dans lesquels lesquelles pour que`.split(/\s+/));

function normalized(value) {
  return String(value || '').normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim();
}

function displayName(value) {
  const cleaned = String(value || '').replace(/[«»“”"'‘’]/g, '').replace(/[\s,;:.-]+$/g, '').replace(/^\s+|\s+$/g, '').replace(/\s+/g, ' ');
  return Array.from(cleaned).slice(0, 56).join('').trim();
}

function isStopWord(value) {
  return STOP_WORDS.has(normalized(value).replace(/^(?:l|d)['’]/u, ''));
}

export function projectFilenameSlug(value, fallback = 'app') {
  let slug = String(value || '')
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, ' ')
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64)
    .replace(/^-+|-+$/g, '');
  if (!slug) slug = fallback;
  if (/^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])$/i.test(slug)) slug = `${slug}-app`;
  return slug;
}

export function projectNameFromPrompt(prompt, fallback = '') {
  const source = String(prompt || '').trim();
  const explicitPatterns = [
    /(?:nomm[ée]e?|appel[ée]e?|s['’]appelle|s['’]appelant|called|named|titled|app(?:lication)?\s+name\s*(?:is|:))\s*[«“"'‘]([^»”"'’\r\n]{2,56})[»”"'’]/iu,
  ];
  for (const pattern of explicitPatterns) {
    const match = source.match(pattern);
    const value = displayName(match?.[1]);
    if (value && !isGenericProjectName(value)) return value;
  }

  const unquoted = source.match(/(?:nomm[ée]e?|appel[ée]e?|s['’]appelle|called|named|titled)\s+([\p{L}\p{N}][^,;.!?\r\n]{1,79})/iu);
  if (unquoted?.[1]) {
    const candidate = displayName(unquoted[1].split(/\s+(?=(?:pour|destin[ée]s?|afin|qui|avec|dont|dans|à|permettant|designed|for|with|that|which|so)\b)/iu, 1)[0]);
    if (candidate && !isGenericProjectName(candidate)) return candidate;
  }

  let phrase = source.split(/\r?\n/, 1)[0].split(/[.!?]/, 1)[0];
  phrase = phrase.replace(/^[\s\p{P}]*(?:(?:please\s+)?(?:i want|i need|i would like|je veux|je souhaite|je voudrais|j['’]aimerais|j['’]aimerai|peux-tu|pourrais-tu|je cherche à)\s+)?(?:create|build|make|develop|design|generate|construct|implement|cr[eé]e(?:r|z)?|con[çc]ois|d[eé]veloppe(?:r|z)?|g[eé]n[eé]re(?:r|z)?|r[eé]alise(?:r|z)?|fais|applique(?:r|z)?|modifie(?:r|z)?|corrige(?:r|z)?|am[eé]liore(?:r|z)?|أنشئ|انشئ|صمم|ابنِ)\s+/iu, '');
  phrase = phrase.replace(/^(?:(?:a|an|the|une?|des?|du|de la|de l['’]|my|mon|ma|mes|pour|for|to|avec|with)\s+)+/iu, '');
  phrase = phrase.replace(/\b(?:responsive|web|website|site internet|site web|application web|web app|android|ios|native|natif|kotlin|jetpack compose|compose|mobile|app|apps|application|applications|site|plateforme|plateform|logiciel|logiciels|une|un|the|a|an|for|to|with|pour|avec|de|du|des|la|le|les|au|aux|dans|projet|projets|texte|joint|jointe|attach[eé]|described|description|changes|changement|changements|modification|modifications|correction|corrige|corriger|applique|appliquer|modifie|modifier|am[eé]liore|improve|update|updates|change|apply|fix|bug|existing|current|this|that|and|et|qui|que|my|mon|ma|mes|ou|l|d|حسن|تطبيق|تطبيقات|موقع|الويب|اندرويد|أندرويد)\b/giu, ' ');
  const words = phrase.split(/[^\p{L}\p{N}'’-]+/u).filter((word) => word && !isStopWord(word));
  const candidate = displayName(words.slice(0, 4).join(' '));
  if (candidate && !isGenericProjectName(candidate)) return candidate[0].toLocaleUpperCase() + candidate.slice(1);
  const safeFallback = displayName(fallback);
  return safeFallback && !isGenericProjectName(safeFallback) ? safeFallback : 'Nouvelle application';
}

export function isGenericProjectName(name, prompt = '') {
  const current = normalized(name);
  if (!current || ['sans titre', 'untitled', 'new project', 'nouveau projet', 'nouvelle application', 'shark app'].includes(current)) return true;
  const tokens = current.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  if (tokens.length && tokens.every((word) => STOP_WORDS.has(normalized(word)))) return true;
  if (/^(?:applique|appliquer|modifie|modifier|corrige|corriger|ameliore|improve|update|change|apply|fix)\b.*\b(?:projet|project|change|changes|modification|modifications|texte|text|attached|joint|jointe)\b/u.test(current)) return true;
  if (/^(?:cree|create|build|make|develop|construis|concevoir|generate|developpe)\b/u.test(current)
      && /\b(?:application|app|site|website|web|android|native|natif|kotlin|compose|responsive|mobile)\b/u.test(current)) return true;
  const legacy = String(prompt || '').replace(/[^\p{L}\p{N}\s'-]/gu, ' ').split(/\s+/).filter(Boolean).slice(0, 5).join(' ');
  return Boolean(legacy && normalized(legacy) === current && /^(?:cr[eé]e|create|build|make|construis|concevoir|develop|développe)\b/iu.test(current));
}

function hash(value) {
  let result = 2166136261;
  for (const char of String(value)) result = Math.imul(result ^ char.codePointAt(0), 16777619);
  return result >>> 0;
}

function hslToHex(hue, saturation, lightness) {
  const s = saturation / 100;
  const l = lightness / 100;
  const k = (n) => (n + hue / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const channel = (n) => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))))).toString(16).padStart(2, '0');
  return `#${channel(0)}${channel(8)}${channel(4)}`;
}

function chooseCategory(text) {
  const value = normalized(text);
  if (/intervention|maintenance|repair|service|work order|field service|task|tache|chantier|operation|operationnel|planning|calendar|agenda|rendez|صيانة|مهام|مواعيد/u.test(value)) return 'operations';
  if (/commerce|shop|store|boutique|vente|stock|inventory|market|e-commerce|shopping|متجر|تجارة/u.test(value)) return 'commerce';
  if (/finance|budget|bank|money|payment|invoice|facture|compta|expense|revenue|salary|billing|financial|مالي|ميزانية|فاتورة/u.test(value)) return 'finance';
  if (/health|medical|doctor|patient|sante|clinique|clinic|care|wellness|medecin|صحة|طبيب|مرضى/u.test(value)) return 'health';
  if (/restaurant|food|recipe|cuisine|menu|cafe|coffee|bakery|pizza|restaurant|مطعم|طعام|وصفات/u.test(value)) return 'food';
  if (/school|education|course|student|teacher|formation|ecole|learning|lesson|education|تعليم|مدرسة|دورة/u.test(value)) return 'education';
  if (/travel|trip|hotel|map|voyage|reservation|booking|tourism|flight|travel|سفر|فندق|رحلة/u.test(value)) return 'travel';
  if (/chat|message|messaging|social|community|discussion|conversation|messagerie|reseau social|دردشة|رسائل/u.test(value)) return 'communication';
  return 'spark';
}

function identityFor(name, summary = '', prompt = '') {
  const safeName = displayName(name) || 'Nouvelle application';
  const seed = hash(normalized(safeName));
  const hue = seed % 360;
  const category = chooseCategory(`${safeName} ${summary} ${prompt}`);
  const initial = Array.from(safeName).find((char) => /[\p{L}\p{N}]/u.test(char))?.toLocaleUpperCase() || 'S';
  return {
    name: safeName,
    initial,
    category,
    primary: hslToHex(hue, 70, 42),
    secondary: hslToHex((hue + 30) % 360, 76, 34),
    accent: hslToHex((hue + 46) % 360, 84, 60),
  };
}

function xml(value) {
  return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

function glyphPath(initial) {
  const rows = FONT[initial] || DEFAULT_GLYPH;
  const cell = 7;
  const left = 36;
  const top = 29;
  const commands = [];
  rows.forEach((row, y) => [...row].forEach((pixel, x) => {
    if (pixel === '1') commands.push(`M${left + x * cell},${top + y * cell}h${cell - 1}v${cell - 1}h-${cell - 1}z`);
  }));
  return commands.join('');
}

function svgIcon(identity) {
  const name = xml(identity.name);
  const initial = xml(identity.initial);
  const symbol = CATEGORY_PATHS[identity.category] || CATEGORY_PATHS.spark;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" role="img" aria-label="${name}"><defs><linearGradient id="brand" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${identity.primary}"/><stop offset="1" stop-color="${identity.secondary}"/></linearGradient><radialGradient id="shine"><stop stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><rect width="512" height="512" rx="124" fill="url(#brand)"/><circle cx="132" cy="106" r="194" fill="url(#shine)"/><text x="238" y="348" text-anchor="middle" fill="#fff" font-family="Inter,Arial,sans-serif" font-size="258" font-weight="750">${initial}</text><circle cx="386" cy="382" r="74" fill="${identity.accent}" stroke="#fff" stroke-opacity=".72" stroke-width="12"/><path d="${symbol}" transform="translate(326 322) scale(1.12)" fill="none" stroke="#fff" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

function pngCrc(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const name = Buffer.from(type);
  const output = Buffer.alloc(12 + data.length);
  output.writeUInt32BE(data.length, 0);
  name.copy(output, 4);
  data.copy(output, 8);
  output.writeUInt32BE(pngCrc(output.subarray(4, 8 + data.length)), 8 + data.length);
  return output;
}

function hexRgb(value) {
  const hex = value.slice(1);
  return [0, 2, 4].map((offset) => Number.parseInt(hex.slice(offset, offset + 2), 16));
}

function iconPng(size, identity) {
  const pixels = Buffer.alloc(size * size * 4);
  const top = hexRgb(identity.primary);
  const bottom = hexRgb(identity.secondary);
  const accent = hexRgb(identity.accent);
  const white = [255, 255, 255];
  const setPixel = (x, y, color, alpha = 1) => {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= size || y >= size) return;
    const index = (y * size + x) * 4;
    for (let channel = 0; channel < 3; channel++) pixels[index + channel] = Math.round(pixels[index + channel] * (1 - alpha) + color[channel] * alpha);
    pixels[index + 3] = 255;
  };
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const mix = Math.min(1, (x + y) / (size * 1.7));
    const glow = Math.max(0, 1 - Math.hypot(x - size * 0.22, y - size * 0.15) / (size * 0.72)) * 0.15;
    const color = top.map((channel, i) => Math.round(channel * (1 - mix) + bottom[i] * mix));
    const index = (y * size + x) * 4;
    pixels[index] = Math.round(color[0] * (1 - glow) + 255 * glow);
    pixels[index + 1] = Math.round(color[1] * (1 - glow) + 255 * glow);
    pixels[index + 2] = Math.round(color[2] * (1 - glow) + 255 * glow);
    pixels[index + 3] = 255;
  }
  const drawCircle = (cx, cy, radius, color, alpha = 1) => {
    const minX = Math.max(0, Math.floor(cx - radius)); const maxX = Math.min(size - 1, Math.ceil(cx + radius));
    const minY = Math.max(0, Math.floor(cy - radius)); const maxY = Math.min(size - 1, Math.ceil(cy + radius));
    for (let y = minY; y <= maxY; y++) for (let x = minX; x <= maxX; x++) if ((x - cx) ** 2 + (y - cy) ** 2 <= radius ** 2) setPixel(x, y, color, alpha);
  };
  const drawLine = (x1, y1, x2, y2, thickness, color) => {
    const length = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1));
    for (let step = 0; step <= length; step++) {
      const t = length ? step / length : 0;
      drawCircle(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, thickness / 2, color);
    }
  };
  const cell = size * 0.082;
  const pattern = FONT[identity.initial] || DEFAULT_GLYPH;
  const glyphX = (size - 5 * cell) / 2 - size * 0.055;
  const glyphY = (size - 7 * cell) / 2;
  pattern.forEach((row, y) => [...row].forEach((pixel, x) => {
    if (pixel === '1') {
      const x0 = Math.round(glyphX + x * cell); const y0 = Math.round(glyphY + y * cell);
      for (let py = y0; py < y0 + cell * 0.88; py++) for (let px = x0; px < x0 + cell * 0.88; px++) setPixel(px, py, white);
    }
  }));
  const cx = size * 0.77; const cy = size * 0.77; const radius = size * 0.145;
  drawCircle(cx, cy, radius + size * 0.018, white, 0.7);
  drawCircle(cx, cy, radius, accent);
  const markSize = size * 0.17; const left = cx - markSize / 2; const right = cx + markSize / 2;
  const topY = cy - markSize / 2; const bottomY = cy + markSize / 2;
  if (identity.category === 'health') {
    drawLine(cx - markSize * .24, cy, cx + markSize * .24, cy, size * .025, white);
    drawLine(cx, cy - markSize * .24, cx, cy + markSize * .24, size * .025, white);
  } else if (identity.category === 'finance') {
    drawLine(left, bottomY, right, bottomY, size * .014, white);
    drawLine(left + markSize * .15, bottomY, left + markSize * .15, cy, size * .018, white);
    drawLine(cx, bottomY, cx, topY + markSize * .3, size * .018, white);
    drawLine(right - markSize * .15, bottomY, right - markSize * .15, topY, size * .018, white);
  } else if (identity.category === 'commerce') {
    drawLine(left, topY + markSize * .28, right, topY + markSize * .28, size * .018, white);
    drawLine(left, topY + markSize * .28, left + markSize * .08, bottomY, size * .018, white);
    drawLine(right, topY + markSize * .28, right - markSize * .08, bottomY, size * .018, white);
    drawLine(left + markSize * .08, bottomY, right - markSize * .08, bottomY, size * .018, white);
    drawLine(cx - markSize * .2, topY + markSize * .28, cx - markSize * .2, topY, size * .014, white);
    drawLine(cx + markSize * .2, topY + markSize * .28, cx + markSize * .2, topY, size * .014, white);
    drawLine(cx - markSize * .2, topY, cx + markSize * .2, topY, size * .014, white);
  } else if (identity.category === 'operations') {
    const checkX = left + markSize * .13;
    const textStart = left + markSize * .48;
    for (let row = 0; row < 3; row++) {
      const y = topY + markSize * (.22 + row * .28);
      drawLine(checkX, y, checkX + markSize * .09, y + markSize * .09, size * .012, white);
      drawLine(checkX + markSize * .09, y + markSize * .09, checkX + markSize * .24, y - markSize * .08, size * .012, white);
      drawLine(textStart, y + markSize * .015, right - markSize * .1, y + markSize * .015, size * .012, white);
    }
  } else if (identity.category === 'communication') {
    drawLine(left, topY, right, topY, size * .018, white); drawLine(right, topY, right, cy + markSize * .34, size * .018, white);
    drawLine(right, cy + markSize * .34, cx + markSize * .05, cy + markSize * .34, size * .018, white);
    drawLine(cx + markSize * .05, cy + markSize * .34, left + markSize * .08, bottomY, size * .018, white);
    drawLine(left + markSize * .08, bottomY, left + markSize * .08, topY, size * .018, white);
  } else if (identity.category === 'food') {
    drawLine(left + markSize * .25, topY, left + markSize * .25, cy, size * .014, white); drawLine(left + markSize * .12, topY, left + markSize * .12, topY + markSize * .3, size * .01, white);
    drawLine(left + markSize * .25, cy, left + markSize * .25, bottomY, size * .014, white); drawLine(right - markSize * .12, topY, right - markSize * .12, bottomY, size * .014, white);
  } else if (identity.category === 'education') {
    drawLine(left, topY + markSize * .12, cx, topY + markSize * .32, size * .014, white); drawLine(cx, topY + markSize * .32, right, topY + markSize * .12, size * .014, white);
    drawLine(left, topY + markSize * .12, left, bottomY, size * .014, white); drawLine(right, topY + markSize * .12, right, bottomY, size * .014, white); drawLine(cx, topY + markSize * .32, cx, bottomY, size * .014, white);
  } else if (identity.category === 'travel') {
    drawCircle(cx, cy - markSize * .1, markSize * .27, white, 1); drawCircle(cx, cy - markSize * .1, markSize * .15, accent, 1);
    drawLine(cx, cy + markSize * .08, cx, bottomY, size * .018, white);
  } else {
    drawLine(cx, topY, cx, bottomY, size * .014, white); drawLine(left, cy, right, cy, size * .014, white);
    drawLine(left + markSize * .18, topY + markSize * .18, right - markSize * .18, bottomY - markSize * .18, size * .014, white);
    drawLine(right - markSize * .18, topY + markSize * .18, left + markSize * .18, bottomY - markSize * .18, size * .014, white);
  }
  const scanlines = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++) pixels.copy(scanlines, y * (size * 4 + 1), y * size * 4, (y + 1) * size * 4);
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0); header.writeUInt32BE(size, 4);
  header[8] = 8; header[9] = 6;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header), chunk('IDAT', zlib.deflateSync(scanlines, { level: 9 })), chunk('IEND', Buffer.alloc(0)),
  ]);
}

function setAndroidString(source, name) {
  const escaped = xml(name);
  if (/<string\b[^>]*\bname=["']app_name["'][^>]*>[\s\S]*?<\/string>/i.test(source)) {
    return source.replace(/(<string\b[^>]*\bname=["']app_name["'][^>]*>)[\s\S]*?(<\/string>)/i, (_match, open, close) => `${open}${escaped}${close}`);
  }
  return String(source || '<resources>\n</resources>\n').replace(/<\/resources\s*>/i, `    <string name="app_name">${escaped}</string>\n</resources>`);
}

function setAndroidColor(source, color) {
  if (/<color\b[^>]*\bname=["']ic_launcher_background["'][^>]*>[\s\S]*?<\/color>/i.test(source)) {
    return source.replace(/(<color\b[^>]*\bname=["']ic_launcher_background["'][^>]*>)[\s\S]*?(<\/color>)/i, `$1${color}$2`);
  }
  if (source) return source.replace(/<\/resources\s*>/i, `    <color name="ic_launcher_background">${color}</color>\n</resources>`);
  return `<resources>\n    <color name="ic_launcher_background">${color}</color>\n</resources>\n`;
}

function brandAndroid(files, identity) {
  const result = { ...files };
  const manifestPath = 'app/src/main/AndroidManifest.xml';
  if (typeof result[manifestPath] === 'string') {
    result[manifestPath] = result[manifestPath].replace(/<application\b([^>]*)>/i, (_tag, attributes) => {
      const clean = attributes.replace(/\s+android:(?:roundIcon|icon)\s*=\s*["'][^"']*["']/gi, '');
      return `<application${clean} android:icon="@mipmap/ic_launcher" android:roundIcon="@mipmap/ic_launcher_round">`;
    });
  }
  for (const locale of ['', '-fr', '-en', '-ar']) {
    const stringsPath = `app/src/main/res/values${locale}/strings.xml`;
    result[stringsPath] = setAndroidString(result[stringsPath], identity.name);
  }
  const colorsPath = 'app/src/main/res/values/colors.xml';
  result[colorsPath] = setAndroidColor(result[colorsPath], identity.primary);
  const vectorPath = glyphPath(identity.initial);
  result['app/src/main/res/drawable/ic_launcher_foreground.xml'] = `<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="108dp" android:height="108dp" android:viewportWidth="108" android:viewportHeight="108"><path android:fillColor="#FFFFFFFF" android:pathData="${vectorPath}"/><path android:fillColor="${identity.accent}" android:pathData="M78,66A12,12 0,1 0 78.01,66Z"/><group android:translateX="62" android:translateY="62" android:scaleX="0.24" android:scaleY="0.24"><path android:fillColor="#00000000" android:strokeColor="#FFFFFFFF" android:strokeWidth="8" android:strokeLineCap="round" android:strokeLineJoin="round" android:pathData="${CATEGORY_PATHS[identity.category] || CATEGORY_PATHS.spark}"/></group></vector>\n`;
  result['app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml'] = `<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android"><background android:drawable="@color/ic_launcher_background"/><foreground android:drawable="@drawable/ic_launcher_foreground"/></adaptive-icon>\n`;
  result['app/src/main/res/mipmap-anydpi-v26/ic_launcher_round.xml'] = result['app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml'];
  return result;
}

function replaceHeadLink(html, relName, tag) {
  let found = false;
  const result = html.replace(/<link\b[^>]*>/gi, (existing) => {
    const rel = existing.match(/\brel\s*=\s*(["'])(.*?)\1/i)?.[2]?.toLowerCase().split(/\s+/) || [];
    const matches = relName === 'icon'
      ? rel.includes('icon') && !rel.includes('apple-touch-icon')
      : rel.includes(relName);
    if (!matches || found) return existing;
    found = true;
    return tag;
  });
  return found ? result : result.replace(/<head\b[^>]*>/i, (head) => `${head}\n${tag}`);
}

function replaceMeta(html, name, content) {
  const tag = `<meta name="${name}" content="${xml(content)}">`;
  const pattern = new RegExp(`<meta\\b(?=[^>]*\\bname=["']${name}["'])[^>]*>`, 'i');
  return pattern.test(html) ? html.replace(pattern, tag) : html.replace(/<head\b[^>]*>/i, (head) => `${head}\n${tag}`);
}

function syncHtmlTitle(html, name) {
  const title = `<title>${xml(name)}</title>`;
  const current = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
  if (!current) return html.replace(/<head\b[^>]*>/i, (head) => `${head}\n${title}`);
  const plain = current[1].replace(/<[^>]+>/g, '').trim().toLowerCase();
  if (/^(?:document|vite app|react app|shark app|untitled|sans titre|nouvelle application)$/u.test(plain)) return html.replace(current[0], title);
  return html;
}

function brandWeb(files, identity, target) {
  const result = { ...files };
  const prefix = target === 'web-vite' ? 'public/' : '';
  result[`${prefix}favicon.svg`] = svgIcon(identity);
  result[`${prefix}icons/icon-192.png`] = `data:image/png;base64,${iconPng(192, identity).toString('base64')}`;
  result[`${prefix}icons/icon-512.png`] = `data:image/png;base64,${iconPng(512, identity).toString('base64')}`;
  const manifest = {
    id: './', name: identity.name, short_name: Array.from(identity.name).slice(0, 16).join(''),
    description: identity.name, start_url: './', scope: './', display: 'standalone',
    background_color: identity.secondary, theme_color: identity.primary,
    icons: [
      { src: './icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: './icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
    ],
  };
  result[`${prefix}manifest.json`] = JSON.stringify(manifest, null, 2);
  if (typeof result['index.html'] !== 'string') return result;
  const hrefPrefix = target === 'web-vite' ? '/' : './';
  let html = result['index.html'];
  if (!/<head\b/i.test(html)) html = html.replace(/<html\b[^>]*>/i, (open) => `${open}\n<head></head>`);
  html = replaceHeadLink(html, 'icon', `<link rel="icon" type="image/svg+xml" href="${hrefPrefix}favicon.svg">`);
  html = replaceHeadLink(html, 'apple-touch-icon', `<link rel="apple-touch-icon" href="${hrefPrefix}icons/icon-192.png">`);
  html = replaceHeadLink(html, 'manifest', `<link rel="manifest" href="${hrefPrefix}manifest.json">`);
  html = replaceMeta(html, 'application-name', identity.name);
  html = replaceMeta(html, 'theme-color', identity.primary);
  result['index.html'] = syncHtmlTitle(html, identity.name);
  return result;
}

function syncWebIdentity(files, identity, target) {
  const result = { ...files };
  const prefix = target === 'web-vite' ? 'public/' : '';
  const manifestPath = `${prefix}manifest.json`;
  let manifest = {};
  try { manifest = JSON.parse(String(result[manifestPath] || '{}')); } catch { /* repaired below */ }
  manifest.name = identity.name;
  manifest.short_name = Array.from(identity.name).slice(0, 16).join('');
  manifest.description ||= identity.name;
  manifest.theme_color = identity.primary;
  manifest.background_color ||= identity.secondary;
  manifest.start_url ||= './';
  manifest.scope ||= './';
  manifest.display ||= 'standalone';
  manifest.icons = Array.isArray(manifest.icons) && manifest.icons.length ? manifest.icons : [
    { src: './icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: './icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
  ];
  result[manifestPath] = JSON.stringify(manifest, null, 2);
  const hrefPrefix = target === 'web-vite' ? '/' : './';
  if (typeof result['index.html'] === 'string') {
    let html = result['index.html'];
    html = replaceHeadLink(html, 'icon', `<link rel="icon" type="image/svg+xml" href="${hrefPrefix}favicon.svg">`);
    html = replaceHeadLink(html, 'apple-touch-icon', `<link rel="apple-touch-icon" href="${hrefPrefix}icons/icon-192.png">`);
    html = replaceHeadLink(html, 'manifest', `<link rel="manifest" href="${hrefPrefix}manifest.json">`);
    html = replaceMeta(html, 'application-name', identity.name);
    html = replaceMeta(html, 'theme-color', identity.primary);
    result['index.html'] = syncHtmlTitle(html, identity.name);
  }
  return result;
}

export function applyProjectBranding(project, sourceFiles = project.files || {}, { force = false, preserveName = false } = {}) {
  const prompt = project.messages?.find((message) => message.role === 'user' && !message.conversation)?.content || '';
  const name = preserveName
    ? (displayName(project.name) || 'Nouvelle application')
    : isGenericProjectName(project.name, prompt) ? projectNameFromPrompt(prompt, project.name) : (displayName(project.name) || projectNameFromPrompt(prompt));
  project.name = name;
  const identity = identityFor(name, project.summary, prompt);
  const changedName = project.branding?.name !== identity.name;
  const target = project.target === 'android-native' ? 'android-native' : project.target === 'web-vite' ? 'web-vite' : 'web';
  const alreadyBranded = target === 'android-native'
    ? Boolean(sourceFiles['app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml']
      && sourceFiles['app/src/main/res/mipmap-anydpi-v26/ic_launcher_round.xml']
      && sourceFiles['app/src/main/res/drawable/ic_launcher_foreground.xml']
      && sourceFiles['app/src/main/res/values/colors.xml'])
    : Boolean(sourceFiles[target === 'web-vite' ? 'public/favicon.svg' : 'favicon.svg'] && sourceFiles[target === 'web-vite' ? 'public/manifest.json' : 'manifest.json']);
  const regenerate = force || changedName || !alreadyBranded;
  let files = { ...sourceFiles };
  const prefix = target === 'web-vite' ? 'public/' : '';
  if (regenerate || !files[`${prefix}icons/icon-192.png`] || !files[`${prefix}icons/icon-512.png`] || !files[`${prefix}manifest.json`]) {
    files = target === 'android-native' ? brandAndroid(files, identity) : brandWeb(files, identity, target);
  } else if (target === 'android-native') {
    const manifestPath = 'app/src/main/AndroidManifest.xml';
    if (typeof files[manifestPath] === 'string' && !/android:icon=["']@mipmap\/ic_launcher["']/.test(files[manifestPath])) files = brandAndroid(files, identity);
    files['app/src/main/res/values/strings.xml'] = setAndroidString(files['app/src/main/res/values/strings.xml'], identity.name);
  } else {
    files = syncWebIdentity(files, identity, target);
  }
  return {
    name,
    files,
    branding: { name: identity.name, category: identity.category, algorithmVersion: 1 },
  };
}
