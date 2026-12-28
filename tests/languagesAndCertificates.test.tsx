import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ItemUrlField from '../src/components/ItemUrlField';
import CVPreviewSheet from '../src/components/CVPreviewSheet';
import LanguageFields from '../src/components/LanguageFields';
import { matchLanguageLevel, readLanguage } from '../src/config/languages';
import { toWebUrl } from '../src/config/links';

afterEach(cleanup);

describe('language fields', () => {
  it('recognizes earlier free text levels', () => {
    expect(matchLanguageLevel('nativo')).toBe('Nativo');
    expect(matchLanguageLevel('C1')).toBe('C1 Avanzado');
    expect(matchLanguageLevel('C1 Avanzado')).toBe('C1 Avanzado');
    expect(matchLanguageLevel('Conversacional')).toBeUndefined();
    expect(readLanguage({ language: 'Inglés', name: 'Francés', proficiency: 'B1' })).toEqual({
      language: 'Francés', proficiency: 'B1',
    });
  });

  it('chooses a level and keeps unknown ones available', () => {
    const onChange = vi.fn();
    render(<LanguageFields value={{ language: 'Inglés', proficiency: 'Conversacional' }} onChange={onChange} />);
    const level = screen.getByLabelText('Nivel');
    expect(level).toHaveValue('Conversacional');
    fireEvent.change(level, { target: { value: 'B2 Intermedio alto' } });
    expect(onChange).toHaveBeenCalledWith({ language: 'Inglés', proficiency: 'B2 Intermedio alto' });
  });
});

describe('certificate link', () => {
  it('accepts only web addresses', () => {
    expect(toWebUrl('credly.com/x')).toBe('https://credly.com/x');
    expect(toWebUrl('http://a.co/b')).toBe('http://a.co/b');
    for (const bad of ['', 'hola', 'javascript:alert(1)', 'mailto:a@b.co', 'https://', 'a b.com']) {
      expect(toWebUrl(bad)).toBeNull();
    }
  });

  it('explains an invalid address', () => {
    render(<ItemUrlField label="Enlace del certificado (opcional)" value="hola" onChange={vi.fn()} />);
    expect(screen.getByLabelText(/Enlace del certificado/)).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText(/dirección web completa/)).toBeInTheDocument();
  });

  it('shows the link on screen and excludes it from print', () => {
    render(
      <CVPreviewSheet
        template="classic"
        layout="single"
        personalInfo={{ fullName: 'Ana', email: 'a@b.co' }}
        sections={[{
          id: 'c', type: 'certifications', title: 'Certificados', visible: true, paginationRule: 'break',
          items: [{ name: 'AWS', credentialUrl: 'credly.com/x' }, { name: 'Otro', credentialUrl: 'javascript:alert(1)' }],
        }]}
      />,
    );
    const links = screen.getAllByRole('link', { name: 'Ver certificado' });
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveAttribute('href', 'https://credly.com/x');
    expect(links[0]).toHaveClass('no-print');
  });

  it('shows the address of a project on screen only', () => {
    render(
      <CVPreviewSheet
        template="classic"
        layout="ats"
        personalInfo={{ fullName: 'Ana', email: 'a@b.co' }}
        sections={[{
          id: 'p', type: 'projects', title: 'Proyectos', visible: true, paginationRule: 'break',
          items: [{ title: 'Inventario', url: 'https://www.github.com/ana/inventario/' }, { title: 'Sin enlace' }],
        }]}
      />,
    );
    const link = screen.getByRole('link', { name: 'github.com/ana/inventario' });
    expect(link).toHaveAttribute('href', 'https://www.github.com/ana/inventario/');
    expect(link).toHaveClass('no-print');
    expect(document.querySelectorAll('.a4-item-link')).toHaveLength(1);
  });
});
