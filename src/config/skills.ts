import type { CVSection } from '../services/api/types';

export type SkillCategory = 'technical' | 'soft';

interface Skill {
  name?: string;
  category?: SkillCategory;
}

/** Older skills have no category; they are shown as technical. */
export function skillCategory({ category }: Skill): SkillCategory {
  return category === 'soft' ? 'soft' : 'technical';
}

function compareNames(a: Skill, b: Skill): number {
  const [first, second] = [a.name?.trim() ?? '', b.name?.trim() ?? ''];
  // The ones still without a name stay at the end
  if (!first || !second) return Number(!first) - Number(!second);
  return first.localeCompare(second, 'es', { sensitivity: 'base', numeric: true });
}

/** Technical ones first, each group in alphabetical order. */
export function sortSkills<T extends Skill>(skills: T[]): T[] {
  return [...skills].sort(
    (a, b) => Number(skillCategory(a) === 'soft') - Number(skillCategory(b) === 'soft') || compareNames(a, b),
  );
}

/** Groups to show, without the ones that are empty or the skills without a name. */
export function groupSkills<T extends Skill>(skills: T[]): { category: SkillCategory; skills: T[] }[] {
  const named = sortSkills(skills.filter(({ name }) => name?.trim()));
  return (['technical', 'soft'] as const)
    .map((category) => ({ category, skills: named.filter((skill) => skillCategory(skill) === category) }))
    .filter((group) => group.skills.length > 0);
}

export function sortSkillSections(sections: CVSection[]): CVSection[] {
  return sections.map((section) =>
    section.type === 'skills' && section.items ? { ...section, items: sortSkills(section.items) } : section,
  );
}
