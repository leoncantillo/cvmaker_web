/**
 * Rich text is stored as the HTML the editor produces. Content written before the editor
 * existed is plain text, and its "- " lines are read as bullets.
 */
const RICH_TEXT = /^\s*<(?:p|ul|ol)[\s>]/i;
const BULLET_LINE = /^\s*[-•*–▪●]\s+(.*)$/;

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function hasBulletLines(text: string): boolean {
  return text.split(/\r?\n/).some((line) => BULLET_LINE.test(line));
}

export function plainTextToHtml(text: string): string {
  let html = '';
  let paragraph: string[] = [];
  let bullets: string[] = [];
  const flush = (): void => {
    if (paragraph.length > 0) html += `<p>${paragraph.join('<br>')}</p>`;
    if (bullets.length > 0) html += `<ul>${bullets.map((item) => `<li><p>${item}</p></li>`).join('')}</ul>`;
    paragraph = [];
    bullets = [];
  };

  for (const line of text.split(/\r?\n/)) {
    const bullet = BULLET_LINE.exec(line)?.[1];
    if (bullet !== undefined) {
      if (paragraph.length > 0) flush();
      bullets.push(escapeHtml(bullet.trim()));
    } else if (line.trim() === '') {
      // A blank line between bullets does not split the list.
      if (paragraph.length > 0) flush();
    } else {
      if (bullets.length > 0) flush();
      paragraph.push(escapeHtml(line.trim()));
    }
  }
  flush();
  return html;
}

export function toRichHtml(value: string | null | undefined): string {
  if (!value) return '';
  return RICH_TEXT.test(value) ? value : plainTextToHtml(value);
}

/** DOMParser builds an inert document: scripts do not run and resources are not loaded. */
export function parseRichText(value: string | null | undefined): HTMLElement {
  return new DOMParser().parseFromString(toRichHtml(value), 'text/html').body;
}

export function richTextToPlain(value: string | null | undefined): string {
  const read = (node: Node): string => {
    if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? '';
    const tag = node.nodeName.toLowerCase();
    if (tag === 'br') return '\n';
    if (tag === 'script' || tag === 'style') return '';
    const text = [...node.childNodes].map(read).join('');
    if (tag === 'li') return `- ${text.trim()}\n`;
    return tag === 'p' || tag === 'ul' || tag === 'ol' ? `\n${text}\n` : text;
  };
  return read(parseRichText(value)).replace(/\n{2,}/g, '\n').trim();
}
