import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { sortSkills } from '../src/config/skills';
import CVEditorPage from '../src/pages/CVEditor';
import { apiClient } from '../src/services/api/client';
import type { CV, GenericSectionItem } from '../src/services/api/types';
import SignedIn from './SignedIn';

const technical = (name: string): GenericSectionItem => ({ name, category: 'technical' });
const soft = (name: string): GenericSectionItem => ({ name, category: 'soft' });
const mixed = [technical('SQL'), soft('Liderazgo'), technical('ágil'), { name: 'Docker' }, soft('Empatía')];

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('skills', () => {
  it('puts technical ones first, both kinds in alphabetical order and the empty ones last', () => {
    expect(sortSkills([technical(''), ...mixed]).map(({ name }) => name)).toEqual(['ágil', 'Docker', 'SQL', '', 'Empatía', 'Liderazgo']);
  });

  it('keeps one sorted list on the sheet, and sorts the editor when the person finishes typing', async () => {
    const cv = {
      id: 'cv-1', userId: 'u-1', title: 'CV', template: 'classic', layout: 'single', createdAt: '', updatedAt: '',
      personalInfo: { fullName: 'Ana', email: '' },
      sections: [{ id: 's', type: 'skills', title: 'Habilidades', visible: true, paginationRule: 'auto', items: mixed }],
    } satisfies CV;
    vi.spyOn(apiClient, 'getCV').mockResolvedValue({ cv });
    const router = createMemoryRouter([{ path: '/cvs/:id', element: <CVEditorPage /> }], { initialEntries: ['/cvs/cv-1'] });
    render(<SignedIn><RouterProvider router={router} /></SignedIn>);
    const fields = async () => (await screen.findAllByPlaceholderText<HTMLInputElement>('Habilidad')).map(({ value }) => value);
    const sheet = () => [...document.querySelectorAll('.a4-skills-list')].map((list) => [...list.children].map((li) => li.textContent));
    expect(await fields()).toEqual(['ágil', 'Docker', 'SQL', 'Empatía', 'Liderazgo']);

    const [first, second] = screen.getAllByPlaceholderText('Habilidad');
    fireEvent.change(first!, { target: { value: 'Python' } });
    fireEvent.blur(first!, { relatedTarget: second });
    expect(await fields()).toEqual(['Python', 'Docker', 'SQL', 'Empatía', 'Liderazgo']);
    expect(sheet()).toEqual([['Docker', 'Python', 'SQL', 'Empatía', 'Liderazgo']]);
    fireEvent.blur(second!, { relatedTarget: document.body });
    expect(await fields()).toEqual(['Docker', 'Python', 'SQL', 'Empatía', 'Liderazgo']);
  });
});
