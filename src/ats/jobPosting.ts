import {
  DEGREE_PATTERNS,
  GENERIC_JOB_WORDS,
  HARD_SKILL_ENTRIES,
  LANGUAGES,
  LANGUAGE_LEVELS,
  SOFT_SKILL_ENTRIES,
} from './taxonomy';
import { countTerm, fold, isStopword, removeTerm, toSearchable, tokenize } from './text';
import type {
  JobKeyword,
  JobPosting,
  KeywordCategory,
  KeywordImportance,
  LanguageRequirement,
} from './types';

const MAX_OTHER_KEYWORDS = 8;

const PREFERRED =
  /\bdeseables?\b|\bvalorables?\b|\bse valora|\bvaloramos\b|\bnice to have\b|\bpreferred\b|\bpreferib|\bbonus\b|\bes un plus\b|\bis a plus\b|\bsera un plus\b|\bplus:|\bopcional|\bventaja\b|\bideal(?:ly|mente)\b/;
const REQUIRED =
  /\brequisitos?\b|\brequirements?\b|\brequired\b|\bindispensables?\b|\bobligatori[oa]s?\b|\bimprescindibles?\b|\bexcluyentes?\b|\bmust\b|\bmandatory\b|\brequerimos\b|\bse requiere\b|\bnecesari[oa]s?\b|\bqualifications\b/;
/** Headings whose content describes the company, not the candidate. */
const COMPANY_INFO =
  /^(?:ofrecemos|(?:que|lo que) (?:te )?ofrecemos|beneficios|(?:our )?benefits|perks|what we offer|we offer|sobre nosotros|acerca de (?:nosotros|la empresa)|quienes somos|about (?:us|the company)|condiciones|salario)\b/;
const NEUTRAL_HEADING =
  /^(?:funciones|responsabilidades|responsibilities|descripcion|description|tareas|actividades|que haras|what you'?ll do|el rol|the role|perfil|conocimientos|habilidades|skills|competencias)\b/;

interface JobLine {
  text: string;
  importance: KeywordImportance;
}

function isHeading(line: string): boolean {
  return line.endsWith(':') || line.split(/\s+/).length <= 5;
}

/** Splits the offer into sentences, each tagged with how binding it is. */
function readLines(text: string): JobLine[] {
  const result: JobLine[] = [];
  let mode: KeywordImportance | 'company' = 'normal';

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.replace(/^[\s•·*\-–—▪●✓✔]+/, '').trim();
    if (line === '') continue;
    const folded = fold(line);
    // "Requisitos: 3 años de..." is a heading and its content on one line.
    const lead = folded.split(':')[0] ?? folded;

    if (isHeading(line) || (line.includes(':') && isHeading(lead))) {
      if (COMPANY_INFO.test(lead)) mode = 'company';
      else if (PREFERRED.test(`${lead}:`)) mode = 'preferred';
      else if (REQUIRED.test(lead)) mode = 'required';
      else if (NEUTRAL_HEADING.test(lead)) mode = 'normal';
    }
    if (mode === 'company') continue;

    for (const sentence of line.split(/(?<=[.;])\s+/)) {
      const foldedSentence = fold(sentence);
      const importance = PREFERRED.test(foldedSentence)
        ? 'preferred'
        : REQUIRED.test(foldedSentence)
          ? 'required'
          : mode;
      result.push({ text: sentence, importance });
    }
  }
  return result;
}

const RANK: Record<KeywordImportance, number> = { preferred: 0, normal: 1, required: 2 };

interface Term {
  term: string;
  label: string;
  terms: string[];
  category: KeywordCategory;
}

/** Longest first, so "React Native" is not also read as "React". */
const DICTIONARY: Term[] = [
  ...HARD_SKILL_ENTRIES.map((entry) => ({ ...entry, category: 'hard' as const })),
  ...SOFT_SKILL_ENTRIES.map((entry) => ({ ...entry, category: 'soft' as const })),
]
  .flatMap(({ label, terms, category }) =>
    terms.map((term) => ({ term, label, terms, category })),
  )
  .sort((a, b) => tokenize(b.term).length - tokenize(a.term).length || b.term.length - a.term.length);

