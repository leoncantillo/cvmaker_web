import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import AtsAnalyzer from '../src/pages/AtsAnalyzer';
import { SAMPLE_CV_DATA } from '../src/config/sample_cv';
import { apiClient } from '../src/services/api/client';
import SignedIn from './SignedIn';

const header = { template: 'classic', layout: 'ats', createdAt: '', updatedAt: '' };

function renderPage(path = '/ats'): void {
  render(<MemoryRouter initialEntries={[path]}><SignedIn><AtsAnalyzer /></SignedIn></MemoryRouter>);
}

describe('ATS analyzer page', () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.spyOn(apiClient, 'listCVs').mockResolvedValue({
      cvs: [{ ...header, id: 'cv-1', title: 'CV Uno' }, { ...header, id: 'cv-2', title: 'CV Dos' }],
    });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('analyzes the account CV from the URL against an offer', async () => {
    const getCV = vi.spyOn(apiClient, 'getCV').mockResolvedValue({
      cv: { ...header, ...SAMPLE_CV_DATA, id: 'cv-2', userId: 'u', title: 'CV Dos' },
    });
    renderPage('/ats?cv=cv-2');
    await screen.findByRole('option', { name: 'CV Dos' });
    fireEvent.change(screen.getByLabelText('Texto de la oferta'), {
      target: { value: 'Product Designer\nRequisitos:\n- Figma, React y Kubernetes' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Analizar CV' }));

    const meter = await screen.findByRole('meter', { name: 'Puntuación ATS' });
    expect(getCV).toHaveBeenCalledWith('cv-2');
    const before = Number(meter.getAttribute('aria-valuenow'));
    expect(screen.getByText('Añade «Kubernetes»')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Editar este CV' })).toHaveAttribute('href', '/cvs/cv-2');

    // Dropping an irrelevant filter recalculates the bar.
    fireEvent.click(screen.getByRole('button', { name: 'Ignorar Kubernetes' }));
    expect(Number(meter.getAttribute('aria-valuenow'))).toBeGreaterThan(before);
    fireEvent.click(screen.getByRole('button', { name: 'Restaurar 1 ignorada' }));
    expect(Number(meter.getAttribute('aria-valuenow'))).toBe(before);
  });

  it('analyzes an uploaded file without calling the API', async () => {
    const getCV = vi.spyOn(apiClient, 'getCV');
    renderPage();
    fireEvent.click(await screen.findByLabelText('Cargar un archivo'));
    expect(screen.getByRole('button', { name: 'Analizar CV' })).toBeDisabled();
    const file = new File(['Ana Ruiz\nana@example.com\nHabilidades\nExcel'], 'ana.txt');
    fireEvent.change(screen.getByLabelText(/Archivo PDF, DOCX o TXT/), { target: { files: [file] } });
    fireEvent.click(screen.getByRole('button', { name: 'Analizar CV' }));

    const result = await screen.findByRole('region', { name: 'Resultado del análisis' });
    expect(within(result).getByText('Preparación general para ATS')).toBeInTheDocument();
    expect(getCV).not.toHaveBeenCalled();
  });

  it('shows a readable error for unsupported files', async () => {
    renderPage();
    fireEvent.click(await screen.findByLabelText('Cargar un archivo'));
    fireEvent.change(screen.getByLabelText(/Archivo PDF, DOCX o TXT/), {
      target: { files: [new File(['x'], 'foto.png')] },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Analizar CV' }));
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Formato no compatible'));
  });
});
