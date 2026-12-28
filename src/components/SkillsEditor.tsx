import type { FocusEvent, ReactElement } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faPlus, faTrashCan } from '@fortawesome/free-solid-svg-icons';
import { skillCategory, sortSkills, type SkillCategory } from '../config/skills';
import '../styles/SkillsEditor.scss';

interface SkillsEditorProps<T> {
  skills: T[];
  onChange: (skills: T[]) => void;
  createSkill: (category: SkillCategory) => T;
}

const GROUPS = [
  { category: 'technical', title: 'Técnicas', add: 'Añadir técnica' },
  { category: 'soft', title: 'Blandas', add: 'Añadir blanda' },
] as const;

export default function SkillsEditor<T extends { name?: string; category?: SkillCategory }>({
  skills,
  onChange,
  createSkill,
}: SkillsEditorProps<T>): ReactElement {
  const update = (index: number, data: { name: string } | { category: SkillCategory }): void => {
    onChange(skills.map((skill, i) => (i === index ? { ...skill, ...data } : skill)));
  };

  // Sorting while typing would move the field away from the cursor
  const handleBlur = (e: FocusEvent<HTMLDivElement>): void => {
    if (e.currentTarget.contains(e.relatedTarget)) return;
    const sorted = sortSkills(skills);
    if (sorted.some((skill, i) => skill !== skills[i])) onChange(sorted);
  };

  return (
    <div className="skills-editor" onBlur={handleBlur}>
      {GROUPS.map(({ category, title, add }) => (
        <fieldset key={category} className={`skills-group is-${category}`}>
          <legend>{title}</legend>
          {skills.map((skill, index) => skillCategory(skill) === category && (
            <div key={index} className="skill-row">
              <input
                type="text"
                value={skill.name ?? ''}
                placeholder="Habilidad"
                aria-label={`Habilidad ${category === 'soft' ? 'blanda' : 'técnica'}`}
                onChange={(e) => update(index, { name: e.target.value })}
              />
              <select
                value={category}
                aria-label="Categoría de habilidad"
                onChange={(e) => update(index, { category: e.target.value as SkillCategory })}
              >
                <option value="technical">Técnica</option>
                <option value="soft">Blanda</option>
              </select>
              <button
                type="button"
                className="btn-remove-compact"
                title="Eliminar habilidad"
                aria-label="Eliminar habilidad"
                onClick={() => onChange(skills.filter((_, i) => i !== index))}
              >
                <FontAwesomeIcon icon={faTrashCan} />
              </button>
            </div>
          ))}
          <button type="button" className="btn-secondary btn-sm" onClick={() => onChange([...skills, createSkill(category)])}>
            <FontAwesomeIcon icon={faPlus} />
            <span>{add}</span>
          </button>
        </fieldset>
      ))}
    </div>
  );
}
