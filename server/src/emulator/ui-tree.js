const ENTITY = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };

function decodeXml(value) {
  return String(value || '').replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (whole, key) => {
    if (key[0] === '#') {
      const number = key[1].toLowerCase() === 'x' ? Number.parseInt(key.slice(2), 16) : Number(key.slice(1));
      return Number.isInteger(number) && number >= 0 && number <= 0x10ffff ? String.fromCodePoint(number) : whole;
    }
    return ENTITY[key] || whole;
  });
}

function attributes(tag) {
  const result = {};
  for (const [, key, value] of tag.matchAll(/([\w-]+)="([^"]*)"/g)) result[key] = decodeXml(value);
  return result;
}

export function findUiElementAt(xml, x, y) {
  const root = String(xml || '').indexOf('<hierarchy');
  if (root < 0) return null;
  const candidates = [];
  for (const [tag] of String(xml).slice(root).matchAll(/<node\b[^>]*>/g)) {
    const item = attributes(tag);
    const match = /^\[(-?\d+),(-?\d+)\]\[(-?\d+),(-?\d+)\]$/.exec(item.bounds || '');
    if (!match) continue;
    const [left, top, right, bottom] = match.slice(1).map(Number);
    if (x < left || x > right || y < top || y > bottom || right <= left || bottom <= top) continue;
    const width = right - left;
    const height = bottom - top;
    const text = item.text || '';
    const description = item['content-desc'] || '';
    const id = item['resource-id'] || '';
    const clickable = item.clickable === 'true';
    if (!text && !description && !id && !clickable) continue;
    candidates.push({
      text,
      description,
      resourceId: id,
      className: item.class || '',
      clickable,
      bounds: [left, top, right, bottom],
      area: width * height,
    });
  }
  const clickable = candidates.filter((item) => item.clickable).sort((left, right) => left.area - right.area);
  const selected = clickable[0] || candidates.sort((left, right) => left.area - right.area)[0];
  if (!selected) return null;
  const { area: _area, ...element } = selected;
  return element;
}
