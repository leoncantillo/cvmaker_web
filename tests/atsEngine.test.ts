import { describe, expect, it } from 'vitest';
import { analyzeResume } from '../src/ats/analyze';
import { hasColumns, readResumeFile, type PositionedText } from '../src/ats/fileReader';
import { findLanguageLevel, parseJobPosting } from '../src/ats/jobPosting';
import { findRanges, resumeFromCV, resumeFromText, yearsOfExperience } from '../src/ats/resumeDocument';
import { countTerm, toSearchable } from '../src/ats/text';
import type { ResumeFormat } from '../src/ats/types';
import { SAMPLE_CV_DATA } from '../src/config/sample_cv';
import type { CV } from '../src/services/api/types';

const NOW = new Date(2026, 11, 1);
const TXT: ResumeFormat = { source: 'txt', columns: false, tables: false, images: false, pages: null };

const OFFER = `Desarrollador Backend Node.js
Sobre nosotros:
Somos una empresa con 20 años de experiencia en SAP y logística.
Responsabilidades:
- Diseñar API REST y microservicios.
- Trabajo en equipo con metodologías ágiles.
Requisitos:
- Mínimo 3 años de experiencia en desarrollo backend.
- Profesional en Ingeniería de Sistemas o tecnólogo en desarrollo de software.
- Node.js, TypeScript, PostgreSQL y Docker.
- Inglés B2.
Deseable:
- Kubernetes y AWS.
Ofrecemos:
- Capacitación en Excel y salario competitivo.`;

const STRONG = `Laura Gómez
Desarrolladora Backend Node.js
laura@example.com | +57 300 123 4567 | linkedin.com/in/laura
Perfil Profesional
Desarrolladora backend con cinco años de experiencia creando servicios escalables para banca y comercio, con foco en rendimiento, calidad y buena comunicación con los equipos de producto.
Experiencia Laboral
Desarrolladora Backend Node.js
Acme
03/2022 - Actual
Diseñé API REST y microservicios con Node.js y TypeScript para 40 clientes. Reduje la latencia 35% en PostgreSQL. Automaticé despliegues con Docker y Kubernetes en AWS.
Desarrolladora Junior
Beta
01/2020 - 02/2022
Implementé 12 integraciones. Trabajo en equipo con metodologías ágiles.
Formación Académica
Ingeniería de Sistemas, Universidad Nacional
Habilidades
Node.js, TypeScript, PostgreSQL, Docker
Idiomas
Inglés C1`;

const WEAK = `Pedro Ruiz
Cajero
pedro@example.com
Experiencia
Cajero
Tienda Uno
01/2025 - 06/2026
Atención al cliente y manejo de caja en tienda de barrio, apertura y cierre del local, apoyo en bodega.
Educación
Bachillerato, Colegio Central
Habilidades
Puntualidad`;

function makeCV(overrides: Partial<CV> = {}): CV {
  return {
    id: 'cv-1', userId: 'u-1', title: 'CV Sofía', template: 'classic', layout: 'ats',
    personalInfo: SAMPLE_CV_DATA.personalInfo, sections: SAMPLE_CV_DATA.sections,
    createdAt: '', updatedAt: '', ...overrides,
  };
}

describe('term matching', () => {
  it('matches whole words, ignoring accents, case and plurals', () => {
    expect(countTerm(toSearchable('Experto en JavaScript'), 'Java')).toBe(0);
    expect(countTerm(toSearchable('Diseño de APIs REST.'), 'api rest')).toBe(1);
    expect(countTerm(toSearchable('GESTION de Proyecto'), 'Gestión de proyectos')).toBe(1);
    expect(countTerm(toSearchable('SQL SQL sql'), 'SQL')).toBe(3);
  });

  it('keeps the symbols that distinguish technologies', () => {
    const text = toSearchable('C#, C++, .NET y Node.js.');
    for (const term of ['C#', 'C++', '.NET', 'Node.js']) expect(countTerm(text, term)).toBe(1);
    expect(countTerm(text, 'C')).toBe(0);
  });
});

