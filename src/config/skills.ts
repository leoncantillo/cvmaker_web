import type { CVSection } from '../services/api/types';

interface Skill {
  name?: string;
  category?: 'technical' | 'soft';
}

function compareNames(a: Skill, b: Skill): number {
  const [first, second] = [a.name?.trim() ?? '', b.name?.trim() ?? ''];
  // The ones still without a name stay at the end
  if (!first || !second) return Number(!first) - Number(!second);
  return first.localeCompare(second, 'es', { sensitivity: 'base', numeric: true });
}

/** Technical ones first and then the soft ones, both in alphabetical order. */
export function sortSkills<T extends Skill>(skills: T[]): T[] {
  return [...skills].sort(
    (a, b) => Number(a.category === 'soft') - Number(b.category === 'soft') || compareNames(a, b),
  );
}

export function sortSkillSections(sections: CVSection[]): CVSection[] {
  return sections.map((section) =>
    section.type === 'skills' && section.items ? { ...section, items: sortSkills(section.items) } : section,
  );
}
