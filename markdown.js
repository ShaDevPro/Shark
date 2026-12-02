const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (character) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[character]));

function normalizeMarkdownLine(line) {
  return String(line)
    .replace(/^(\s*)\\(?=(?:#{1,6}\s|[-*+]\s|\d+[.)]\s|>\s|\|))/, '$1')
    .replace(/^(\s*)\\((?:-{3,}|\*{3,}|_{3,})\s*)$/, '$1$2')
    .replace(/\\\|/g, '|');
}

function safeHref(value) {
  const url = String(value || '').trim();
  return /^(?:https?:\/\/|mailto:)/i.test(url) ? url : '';
}

function inlineMarkdown(source) {
  const tokens = [];
  const hold = (html) => `\uE000${tokens.push(html) - 1}\uE001`;
  let text = String(source);
  text = text.replace(/`([^`\n]+)`/g, (_match, code) => hold(`<code class="font-mono text-[12px] bg-zinc-100 rounded px-1 py-0.5">${escapeHtml(code)}</code>`));
  text = text.replace(/\\([*_~])/g, '$1');
  text = text.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+["'][^"']*["'])?\)/g, (_match, alt) => hold(escapeHtml(alt)));
  text = text.replace(/\[([^\]]+)\]\(([^)\s]+)(?:\s+["'][^"']*["'])?\)/g, (_match, label, rawUrl) => {
    const url = safeHref(rawUrl);
    const safeLabel = escapeHtml(label);
    return hold(url ? `<a class="text-indigo-700 underline underline-offset-2 hover:text-indigo-900" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${safeLabel}</a>` : safeLabel);
  });

  let html = escapeHtml(text);
  html = html
    .replace(/\*\*([^*\n]+)\*([^*\n]+)\*\*\*/g, '<strong>$1<em>$2</em></strong>')
    .replace(/\*\*([^*\n]+)\*([^*\n]+)\*\*/g, '<strong>$1<em>$2</em></strong>')
    .replace(/__([^_\n]+)_([^_\n]+)___/g, '<strong>$1<em>$2</em></strong>')
    .replace(/__([^_\n]+)_([^_\n]+)__/g, '<strong>$1<em>$2</em></strong>')
    .replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>')
    .replace(/__([^_\n]+)__/g, '<strong>$1</strong>')
    .replace(/~~([^~\n]+)~~/g, '<del>$1</del>')
    .replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, '$1<em>$2</em>')
    .replace(/(^|[^_])_([^_\n]+)_(?!_)/g, '$1<em>$2</em>');
  return html.replace(/\uE000(\d+)\uE001/g, (_match, index) => tokens[Number(index)] || '');
}

function paragraph(lines) {
  const output = [];
  for (const [index, source] of lines.entries()) {
    const hardBreak = /\\[ \t]*$/.test(source) || / {2,}$/.test(source);
    const line = source.replace(/\\[ \t]*$/, '').replace(/ {2,}$/, '');
    output.push(inlineMarkdown(line));
    if (index < lines.length - 1) output.push(hardBreak ? '<br>' : ' ');
  }
  return `<p>${output.join('')}</p>`;
}

function splitTableRow(line) {
  const row = String(line).trim().replace(/\\\s*$/, '').replace(/^\|/, '').replace(/\|$/, '');
  return row.split(/(?<!\\)\|/).map((cell) => cell.replace(/\\\|/g, '|').trim());
}

function isTableSeparator(line) {
  const cells = splitTableRow(line);
  return cells.length > 0 && cells.every((cell) => /^:?-{3,}:?$/.test(cell));
}

function isListItem(line) {
  return String(line).match(/^\s*(?:([-*+])\s+|(\d+)[.)]\s+)(.*)$/);
}

function beginsBlock(lines, index) {
  const line = lines[index] || '';
  return /^\s*```/.test(line)
    || /^\s{0,3}#{1,6}\s+/.test(line)
    || /^\s{0,3}(?:-{3,}|\*{3,}|_{3,})\s*$/.test(line)
    || /^\s*>/.test(line)
    || Boolean(isListItem(line))
    || (line.includes('|') && index + 1 < lines.length && isTableSeparator(lines[index + 1]));
}

export function renderMarkdown(markdown) {
  const lines = String(markdown || '').replace(/\r\n?/g, '\n').split('\n').map(normalizeMarkdownLine);
  const blocks = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];
    if (!line.trim()) { index += 1; continue; }

    if (/^\s*```/.test(line)) {
      const language = line.match(/^\s*```([\w+-]*)/)?.[1] || '';
      const code = [];
      index += 1;
      while (index < lines.length && !/^\s*```\s*$/.test(lines[index])) code.push(lines[index++]);
      if (index < lines.length) index += 1;
      const className = language ? ` class="language-${escapeHtml(language)}"` : '';
      blocks.push(`<pre class="overflow-x-auto rounded-lg bg-zinc-950 p-3 text-xs leading-5 text-zinc-100"><code${className}>${escapeHtml(code.join('\n'))}</code></pre>`);
      continue;
    }

    const heading = line.match(/^\s{0,3}(#{1,6})\s+(.+?)\s*#*\s*$/);
    if (heading) {
      const level = heading[1].length;
      const styles = ['text-xs font-semibold', 'text-xs font-semibold', 'text-xs font-semibold', 'text-xs font-semibold', 'text-xs font-medium', 'text-xs font-medium'];
      const title = heading[2].replace(/\\[ \t]*$/, '').replace(/ {2,}$/, '');
      blocks.push(`<h${level} class="${styles[level - 1]}">${inlineMarkdown(title)}</h${level}>`);
      index += 1;
      continue;
    }

    if (/^\s{0,3}(?:-{3,}|\*{3,}|_{3,})\s*$/.test(line)) {
      blocks.push('<hr class="my-2 border-zinc-200">');
      index += 1;
      continue;
    }

    if (line.includes('|') && index + 1 < lines.length && isTableSeparator(lines[index + 1])) {
      const header = splitTableRow(line);
      index += 2;
      const rows = [];
      while (index < lines.length && lines[index].trim() && lines[index].includes('|')) rows.push(splitTableRow(lines[index++]));
      const th = header.map((cell) => `<th scope="col" class="border-b border-zinc-200 px-3 py-2 text-left font-semibold">${inlineMarkdown(cell)}</th>`).join('');
      const body = rows.map((row) => `<tr>${header.map((_cell, cellIndex) => `<td class="border-b border-zinc-100 px-3 py-2 align-top">${inlineMarkdown(row[cellIndex] || '')}</td>`).join('')}</tr>`).join('');
      blocks.push(`<div class="max-w-full overflow-x-auto"><table class="min-w-full border-collapse text-left text-xs"><thead><tr>${th}</tr></thead><tbody>${body}</tbody></table></div>`);
      continue;
    }

    if (/^\s*>/.test(line)) {
      const quote = [];
      while (index < lines.length && /^\s*>/.test(lines[index])) quote.push(lines[index++].replace(/^\s*>\s?/, ''));
      blocks.push(`<blockquote class="border-l-2 border-zinc-300 pl-3 text-zinc-600">${paragraph(quote)}</blockquote>`);
      continue;
    }

    const firstItem = isListItem(line);
    if (firstItem) {
      const ordered = Boolean(firstItem[2]);
      const tag = ordered ? 'ol' : 'ul';
      const marker = ordered ? /^\s*\d+[.)]\s+/ : /^\s*[-*+]\s+/;
      const items = [];
      while (index < lines.length) {
        const item = isListItem(lines[index]);
        if (!item || Boolean(item[2]) !== ordered) break;
        const itemText = lines[index++].replace(marker, '').replace(/\\[ \t]*$/, '').replace(/ {2,}$/, '');
        items.push(`<li class="ml-5 ${ordered ? 'list-decimal' : 'list-disc'}">${inlineMarkdown(itemText)}</li>`);
      }
      blocks.push(`<${tag} class="space-y-1 pl-1">${items.join('')}</${tag}>`);
      continue;
    }

    const textLines = [line];
    index += 1;
    while (index < lines.length && lines[index].trim() && !beginsBlock(lines, index)) textLines.push(lines[index++]);
    blocks.push(paragraph(textLines));
  }

  return blocks.join('');
}