describe('parseJobPosting', () => {
  const job = parseJobPosting({ text: OFFER });
  const keyword = (label: string) => job.keywords.find((item) => item.label === label);

  it('reads title, years, minimum degree and languages', () => {
    expect(job.title).toBe('Desarrollador Backend Node.js');
    expect(job.minYears).toBe(3);
    expect(job.minDegree).toBe(3);
    expect(job.languages).toEqual([{ language: 'Inglés', level: 4, required: true }]);
  });

  it('separates required, normal and preferred keywords', () => {
    expect(keyword('Docker')?.importance).toBe('required');
    expect(keyword('Microservicios')?.importance).toBe('normal');
    expect(keyword('Kubernetes')?.importance).toBe('preferred');
    expect(keyword('Trabajo en equipo')?.category).toBe('soft');
  });

  it('does not treat a language level as a keyword', () => {
    expect(keyword('B2')).toBeUndefined();
  });

  it('reads each language level, even on the next line', () => {
    const text = 'ingles\nb1\nespanol\nnativo\nfrances';
    expect(findLanguageLevel(text, ['ingles'])).toBe(3);
    expect(findLanguageLevel(text, ['espanol'])).toBe(6);
    expect(findLanguageLevel(text, ['frances'])).toBeNull();
    expect(findLanguageLevel(text, ['aleman'])).toBeUndefined();
  });

  it('ignores what describes the company or its benefits', () => {
    for (const label of ['SAP', 'Logística', 'Excel', 'Capacitación']) {
      expect(keyword(label)).toBeUndefined();
    }
  });

  it('reads an English offer', () => {
    const english = parseJobPosting({
      text: `Data Analyst
Requirements:
- 2+ years of experience with SQL and Power BI
- Bachelor's degree in Statistics
- Fluent English
Nice to have:
- Python`,
    });
    expect(english.minYears).toBe(2);
    expect(english.minDegree).toBe(4);
    expect(english.languages[0]).toMatchObject({ language: 'Inglés', level: 5 });
    expect(english.keywords.find((item) => item.label === 'Python')?.importance).toBe('preferred');
  });

  it('adds manual filters as required, without duplicating known skills', () => {
    const custom = parseJobPosting({ text: 'Usamos Postgres', extraKeywords: ['PostgreSQL', ' Bioplástico ', ''] });
    expect(custom.keywords.filter((item) => item.label === 'PostgreSQL')).toHaveLength(1);
    expect(custom.keywords.every((item) => item.importance === 'required')).toBe(true);
    expect(custom.keywords.map((item) => item.label)).toContain('Bioplástico');
  });
});

describe('experience dates', () => {
  it('reads several formats and counts overlapping jobs once', () => {
    const ranges = findRanges('Enero 2020 - Dic 2021\n01/2021 a 01/2023\n2024 - Actualidad', NOW);
    expect(ranges).toHaveLength(3);
    expect(yearsOfExperience(ranges)).toBeCloseTo(5.9, 1);
  });
});

