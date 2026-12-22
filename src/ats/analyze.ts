import { findLanguageLevel } from './jobPosting';
import { headingKind, yearsOfExperience } from './resumeDocument';
import {
  ACTION_VERBS,
  DEGREE_LABELS,
  DEGREE_PATTERNS,
  HARD_SKILL_ENTRIES,
  LANGUAGES,
  TITLE_NOISE,
  TITLE_SYNONYMS,
} from './taxonomy';
import { countTerm, detectLanguage, fold, isStopword, toSearchable, tokenize } from './text';
import type {
  AtsReport,
  CategoryId,
  CategoryResult,
  CheckResult,
  CheckStatus,
  JobKeyword,
  JobPosting,
  KeywordResult,
  KeywordStatus,
  ResumeDocument,
  SectionKind,
  Suggestion,
} from './types';

/** Share of each category. Missing categories give their share to the rest. */
const CATEGORY_WEIGHTS: Record<CategoryId, number> = {
  keywords: 50,
  title: 10,
  requirements: 15,
  structure: 15,
  content: 10,
};

const CATEGORY_LABELS: Record<CategoryId, string> = {
  keywords: 'Palabras clave',
  title: 'Cargo',
  requirements: 'Requisitos eliminatorios',
  structure: 'Lectura del documento',
  content: 'Calidad del contenido',
};

const CATEGORY_POINTS = { hard: 3, soft: 1, other: 1 } as const;
const IMPORTANCE_FACTOR = { required: 1.5, normal: 1, preferred: 0.5 } as const;
const STATUS_CREDIT: Record<KeywordStatus, number> = {
  found: 1, 'list-only': 0.85, synonym: 0.75, missing: 0,
};
const CHECK_CREDIT: Record<CheckStatus, number> = { pass: 1, warn: 0.5, fail: 0 };

const UNREADABLE_CAP = 10;
const KNOCKOUT_CAP = 60;
const NO_CONTACT_CAP = 60;

