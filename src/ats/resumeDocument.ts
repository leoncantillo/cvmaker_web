import type { CV, GenericSectionItem } from '../services/api/types';
import { SECTION_HEADINGS } from './taxonomy';
import { fold, toSearchable } from './text';
import type { DateRange, ResumeDocument, ResumeFormat, ResumeSection, SectionKind } from './types';

const HEADING_KINDS = new Map<string, SectionKind>(
  Object.entries(SECTION_HEADINGS).flatMap(([kind, headings]) =>
    headings.map((heading) => [toSearchable(heading), kind as SectionKind] as const),
  ),
);

export function headingKind(line: string): SectionKind | null {
  return HEADING_KINDS.get(toSearchable(line)) ?? null;
}

const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/;
const PHONE = /(?:\+|\(|\b)\d[\d\s().-]{6,17}\d\b/g;
const LINK = /linkedin\.com|github\.com|gitlab\.com|behance\.net|https?:\/\/|www\./i;

const MONTHS = [
  ['ene', 'enero', 'jan', 'january'], ['feb', 'febrero', 'february'], ['mar', 'marzo', 'march'],
  ['abr', 'abril', 'apr', 'april'], ['may', 'mayo'], ['jun', 'junio', 'june'], ['jul', 'julio', 'july'],
  ['ago', 'agosto', 'aug', 'august'], ['sep', 'sept', 'septiembre', 'setiembre', 'september'],
  ['oct', 'octubre', 'october'], ['nov', 'noviembre', 'november'], ['dic', 'diciembre', 'dec', 'december'],
];
const MONTH_INDEX = new Map(MONTHS.flatMap((names, index) => names.map((name) => [name, index] as const)));

const MONTH_NAME = [...MONTH_INDEX.keys()].sort((a, b) => b.length - a.length).join('|');
const YEAR = '(?:19|20)\\d{2}';
const DATE = `(?:(?:${MONTH_NAME})\\.?(?: de|,)? ${YEAR}|\\d{1,2}[/.-]\\d{1,2}[/.-]${YEAR}|\\d{1,2}[/.-]${YEAR}|${YEAR}-\\d{1,2}(?:-\\d{1,2})?|${YEAR})`;
const PRESENT = '(?:actual(?:idad|mente)?|presente?|present|current|now|hoy|la fecha)';
const RANGE_SOURCE = `(${DATE}) ?(?:-|–|—|a|al|to|hasta|until)(?: la)? ?(${DATE}|${PRESENT})\\b`;

export const DATE_RANGE = new RegExp(RANGE_SOURCE);

/** Months since year 0, or null when no date can be read. */
export function parseDate(value: string, now: Date): number | null {
  const text = fold(value).trim();
  if (new RegExp(`^${PRESENT}$`).test(text)) return now.getFullYear() * 12 + now.getMonth();
  const year = new RegExp(YEAR).exec(text)?.[0];
  if (year === undefined) return null;
  const name = new RegExp(`\\b(${MONTH_NAME})\\b`).exec(text)?.[1];
  let month = name === undefined ? 0 : (MONTH_INDEX.get(name) ?? 0);
  const numeric = /^(?:19|20)\d{2}-(\d{1,2})/.exec(text)?.[1] ?? /(\d{1,2})[/.-](?:19|20)\d{2}$/.exec(text)?.[1];
  if (numeric !== undefined) month = Math.min(11, Math.max(0, Number(numeric) - 1));
  return Number(year) * 12 + month;
}

function toRange(start: string, end: string, now: Date): DateRange | null {
  const from = parseDate(start, now);
  const to = parseDate(end, now);
  return from === null || to === null || to < from ? null : { start: from, end: to };
}

export function findRanges(text: string, now: Date): DateRange[] {
  const flat = fold(text).replace(/\s+/g, ' ');
  return [...flat.matchAll(new RegExp(RANGE_SOURCE, 'g'))]
    .map((match) => toRange(match[1] ?? '', match[2] ?? '', now))
    .filter((range) => range !== null);
}

/** Total years covered, counting overlapping jobs only once. */
export function yearsOfExperience(ranges: DateRange[]): number {
  let months = 0;
  let coveredUntil = 0;
  for (const range of [...ranges].sort((a, b) => a.start - b.start)) {
    const start = Math.max(range.start, coveredUntil);
    if (range.end > start) months += range.end - start;
    coveredUntil = Math.max(coveredUntil, range.end);
  }
  return Math.round((months / 12) * 10) / 10;
}

function joinText(parts: (string | null | undefined)[], separator = '\n'): string {
  return parts.filter((part) => typeof part === 'string' && part.trim() !== '').join(separator);
}

const SECTION_KINDS = new Set<string>(Object.keys(SECTION_HEADINGS));

/** Mirrors what CVPreviewSheet prints: a field it hides is invisible to an ATS. */
function itemText(type: string, item: GenericSectionItem): string {
  if (type === 'experience') {
    const period = item.period || (item.startDate ? `${item.startDate} - ${item.endDate || 'Actual'}` : '');
    return joinText([item.role, item.company, period, item.description]);
  }
  if (type === 'education') {
    const period = item.startDate ? `${item.startDate} - ${item.endDate || ''}` : '';
    return joinText([item.degree, item.institution, period, item.description]);
  }
  if (type === 'skills') return item.name ?? '';
  return joinText([
    joinText([
      item.name || item.title || item.language,
      item.issuer || item.proficiency || item.relationship || item.company,
      item.date || item.issueDate || item.contact,
    ], ' '),
    item.description,
  ]);
}

export function resumeFromCV(cv: CV, now = new Date()): ResumeDocument {
  const info = cv.personalInfo;
  const visible = (cv.sections ?? []).filter((section) => section.visible !== false);
  const sections = visible.map((section): ResumeSection => {
    const usesContent = section.type === 'summary' || section.type === 'custom';
    const items = Array.isArray(section.items) ? section.items : [];
    return {
      kind: SECTION_KINDS.has(section.type)
        ? (section.type as SectionKind)
        : (headingKind(section.title) ?? 'other'),
      title: section.title,
      text: usesContent
        ? (section.content ?? '')
        : joinText(items.map((item) => itemText(section.type, item))),
    };
  });

  const jobs = visible
    .filter((section) => section.type === 'experience')
    .flatMap((section) => (Array.isArray(section.items) ? section.items : []));
  const jobRanges = jobs
    .map((job) =>
      job.period
        ? (findRanges(job.period, now)[0] ?? null)
        : job.startDate
          ? toRange(job.startDate, job.endDate || 'actual', now)
          : null,
    )
    .filter((range) => range !== null);
  const links = Array.isArray(info.links) ? info.links : [];

  return {
    name: cv.title,
    text: joinText([
      joinText([info.fullName, info.headline, info.email, info.phone, info.location]),
      ...links.map((link) => link.label || link.url),
      ...sections.map((section) => joinText([section.title, section.text])),
    ]),
    sections,
    headline: info.headline ?? '',
    jobTitles: jobs.map((job) => job.role ?? '').filter(Boolean),
    jobCount: jobs.length,
    datedJobCount: jobRanges.length,
    jobRanges,
    email: info.email?.trim() || null,
    phone: info.phone?.trim() || null,
    hasLocation: Boolean(info.location?.trim()),
    hasLink: links.some((link) => Boolean(link.url?.trim())),
    format: {
      source: 'account',
      columns: cv.layout === 'two-column',
      tables: false,
      images: Boolean(info.photoUrl) && cv.layout !== 'ats',
      pages: null,
    },
  };
}

function findPhone(text: string): string | null {
  const candidates = text.match(PHONE) ?? [];
  return (
    candidates.find((candidate) => {
      const digits = candidate.replace(/\D/g, '');
      return digits.length >= 7 && digits.length <= 15 && !DATE_RANGE.test(candidate);
    }) ?? null
  );
}

export function resumeFromText(
  name: string,
  text: string,
  format: ResumeFormat,
  now = new Date(),
): ResumeDocument {
  const lines = text.split(/\r?\n/).map((line) => line.replace(/\s+/g, ' ').trim()).filter(Boolean);
  const header: string[] = [];
  const sections: ResumeSection[] = [];

  for (const line of lines) {
    const kind = line.length <= 45 ? headingKind(line) : null;
    const current = sections[sections.length - 1];
    if (kind) sections.push({ kind, title: line, text: '' });
    else if (current) current.text += `${line}\n`;
    else header.push(line);
  }

  const experience = sections
    .filter((section) => section.kind === 'experience')
    .map((section) => section.text)
    .join('\n');
  const jobRanges = findRanges(experience, now);
  // In plain text a role is a short line next to its dates.
  const experienceLines = experience.split('\n');
  const jobTitles = experienceLines.filter((line, index) => {
    if (line === '' || line.length > 90) return false;
    const nearby = experienceLines.slice(index, index + 3).join(' ');
    return DATE_RANGE.test(fold(nearby));
  });

  return {
    name,
    text: lines.join('\n'),
    sections,
    headline: header.slice(0, 5).join('\n'),
    jobTitles,
    jobCount: jobRanges.length,
    datedJobCount: jobRanges.length,
    jobRanges,
    email: EMAIL.exec(text)?.[0] ?? null,
    phone: findPhone(text),
    hasLocation: null,
    hasLink: LINK.test(text),
    format,
  };
}