describe('analyzeResume', () => {
  const job = parseJobPosting({ text: OFFER });

  it('scores a matching resume well above an unrelated one', () => {
    const strong = analyzeResume(resumeFromText('a.txt', STRONG, TXT, NOW), job);
    const weak = analyzeResume(resumeFromText('b.txt', WEAK, TXT, NOW), job);
    expect(strong.score).toBeGreaterThanOrEqual(85);
    expect(strong.level).toBe('high');
    expect(strong.cap).toBeNull();
    expect(weak.score).toBeLessThan(35);
    expect(weak.level).toBe('low');
  });

  it('caps the score when a knockout requirement is not met', () => {
    const junior = STRONG.replace('03/2022 - Actual', '01/2026 - Actual').replace('01/2020 - 02/2022', '10/2025 - 12/2025');
    const report = analyzeResume(resumeFromText('a.txt', junior, TXT, NOW), job);
    expect(report.score).toBe(60);
    expect(report.cap?.reason).toContain('3 años');
    expect(report.suggestions[0]).toMatchObject({ id: 'req-years', priority: 'high', liftsCap: true });
  });

  it('distinguishes missing, renamed and list-only keywords', () => {
    const custom = parseJobPosting({ text: '', extraKeywords: ['Kubernetes', 'TypeScript', 'Terraform'] });
    const text = STRONG.replace('Docker y Kubernetes', 'Docker y k8s').replace('Node.js y TypeScript para', 'Node.js para');
    const report = analyzeResume(resumeFromText('a.txt', text, TXT, NOW), custom);
    const status = Object.fromEntries(report.keywords.map((item) => [item.label, item.status]));
    expect(status).toEqual({ Kubernetes: 'synonym', TypeScript: 'list-only', Terraform: 'missing' });
  });

  it('following a keyword suggestion adds the announced points', () => {
    const custom = parseJobPosting({ text: OFFER, extraKeywords: ['Terraform'] });
    const before = analyzeResume(resumeFromText('a.txt', STRONG, TXT, NOW), custom);
    const gain = before.suggestions.find((item) => item.id === 'keyword-Terraform')?.gain ?? 0;
    const after = analyzeResume(
      resumeFromText('a.txt', STRONG.replace('Docker y Kubernetes', 'Docker, Terraform y Kubernetes'), TXT, NOW),
      custom,
    );
    expect(gain).toBeGreaterThan(1);
    expect(Math.abs(after.score - before.score - gain)).toBeLessThanOrEqual(1);
  });

  it('excludes ignored keywords from the score', () => {
    const custom = parseJobPosting({ text: OFFER, extraKeywords: ['Terraform'] });
    const resume = resumeFromText('a.txt', STRONG, TXT, NOW);
    const report = analyzeResume(resume, custom, new Set(['Terraform']));
    expect(report.keywords.some((item) => item.label === 'Terraform')).toBe(false);
    expect(report.score).toBeGreaterThan(analyzeResume(resume, custom).score);
  });

  it('gives an unreadable document a near-zero ceiling', () => {
    const report = analyzeResume(resumeFromText('scan.pdf', '', { ...TXT, source: 'pdf' }, NOW), job);
    expect(report.score).toBeLessThanOrEqual(10);
  });

  it('works without an offer and says it is not targeted', () => {
    const report = analyzeResume(resumeFromText('a.txt', STRONG, TXT, NOW));
    expect(report.targeted).toBe(false);
    expect(report.categories.map((item) => item.id)).toEqual(['structure', 'content']);
    expect(report.detectedSkills).toContain('Docker');
  });
});

describe('resumeFromCV', () => {
  it('reads the saved CV as printed, without its hidden sections', () => {
    const sections = SAMPLE_CV_DATA.sections.map((section) =>
      section.type === 'skills' ? { ...section, visible: false } : section,
    );
    const resume = resumeFromCV(makeCV({ sections }), NOW);
    expect(resume.text).toContain('Lead Product Designer');
    expect(resume.text).not.toContain('Figma');
    expect(resume.jobCount).toBe(2);
    expect(yearsOfExperience(resume.jobRanges)).toBeCloseTo(6.9, 1);
  });

  it('only warns about columns and photo outside the ATS layout', () => {
    const status = (layout: string) =>
      analyzeResume(resumeFromCV(makeCV({ layout }), NOW))
        .categories.flatMap((category) => category.checks)
        .filter((item) => ['layout', 'images'].includes(item.id) && item.status !== 'pass')
        .map((item) => item.id);
    expect(status('ats')).toEqual([]);
    expect(status('two-column')).toEqual(['layout', 'images']);
  });

  it('tolerates an empty CV', () => {
    const resume = resumeFromCV(makeCV({ personalInfo: { fullName: '', email: '' }, sections: [] }), NOW);
    expect(analyzeResume(resume).score).toBeLessThanOrEqual(10);
  });
});

describe('file reading', () => {
  const line = (x: number, y: number, str: string): PositionedText => ({ str, x, y, width: str.length * 5, size: 10 });

  it('detects two columns but not right-aligned dates', () => {
    const rows = Array.from({ length: 12 }, (_, index) => 700 - index * 20);
    const columns = rows.flatMap((y) => [line(40, y, 'Habilidad de lista'), line(220, y, 'Texto principal del empleo en la otra columna')]);
    const dates = rows.flatMap((y) => [line(40, y, 'Desarrolladora en una empresa cualquiera'), line(470, y, '2020 - 2023')]);
    expect(hasColumns(columns, 595)).toBe(true);
    expect(hasColumns(dates, 595)).toBe(false);
  });

  it('reads TXT files and rejects unsupported or oversized ones', async () => {
    const resume = await readResumeFile(new File([STRONG], 'cv.txt'));
    expect(resume.email).toBe('laura@example.com');
    expect(resume.phone).toContain('300 123 4567');
    await expect(readResumeFile(new File(['x'], 'cv.odt'))).rejects.toThrow('Formato no compatible');
    await expect(readResumeFile(new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'cv.pdf'))).rejects.toThrow('5 MB');
  });
});