const LANGUAGE_LEVEL_LABELS = ['', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

function check(
  id: string,
  label: string,
  status: CheckStatus,
  weight: number,
  detail: string,
  fix?: string,
): CheckResult {
  return { id, label, status, weight, detail, ...(status !== 'pass' && fix ? { fix } : {}) };
}

function sectionText(resume: ResumeDocument, kinds: SectionKind[]): string {
  return resume.sections
    .filter((section) => kinds.includes(section.kind))
    .map((section) => section.text)
    .join('\n');
}

function wordCount(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

// --- Keywords -------------------------------------------------------------

function matchKeywords(resume: ResumeDocument, keywords: JobKeyword[]): KeywordResult[] {
  const all = toSearchable(resume.text);
  const lists = toSearchable(sectionText(resume, ['skills']));

  return keywords.map((keyword) => {
    const total = (searchable: string, terms: string[]): number =>
      terms.reduce((sum, term) => sum + countTerm(searchable, term), 0);
    const exact = total(all, keyword.offerTerms);
    const occurrences = Math.max(exact, total(all, keyword.terms));
    let status: KeywordStatus = 'missing';
    if (exact > 0) {
      const listed = total(lists, keyword.offerTerms);
      status = keyword.category === 'hard' && listed >= exact ? 'list-only' : 'found';
    } else if (occurrences > 0) {
      status = 'synonym';
    }
    return { ...keyword, status, occurrences };
  });
}

function keywordPoints(keyword: JobKeyword): number {
  const frequency = Math.min(1.5, 1 + 0.25 * (keyword.count - 1));
  return CATEGORY_POINTS[keyword.category] * IMPORTANCE_FACTOR[keyword.importance] * frequency;
}

// --- Job title ------------------------------------------------------------

function titleTokens(title: string): string[] {
  return [
    ...new Set(
      tokenize(title.replace(/\/a\b|\(a\)/gi, ''))
        .filter((token) => !isStopword(token) && !TITLE_NOISE.has(token))
        .map((token) => TITLE_SYNONYMS[token] ?? token),
    ),
  ];
}

function titleChecks(resume: ResumeDocument, jobTitle: string): CheckResult[] {
  const wanted = titleTokens(jobTitle);
  if (wanted.length === 0) return [];
  const coverage = (title: string): number => {
    const own = new Set(titleTokens(title));
    return wanted.filter((token) => own.has(token)).length / wanted.length;
  };
  const best = Math.max(0, ...[resume.headline, ...resume.jobTitles].map(coverage));
  const status: CheckStatus = best >= 0.99 ? 'pass' : best >= 0.5 ? 'warn' : 'fail';
  return [
    check(
      'title-match', `Cargo «${jobTitle}»`, status, 1,
      status === 'pass'
        ? 'Aparece en tu titular o en tu experiencia.'
        : status === 'warn'
          ? 'Tu titular o tus cargos coinciden solo en parte.'
          : 'No aparece en tu titular ni en tus cargos anteriores.',
      `Si describe tu perfil, usa «${jobTitle}» en el titular del CV. No cambies el nombre real de tus cargos anteriores.`,
    ),
  ];
}

// --- Knockout requirements ------------------------------------------------

function requirementChecks(resume: ResumeDocument, job: JobPosting): CheckResult[] {
  const checks: CheckResult[] = [];

  if (job.minYears !== null) {
    const wanted = Math.round(job.minYears * 10) / 10;
    const label = `Experiencia mínima: ${wanted} ${wanted === 1 ? 'año' : 'años'}`;
    if (resume.jobRanges.length === 0) {
      checks.push(check(
        'req-years', label, 'warn', 2, 'No se pudo calcular: tu experiencia no tiene fechas legibles.',
        'Añade inicio y fin a cada empleo, por ejemplo «03/2021 - 06/2024».',
      ));
    } else {
      const years = yearsOfExperience(resume.jobRanges);
      // Year-only dates lose up to a year, so allow that margin before failing.
      const status = years >= wanted ? 'pass' : years >= wanted - 1 ? 'warn' : 'fail';
      checks.push(check(
        'req-years', label, status, 2, `Tus fechas suman ${years} ${years === 1 ? 'año' : 'años'}.`,
        'Comprueba que estén todos tus empleos relevantes, con mes y año. Si no llegas al mínimo, es probable que te descarte la pregunta eliminatoria.',
      ));
    }
  }

  if (job.minDegree !== null) {
    const education = fold(sectionText(resume, ['education']));
    const level = Math.max(
      0,
      ...DEGREE_PATTERNS.filter(([pattern]) => pattern.test(education)).map(([, value]) => value),
    );
    const wanted = DEGREE_LABELS[job.minDegree] ?? '';
    const status = level >= job.minDegree ? 'pass' : level === 0 ? 'warn' : 'fail';
    checks.push(check(
      'req-degree', `Formación mínima: ${wanted}`, status, 1,
      level === 0
        ? 'No se reconoce ningún nivel de estudios en tu formación.'
        : `Nivel detectado: ${DEGREE_LABELS[level] ?? ''}.`,
      `Escribe el nombre completo del título y su nivel (${wanted}) en Formación Académica, si lo tienes.`,
    ));
  }

  for (const requirement of job.languages) {
    const names = LANGUAGES[requirement.language] ?? [];
    let level = findLanguageLevel(fold(resume.text), names);
    if (requirement.language === 'Español' && level === undefined && detectLanguage(resume.text) === 'es') {
      level = 6; // The resume itself is the proof.
    }
    const wanted = requirement.level === null ? '' : (LANGUAGE_LEVEL_LABELS[requirement.level] ?? '');
    let status: CheckStatus;
    let detail: string;
    if (level === undefined) {
      status = 'warn';
      detail = 'Tu CV no menciona este idioma.';
    } else if (requirement.level === null) {
      status = 'pass';
      detail = 'Tu CV menciona este idioma.';
    } else if (level === null) {
      status = 'warn';
      detail = 'Tu CV menciona el idioma, pero no el nivel.';
    } else {
      status = level >= requirement.level ? 'pass' : requirement.required ? 'fail' : 'warn';
      detail = `Nivel detectado: ${LANGUAGE_LEVEL_LABELS[level] ?? ''} aproximadamente.`;
    }
    checks.push(check(
      `req-lang-${requirement.language}`,
      `${requirement.language}${wanted ? ` ${wanted}` : ''}${requirement.required ? '' : ' (deseable)'}`,
      status, requirement.required ? 1 : 0.5, detail,
      `Indica tu nivel real de ${requirement.language.toLowerCase()} con la escala A1-C2 en la sección Idiomas.`,
    ));
  }

  return checks;
}

// --- Structure ------------------------------------------------------------

function structureChecks(resume: ResumeDocument): CheckResult[] {
  const { format } = resume;
  const fromAccount = format.source === 'account';
  const has = (kind: SectionKind): boolean =>
    resume.sections.some((section) => section.kind === kind && section.text.trim() !== '');
  const missing = (
    [['experience', 'Experiencia'], ['education', 'Formación'], ['skills', 'Habilidades']] as const
  ).filter(([kind]) => !has(kind));
  const unusual = resume.sections.filter(
    (section) => section.kind !== 'other' && headingKind(section.title) === null,
  );
  const hasBadLayout = format.columns || format.tables;
  const contacts = [resume.email, resume.phone].filter(Boolean).length;

  const checks = [
    check(
      'contact', 'Datos de contacto', contacts === 2 ? 'pass' : contacts === 1 ? 'warn' : 'fail', 3,
      contacts === 2
        ? 'Correo y teléfono legibles.'
        : `No se encontró ${contacts === 0 ? 'ni correo ni teléfono' : resume.email ? 'un teléfono' : 'un correo'}.`,
      format.source === 'docx'
        ? 'Escribe correo y teléfono en el cuerpo del documento: muchos lectores ignoran el encabezado y el pie de página de Word.'
        : 'Escribe correo y teléfono como texto normal al inicio del CV.',
    ),
    check(
      'sections', 'Secciones esenciales', missing.length === 0 ? 'pass' : missing.length === 1 ? 'warn' : 'fail', 3,
      missing.length === 0
        ? 'Experiencia, formación y habilidades identificadas.'
        : `No se reconoce contenido en: ${missing.map(([, label]) => label).join(', ')}.`,
      'Completa esas secciones y titúlalas con un nombre estándar, solo en su propia línea.',
    ),
    check(
      'layout', 'Diseño de una columna', hasBadLayout ? 'warn' : 'pass', 3,
      format.columns
        ? 'El CV usa columnas; algunos lectores mezclan el texto de ambas.'
        : format.tables
          ? 'El CV usa tablas; algunos lectores desordenan o pierden su contenido.'
          : 'El texto se lee en orden de arriba abajo.',
      fromAccount
        ? 'Cambia la distribución a «ATS (Optimizado)» en el editor.'
        : 'Pasa el contenido a una sola columna, sin tablas.',
    ),
    check(
      'dates', 'Fechas de los empleos',
      resume.jobCount > 0 && resume.datedJobCount === resume.jobCount
        ? 'pass'
        : resume.datedJobCount > 0 ? 'warn' : 'fail',
      2,
      resume.jobCount === 0
        ? 'No se detectaron empleos con fechas.'
        : `${resume.datedJobCount} de ${resume.jobCount} empleos tienen fechas legibles.`,
      'Usa el mismo formato en todos, por ejemplo «03/2021 - 06/2024» o «03/2021 - Actual».',
    ),
  ];

  if (fromAccount) {
    checks.push(check(
      'headings', 'Títulos de sección estándar', unusual.length === 0 ? 'pass' : 'warn', 1,
      unusual.length === 0
        ? 'Todos los títulos son reconocibles.'
        : `Poco habituales: ${unusual.map((section) => `«${section.title}»`).join(', ')}.`,
      'Usa títulos comunes como «Experiencia Laboral», «Formación Académica» o «Habilidades».',
    ));
  }
  if (format.images) {
    checks.push(check(
      'images', 'Foto o imágenes', 'warn', 1,
      'Un ATS no lee las imágenes y algunas empresas descartan CVs con foto.',
      fromAccount
        ? 'La distribución «ATS (Optimizado)» oculta la foto automáticamente.'
        : 'Quita las imágenes y comprueba que ninguna contenga texto importante.',
    ));
  }
  return checks;
}

// --- Content --------------------------------------------------------------

const PERSONAL_DATA =
  /\bestado civil\b|\bfecha de nacimiento\b|\blugar de nacimiento\b|\bdate of birth\b|\bmarital status\b|\bcedula\b|\bpasaporte\b|\bpassport number\b|\breligion\b/;

function contentChecks(resume: ResumeDocument): CheckResult[] {
  const experience = fold(sectionText(resume, ['experience', 'projects', 'achievements']));
  const withoutDates = experience
    .replace(/\b(?:19|20)\d{2}\b/g, ' ')
    .replace(/\b\d{1,2}[/.-](?:\d{1,2}[/.-]?)?(?=\s|$)/g, ' ');
  const figures = withoutDates.match(/\d+(?:[.,]\d+)*\s*%?/g)?.length ?? 0;
  const verbs = experience.match(ACTION_VERBS)?.length ?? 0;
  const words = wordCount(resume.text);
  const summary = wordCount(sectionText(resume, ['summary']));

  const counts = new Map<string, number>();
  for (const token of tokenize(resume.text)) {
    if (token.length > 3 && !isStopword(token)) counts.set(token, (counts.get(token) ?? 0) + 1);
  }
  const [topWord, topCount] = [...counts].sort((a, b) => b[1] - a[1])[0] ?? ['', 0];
  const stuffed = topCount >= 12 && topCount / Math.max(words, 1) > 0.05;

  const checks = [
    check(
      'figures', 'Logros medibles', figures >= 3 ? 'pass' : figures > 0 ? 'warn' : 'fail', 2,
      figures === 0
        ? 'Tu experiencia no incluye ninguna cifra.'
        : `Cifras detectadas en tu experiencia: ${figures}.`,
      'Añade resultados reales con números: porcentajes, volumen, tiempo o dinero.',
    ),
    check(
      'verbs', 'Verbos de acción', verbs >= 3 ? 'pass' : verbs > 0 ? 'warn' : 'fail', 1,
      `Verbos detectados en tu experiencia: ${verbs}.`,
      'Empieza cada función con un verbo: «Lideré», «Implementé», «Reduje».',
    ),
    check(
      'summary', 'Perfil profesional', summary >= 20 ? 'pass' : summary > 0 ? 'warn' : 'fail', 1,
      summary === 0 ? 'No hay un resumen al inicio.' : `Resumen de ${summary} palabras.`,
      'Escribe de 2 a 4 líneas con tu cargo, años de experiencia y especialidades principales.',
    ),
    check(
      'length', 'Extensión', words >= 200 && words <= 1100 ? 'pass' : words < 100 ? 'fail' : 'warn', 1,
      `${words} palabras${resume.format.pages ? ` en ${resume.format.pages} ${resume.format.pages === 1 ? 'página' : 'páginas'}` : ''}.`,
      words < 200
        ? 'Desarrolla tus funciones y logros; hay poco texto donde encontrar coincidencias.'
        : 'Recorta a una o dos páginas con lo más relevante para la oferta.',
    ),
  ];
  if (stuffed) {
    checks.push(check(
      'stuffing', 'Repetición de palabras', 'fail', 2, `«${topWord}» aparece ${topCount} veces.`,
      'Reduce la repetición. Rellenar el CV de palabras clave se nota y perjudica ante quien lo revisa.',
    ));
  }
  if (PERSONAL_DATA.test(fold(resume.text))) {
    checks.push(check(
      'personal-data', 'Datos personales sensibles', 'warn', 1,
      'Incluye datos como fecha de nacimiento, estado civil o documento.',
      'Quítalos salvo que la oferta los pida: no suman y pueden generar sesgos.',
    ));
  }
  return checks;
}

// --- Report ---------------------------------------------------------------

function scoreChecks(checks: CheckResult[]): number {
  const total = checks.reduce((sum, item) => sum + item.weight, 0);
  const earned = checks.reduce((sum, item) => sum + item.weight * CHECK_CREDIT[item.status], 0);
  return total === 0 ? 0 : (earned / total) * 100;
}

function keywordSuggestion(keyword: KeywordResult): Pick<Suggestion, 'title' | 'detail'> {
  const wanted = keyword.offerTerms[0] ?? keyword.label;
  if (keyword.status === 'synonym') {
    return {
      title: `Escribe «${wanted}» tal como en la oferta`,
      detail: 'Tu CV usa un término equivalente, pero las búsquedas literales no lo encontrarán. Incluye ambos.',
    };
  }
  if (keyword.status === 'list-only') {
    return {
      title: `Demuestra «${wanted}» en tu experiencia`,
      detail: 'Solo aparece en la lista de habilidades. Menciónala en un empleo o proyecto donde la hayas usado.',
    };
  }
  return {
    title: `Añade «${wanted}»`,
    detail: `${keyword.importance === 'required' ? 'La oferta la marca como requisito. ' : ''}Inclúyela solo si es cierta, ${
      keyword.category === 'hard' ? 'en Habilidades y en un empleo donde la hayas usado.' : 'con un ejemplo concreto en tu experiencia.'
    }`,
  };
}

export function analyzeResume(
  resume: ResumeDocument,
  job: JobPosting | null = null,
  ignoredKeywords: ReadonlySet<string> = new Set(),
): AtsReport {
  const keywords = matchKeywords(
    resume,
    (job?.keywords ?? []).filter((keyword) => !ignoredKeywords.has(keyword.label)),
  );
  const totalPoints = keywords.reduce((sum, keyword) => sum + keywordPoints(keyword), 0);
  const earnedPoints = keywords.reduce(
    (sum, keyword) => sum + keywordPoints(keyword) * STATUS_CREDIT[keyword.status], 0,
  );

  const checksByCategory: Record<Exclude<CategoryId, 'keywords'>, CheckResult[]> = {
    title: job ? titleChecks(resume, job.title) : [],
    requirements: job ? requirementChecks(resume, job) : [],
    structure: structureChecks(resume),
    content: contentChecks(resume),
  };

  const ids = (Object.keys(CATEGORY_WEIGHTS) as CategoryId[]).filter((id) =>
    id === 'keywords' ? keywords.length > 0 : checksByCategory[id].length > 0,
  );
  const weightSum = ids.reduce((sum, id) => sum + CATEGORY_WEIGHTS[id], 0);
  const categories = ids.map((id): CategoryResult => {
    const checks = id === 'keywords' ? [] : checksByCategory[id];
    return {
      id,
      label: CATEGORY_LABELS[id],
      weight: (CATEGORY_WEIGHTS[id] / weightSum) * 100,
      score: id === 'keywords' ? (earnedPoints / totalPoints) * 100 : scoreChecks(checks),
      checks,
    };
  });

  const suggestions: Suggestion[] = [];
  for (const category of categories) {
    const checkWeight = category.checks.reduce((sum, item) => sum + item.weight, 0);
    for (const item of category.checks) {
      if (item.fix === undefined) continue;
      const gain = (category.weight * item.weight * (1 - CHECK_CREDIT[item.status])) / checkWeight;
      const isKnockout = category.id === 'requirements' && item.status === 'fail';
      suggestions.push({
        id: item.id,
        priority: isKnockout || gain >= 4 ? 'high' : gain >= 1.5 ? 'medium' : 'low',
        title: item.label,
        detail: `${item.detail} ${item.fix}`,
        gain,
        liftsCap: false,
      });
    }
    if (category.id === 'keywords') {
      for (const keyword of keywords) {
        const gain =
          (category.weight * keywordPoints(keyword) * (1 - STATUS_CREDIT[keyword.status])) / totalPoints;
        if (gain === 0) continue;
        suggestions.push({
          id: `keyword-${keyword.label}`,
          priority: gain >= 4 || (keyword.status === 'missing' && keyword.importance === 'required')
            ? 'high'
            : gain >= 1.5 ? 'medium' : 'low',
          ...keywordSuggestion(keyword),
          gain,
          liftsCap: false,
        });
      }
    }
  }

  let cap: AtsReport['cap'] = null;
  let blockers: string[] = [];
  const knockouts = checksByCategory.requirements.filter((item) => item.status === 'fail');
  if (wordCount(resume.text) < 30) {
    blockers = ['length'];
    cap = {
      max: UNREADABLE_CAP,
      reason: resume.format.source === 'pdf'
        ? 'El PDF casi no contiene texto. Probablemente es una imagen escaneada y un ATS lo vería vacío.'
        : 'El CV casi no contiene texto que analizar.',
    };
  } else if (knockouts.length > 0) {
    blockers = knockouts.map((item) => item.id);
    cap = {
      max: KNOCKOUT_CAP,
      reason: `No se cumple un requisito que suele ser eliminatorio: ${knockouts.map((item) => item.label).join('; ')}.`,
    };
  } else if (!resume.email && !resume.phone) {
    blockers = ['contact'];
    cap = { max: NO_CONTACT_CAP, reason: 'No hay correo ni teléfono legibles: nadie podría contactarte.' };
  }

  const rawScore = categories.reduce(
    (sum, category) => sum + (category.score * category.weight) / 100, 0,
  );
  const isCapped = cap !== null && rawScore > cap.max;
  const score = Math.round(cap ? Math.min(rawScore, cap.max) : rawScore);

  if (isCapped) {
    for (const suggestion of suggestions) {
      if (!blockers.includes(suggestion.id)) continue;
      suggestion.liftsCap = true;
      suggestion.priority = 'high';
    }
  }
  const order = { high: 0, medium: 1, low: 2 };
  suggestions.sort(
    (a, b) =>
      Number(b.liftsCap) - Number(a.liftsCap) ||
      order[a.priority] - order[b.priority] ||
      b.gain - a.gain,
  );
  const searchable = toSearchable(resume.text);

  return {
    score,
    level: score >= 75 ? 'high' : score >= 50 ? 'medium' : 'low',
    targeted: ids.some((id) => id === 'keywords' || id === 'title' || id === 'requirements'),
    cap: isCapped ? cap : null,
    categories,
    keywords,
    detectedSkills: HARD_SKILL_ENTRIES.filter((entry) =>
      entry.terms.some((term) => countTerm(searchable, term) > 0),
    ).map((entry) => entry.label),
    suggestions,
  };
}