const LANGUAGE_WORDS = new Set(Object.values(LANGUAGES).flat().flatMap((word) => tokenize(word)));

function extractKeywords(lines: JobLine[], title: string): JobKeyword[] {
  const found = new Map<string, JobKeyword>();
  const others = new Map<string, JobKeyword>();
  const titleTokens = new Set(tokenize(title));

  for (const line of lines) {
    let searchable = toSearchable(line.text);

    for (const { term, label, terms, category } of DICTIONARY) {
      const count = countTerm(searchable, term);
      if (count === 0) continue;
      searchable = removeTerm(searchable, term);
      const known = found.get(label);
      if (known) {
        known.count += count;
        if (!known.offerTerms.includes(term)) known.offerTerms.push(term);
        if (RANK[line.importance] > RANK[known.importance]) known.importance = line.importance;
      } else {
        found.set(label, {
          label, terms, offerTerms: [term], category, importance: line.importance, count,
        });
      }
    }

    // Anything the dictionary does not know: acronyms, or words that repeat.
    const surfaces = line.text.match(/[\p{L}\p{N}][\p{L}\p{N}+#.]*/gu) ?? [];
    const lineIsShouting = line.text === line.text.toUpperCase();
    for (const surfaceRaw of surfaces) {
      const surface = surfaceRaw.replace(/\.+$/, '');
      const tokens = tokenize(surface);
      const token = tokens[0];
      if (token === undefined || tokens.length !== 1 || /^\d+$/.test(token)) continue;
      if (!searchable.includes(` ${token} `)) continue;
      if (isStopword(token) || GENERIC_JOB_WORDS.has(token) || LANGUAGE_WORDS.has(token)) continue;
      if (titleTokens.has(token)) continue;
      if (/^[abc][12]$/.test(token)) continue; // CEFR level, checked with the language.
      const isAcronym = !lineIsShouting && /^[A-Z][A-Z0-9]{1,6}$/.test(surface);
      if (!isAcronym && token.length < 5) continue;
      const known = others.get(token);
      if (known) {
        known.count += 1;
        if (RANK[line.importance] > RANK[known.importance]) known.importance = line.importance;
      } else {
        others.set(token, {
          label: isAcronym ? surface : surface.toLowerCase(),
          terms: [surface], offerTerms: [surface], category: 'other',
          importance: line.importance, count: isAcronym ? 2 : 1,
        });
      }
    }
  }

  const relevantOthers = [...others.values()]
    .filter((keyword) => keyword.count >= 2)
    .sort((a, b) => b.count - a.count)
    .slice(0, MAX_OTHER_KEYWORDS);

  return [...found.values(), ...relevantOthers];
}

const NUMBER_WORDS: Record<string, number> = {
  un: 1, uno: 1, one: 1, dos: 2, two: 2, tres: 3, three: 3, cuatro: 4, four: 4, cinco: 5, five: 5,
};

function extractMinYears(lines: JobLine[]): number | null {
  const years: number[] = [];
  for (const line of lines) {
    if (line.importance === 'preferred') continue;
    const text = fold(line.text);
    if (!/experienc/.test(text)) continue;
    const match = /\b(\d{1,2}|un|uno|one|dos|two|tres|three|cuatro|four|cinco|five)\b\s*(?:\(\d+\)\s*)?(?:\+|o mas|or more)?\s*(?:(?:-|–|a|to|y)\s*\d{1,2}\s*)?\+?\s*(anos?|years?|yrs?|mes(?:es)?|months?)\b/.exec(text);
    if (!match) continue;
    const raw = match[1] ?? '';
    const amount = NUMBER_WORDS[raw] ?? Number(raw);
    const value = /^m/.test(match[2] ?? '') ? amount / 12 : amount;
    if (value > 0 && value <= 15) years.push(value);
  }
  return years.length > 0 ? Math.max(...years) : null;
}

const DEGREE_CUE =
  /\btitul|\bgraduad|\begresad|\bcarrera\b|\bformacion\b|\bestudios\b|\beducacion\b|\bdegree\b|\blicenciad|\blicenciatura\b|\bpregrado\b|\bprofesional en\b|\bbachelor|\buniversitari[oa]s?\b|\bbachiller|\btecnic[oa] (?:en|o|,)|\btecnolog[oa] (?:en|o|,)/;

/** Offers list alternatives ("técnico o profesional"): the lowest one is enough. */
function extractMinDegree(lines: JobLine[]): number | null {
  const levels = lines
    .filter((line) => line.importance !== 'preferred')
    .map((line) => fold(line.text).replace(/scrum master/g, ''))
    .filter((text) => DEGREE_CUE.test(text))
    .flatMap((text) =>
      DEGREE_PATTERNS.filter(([pattern]) => pattern.test(text)).map(([, level]) => level),
    );
  return levels.length > 0 ? Math.min(...levels) : null;
}

const ANY_LANGUAGE = new RegExp(`;|\\b(?:${Object.values(LANGUAGES).flat().join('|')})\\b`);

export function findLanguageLevel(foldedText: string, names: string[]): number | null | undefined {
  let result: number | null | undefined;
  for (const name of names) {
    const pattern = new RegExp(`\\b${name}\\b`, 'g');
    for (const match of foldedText.matchAll(pattern)) {
      const index = match.index;
      // The level usually follows the language; look back only as a fallback.
      // Column layouts put it on the next line, so stop at the next language instead.
      const after =
        foldedText.slice(index + name.length, index + name.length + 40).split(ANY_LANGUAGE)[0] ?? '';
      const before = foldedText.slice(Math.max(0, index - 25), index).split(/[\n;,]/).pop() ?? '';
      const level =
        LANGUAGE_LEVELS.find(([regex]) => regex.test(after))?.[1] ??
        LANGUAGE_LEVELS.find(([regex]) => regex.test(before))?.[1] ??
        null;
      result = Math.max(result ?? 0, level ?? 0) || null;
    }
  }
  return result;
}

function extractLanguages(lines: JobLine[]): LanguageRequirement[] {
  const result: LanguageRequirement[] = [];
  for (const [language, names] of Object.entries(LANGUAGES)) {
    for (const line of lines) {
      const level = findLanguageLevel(fold(line.text), names);
      if (level === undefined) continue;
      const required = line.importance !== 'preferred';
      const known = result.find((item) => item.language === language);
      if (known) {
        known.required ||= required;
        known.level = Math.max(known.level ?? 0, level ?? 0) || null;
      } else {
        result.push({ language, level, required });
      }
    }
  }
  return result;
}

function guessTitle(text: string): string {
  const first = text.split(/\r?\n/).map((line) => line.trim()).find(Boolean) ?? '';
  const title = first
    .replace(/^(?:cargo|puesto|vacante|oferta|t[ií]tulo|job title|position|se busca|buscamos|se solicita)\s*:?\s*/i, '')
    .split(/\s[|–—-]\s|\.(?:\s|$)|[(,]/)[0]
    ?.trim() ?? '';
  const words = title.split(/\s+/).length;
  return title !== '' && words <= 7 && !title.endsWith(':') ? title : '';
}

export interface JobInput {
  text: string;
  title?: string;
  /** Extra filters typed by the user; always treated as required. */
  extraKeywords?: string[];
}

export function parseJobPosting({ text, title, extraKeywords = [] }: JobInput): JobPosting {
  const lines = readLines(text);
  const jobTitle = title?.trim() || guessTitle(text);
  const keywords = extractKeywords(lines, jobTitle);

  for (const raw of extraKeywords) {
    const label = raw.trim();
    const needle = toSearchable(label);
    if (needle.trim() === '') continue;
    const known = keywords.find((keyword) =>
      keyword.terms.some((term) => toSearchable(term) === needle),
    );
    if (known) {
      known.importance = 'required';
      continue;
    }
    const entry = DICTIONARY.find((item) => toSearchable(item.term) === needle);
    keywords.push({
      label: entry?.label ?? label,
      terms: entry?.terms ?? [label],
      offerTerms: [label],
      category: entry?.category ?? 'hard',
      importance: 'required',
      count: 1,
    });
  }

  return {
    title: jobTitle,
    keywords,
    minYears: extractMinYears(lines),
    minDegree: extractMinDegree(lines),
    languages: extractLanguages(lines),
  };
}
