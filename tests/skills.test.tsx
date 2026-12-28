import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState, type ReactElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import SkillsEditor from '../src/components/SkillsEditor';
import { groupSkills } from '../src/config/skills';
import type { GenericSectionItem } from '../src/services/api/types';

const technical = (name: string): GenericSectionItem => ({ name, category: 'technical' });
const soft = (name: string): GenericSectionItem => ({ name, category: 'soft' });
const mixed = [technical('SQL'), soft('Liderazgo'), technical('ágil'), { name: 'Docker' }, soft('Empatía'), technical(' ')];

function Editor(): ReactElement {
  const [skills, setSkills] = useState(mixed);
  return (
    <>
      <SkillsEditor<GenericSectionItem> skills={skills} onChange={setSkills} createSkill={(category) => ({ name: '', category })} />
      <button type="button">Fuera</button>
    </>
  );
}
const names = (label: string) => screen.getAllByLabelText<HTMLInputElement>(label).map(({ value }) => value);

afterEach(cleanup);

describe('skills', () => {
  it('groups them by kind and in alphabetical order', () => {
    expect(groupSkills(mixed).map(({ category, skills }) => [category, skills.map(({ name }) => name)])).toEqual([
      ['technical', ['ágil', 'Docker', 'SQL']],
      ['soft', ['Empatía', 'Liderazgo']],
    ]);
    expect(groupSkills([soft('Empatía')])).toHaveLength(1);
  });

  it('sorts in the editor when the person finishes, not while typing', () => {
    render(<Editor />);
    fireEvent.click(screen.getByRole('button', { name: 'Añadir blanda' }));
    const field = screen.getAllByLabelText('Habilidad blanda').at(-1)!;
    fireEvent.change(field, { target: { value: 'Creatividad' } });
    fireEvent.blur(field, { relatedTarget: screen.getAllByLabelText('Habilidad técnica')[0]! });
    expect(names('Habilidad blanda')).toEqual(['Liderazgo', 'Empatía', 'Creatividad']);
    fireEvent.blur(field, { relatedTarget: screen.getByRole('button', { name: 'Fuera' }) });
    expect(names('Habilidad blanda')).toEqual(['Creatividad', 'Empatía', 'Liderazgo']);
    expect(names('Habilidad técnica')).toEqual(['ágil', 'Docker', 'SQL', ' ']);
  });
});
