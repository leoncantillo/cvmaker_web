/** Suffixes after a dot that are part of a technology name (node.js, asp.net). */
const DOTTED_SUFFIXES = new Set(['js', 'net', 'io', 'ai', 'py']);

export function fold(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

/** Light plural stemming valid for Spanish and English. */
function stem(token: string): string {
  if (token.length < 4 || /[^a-z]/.test(token) || token.endsWith('ss')) {
    return token;
  }
  if (token.endsWith('ciones') || token.endsWith('siones')) {
    return token.slice(0, -2);
  }
  if (/(?:dores|tores|ales|ades)$/.test(token)) return token.slice(0, -2);
  return token.endsWith('s') ? token.slice(0, -1) : token;
}

export function tokenize(text: string): string[] {
  const raw = fold(text).match(/(?:(?<![a-z0-9])\.(?=net\b))?[a-z0-9]+(?:\.[a-z0-9]+)*[+#]*/g) ?? [];
  return raw.flatMap((token) => {
    const parts = token.split('.');
    if (parts.length < 2 || token.startsWith('.')) return [stem(token)];
    if (DOTTED_SUFFIXES.has(parts[parts.length - 1] ?? '')) return [token];
    return parts.map(stem);
  });
}

/** Space-padded token string, so that `includes` only matches whole words. */
export function toSearchable(text: string): string {
  return ` ${tokenize(text).join(' ')} `;
}

export function countTerm(searchable: string, term: string): number {
  const needle = toSearchable(term);
  if (needle.trim() === '') return 0;
  let count = 0;
  let from = searchable.indexOf(needle);
  while (from !== -1) {
    count += 1;
    // Keep the trailing space: it is the leading space of the next word.
    from = searchable.indexOf(needle, from + needle.length - 1);
  }
  return count;
}

export function removeTerm(searchable: string, term: string): string {
  const needle = toSearchable(term);
  if (needle.trim() === '') return searchable;
  return searchable.split(needle).join(' | ');
}

const STOPWORDS = fold(`
a al algo ante antes así aun bajo cada como con contra cual cuando de del desde donde dos e el ella ellos en entre era es
esa ese eso esta estar este esto estos estas fue ha han hasta hay la las le les lo los mas más me mi muy no nos nuestra
nuestro nuestros nuestras o para pero por porque que quien se sea según ser si sin sobre son su sus tal también tan te
tener tiene toda todas todo todos tu tus un una uno unos y ya
about across all also an and any are as at be been both but by can do each for from get has have he her his how if in into
is it its more most must not of on or other our out over own per she should so some such than that the their them then
there these they this those through to under up us we what when where which while who will with within would you your
`).split(/\s+/).filter(Boolean);

const STOPWORD_SET = new Set(STOPWORDS.map((word) => tokenize(word)[0] ?? word));

export function isStopword(token: string): boolean {
  return STOPWORD_SET.has(token);
}

export function detectLanguage(text: string): 'es' | 'en' {
  const searchable = ` ${fold(text).replace(/[^a-z]+/g, ' ')} `;
  const score = (words: string[]): number =>
    words.reduce((sum, word) => sum + searchable.split(` ${word} `).length - 1, 0);
  const spanish = score(['de', 'la', 'el', 'en', 'los', 'para', 'con', 'del', 'por', 'una']);
  const english = score(['the', 'of', 'and', 'to', 'for', 'with', 'our', 'you', 'in', 'is']);
  return english > spanish ? 'en' : 'es';
}
