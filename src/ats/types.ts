export type SectionKind =
  | 'summary'
  | 'experience'
  | 'education'
  | 'skills'
  | 'certifications'
  | 'languages'
  | 'projects'
  | 'achievements'
  | 'references'
  | 'other';

export interface ResumeSection {
  kind: SectionKind;
  /** Heading exactly as an ATS would read it. */
  title: string;
  text: string;
}

export interface DateRange {
  /** Months since year 0; `end` is exclusive. */
  start: number;
  end: number;
}

/** Layout signals that decide whether a parser can read the document at all. */
export interface ResumeFormat {
  source: 'account' | 'pdf' | 'docx' | 'txt';
  columns: boolean;
  tables: boolean;
  images: boolean;
  pages: number | null;
}

export interface ResumeDocument {
  name: string;
  text: string;
  sections: ResumeSection[];
  headline: string;
  jobTitles: string[];
  /** Number of jobs, and how many of them have readable dates. */
  jobCount: number;
  datedJobCount: number;
  jobRanges: DateRange[];
  email: string | null;
  phone: string | null;
  hasLocation: boolean | null;
  hasLink: boolean;
  format: ResumeFormat;
}

export type KeywordCategory = 'hard' | 'soft' | 'other';
export type KeywordImportance = 'required' | 'normal' | 'preferred';

export interface JobKeyword {
  label: string;
  /** Equivalent spellings; the ones used by the offer are in `offerTerms`. */
  terms: string[];
  offerTerms: string[];
  category: KeywordCategory;
  importance: KeywordImportance;
  count: number;
}

export interface LanguageRequirement {
  language: string;
  level: number | null;
  required: boolean;
}

export interface JobPosting {
  title: string;
  keywords: JobKeyword[];
  minYears: number | null;
  minDegree: number | null;
  languages: LanguageRequirement[];
}

export type KeywordStatus = 'found' | 'synonym' | 'list-only' | 'missing';

export interface KeywordResult extends JobKeyword {
  status: KeywordStatus;
  occurrences: number;
}

export type CheckStatus = 'pass' | 'warn' | 'fail';

export interface CheckResult {
  id: string;
  label: string;
  status: CheckStatus;
  detail: string;
  weight: number;
  /** What to do about it; only present when it did not pass. */
  fix?: string;
}

export type CategoryId =
  | 'keywords'
  | 'title'
  | 'requirements'
  | 'structure'
  | 'content';

export interface CategoryResult {
  id: CategoryId;
  label: string;
  /** 0-100 inside the category. */
  score: number;
  /** Share of the global score, 0-100. */
  weight: number;
  checks: CheckResult[];
}

export interface Suggestion {
  id: string;
  priority: 'high' | 'medium' | 'low';
  title: string;
  detail: string;
  /** Estimated points added to the global score. */
  gain: number;
  /** Resolving it is what lifts the active score ceiling. */
  liftsCap: boolean;
}

export interface AtsReport {
  score: number;
  level: 'high' | 'medium' | 'low';
  /** Whether the score was compared with an actual job offer. */
  targeted: boolean;
  /** Reason why the score has a ceiling, if any. */
  cap: { max: number; reason: string } | null;
  categories: CategoryResult[];
  keywords: KeywordResult[];
  detectedSkills: string[];
  suggestions: Suggestion[];
}
