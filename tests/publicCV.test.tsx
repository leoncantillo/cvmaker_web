import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ShareModal from '../src/components/ShareModal';
import { needsDarkText, toReadableAccent } from '../src/config/cv_design';
import { DEFAULT_PUBLICATION, publicPageUrl } from '../src/config/publication';
import PublicCVPage from '../src/pages/PublicCV';
import { apiClient, ApiError } from '../src/services/api/client';
import type { CV, PublicCV } from '../src/services/api/types';
import { FREE } from './plans';
import SignedIn from './SignedIn';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const cv: PublicCV = {
  template: 'classic',
  hasContact: false,
  showAds: false,
  personalInfo: { fullName: 'Ana Ruiz', headline: 'Desarrolladora', links: [{ label: 'Malo', url: 'javascript:alert(1)' }] },
  sections: [
    { id: 'e', type: 'experience', title: 'Experiencia', items: [{ role: 'Líder', company: 'Acme', startDate: '2021-02', current: true }] },
    { id: 'p', type: 'projects', title: 'Proyectos', items: [{ title: 'Inventario', url: 'github.com/ana' }, { title: 'X', url: 'javascript:alert(1)' }] },
    { id: 'l', type: 'languages', title: 'Idiomas', items: [{ language: 'Inglés', proficiency: 'C1 Avanzado' }] },
    { id: 'v', type: 'custom', title: 'Vacía', content: '' },
  ],
};

function openPage(): void {
  render(
    <MemoryRouter initialEntries={['/p/ana-ruiz']}>
      <Routes><Route path="/p/:slug" element={<PublicCVPage />} /></Routes>
    </MemoryRouter>,
  );
}

describe('public CV page', () => {
  it('shows what the API sends, with safe links only', async () => {
    const getPublicCV = vi.spyOn(apiClient, 'getPublicCV').mockResolvedValue({ cv });
    openPage();
    expect(await screen.findByRole('heading', { level: 1, name: 'Ana Ruiz' })).toBeInTheDocument();
    expect(getPublicCV).toHaveBeenCalledWith('ana-ruiz');
    await waitFor(() => expect(document.title).toBe('Ana Ruiz'));
    expect(screen.getByRole('heading', { name: 'Líder' })).toBeInTheDocument();
    expect(screen.getByText('Inglés')).toBeInTheDocument();
    expect(screen.queryByText('Vacía')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver proyecto' })).toHaveAttribute('href', 'https://github.com/ana');
    expect(document.querySelectorAll('a[href^="mailto:"], a[href^="tel:"], a[href^="javascript:"]')).toHaveLength(0);
  });

  it('asks for contact details only when the visitor wants them', async () => {
    vi.spyOn(apiClient, 'getPublicCV').mockResolvedValue({
      cv: { ...cv, hasContact: true, sections: [{ id: 'r', type: 'references', title: 'Referencias', items: [{ name: 'Luis' }] }] },
    });
    const getContact = vi
      .spyOn(apiClient, 'getPublicContact')
      .mockRejectedValueOnce(new ApiError('RATE_LIMITED', 'x', 429))
      .mockResolvedValue({
        contact: { email: 'ana@example.com', phone: '300 111', references: [{ name: 'Luis', contact: '311 222' }] },
      });
    openPage();
    const button = await screen.findByRole('button', { name: 'Ver contacto' });
    expect(getContact).not.toHaveBeenCalled();
    fireEvent.click(button);
    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo cargar el contacto');
    fireEvent.click(screen.getByRole('button', { name: 'Ver contacto' }));
    expect(await screen.findByRole('link', { name: 'ana@example.com' })).toHaveAttribute('href', 'mailto:ana@example.com');
    expect(screen.getByRole('link', { name: '300 111' })).toHaveAttribute('href', 'tel:300111');
    expect(screen.getByText('311 222')).toBeInTheDocument();
  });

  it('blocks copying only while the page is open', async () => {
    vi.spyOn(apiClient, 'getPublicCV').mockResolvedValue({ cv });
    openPage();
    const heading = await screen.findByRole('heading', { level: 1 });
    // fireEvent returns false when the default action was prevented
    await waitFor(() => expect(fireEvent.copy(heading)).toBe(false));
    expect(fireEvent.contextMenu(heading)).toBe(false);
    expect(fireEvent.keyDown(heading, { key: 'p', ctrlKey: true })).toBe(false);
    expect(fireEvent.keyDown(heading, { key: 'Tab' })).toBe(true);
    cleanup();
    expect(fireEvent.copy(document.body)).toBe(true);
  });

  it.each([
    [new ApiError('NOT_FOUND', 'x', 404), /no está disponible/],
    [new ApiError('NETWORK_ERROR', 'x', 0), /No se pudo cargar/],
  ])('explains why it cannot be shown', async (error, message) => {
    vi.spyOn(apiClient, 'getPublicCV').mockRejectedValue(error);
    openPage();
    expect(await screen.findByText(message)).toBeInTheDocument();
  });

  it('explains a slow start of the server', () => {
    vi.useFakeTimers();
    vi.spyOn(apiClient, 'getPublicCV').mockReturnValue(new Promise(() => undefined));
    openPage();
    expect(screen.queryByText(/se está activando/)).not.toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(4000); });
    expect(screen.getByText(/se está activando/)).toBeInTheDocument();
  });
});

describe('share dialog', () => {
  const published = { ...DEFAULT_PUBLICATION, isPublic: true, slug: 'ana-ruiz' };

  it('publishes with the chosen options', async () => {
    const update = vi.spyOn(apiClient, 'updatePublication').mockResolvedValue({ cv: published as unknown as CV });
    const onChange = vi.fn();
    render(<MemoryRouter><SignedIn plan={FREE}><ShareModal cvId="1" publication={DEFAULT_PUBLICATION} onChange={onChange} onClose={vi.fn()} /></SignedIn></MemoryRouter>);
    expect(screen.queryByLabelText('Tu enlace')).not.toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('Mostrar mi teléfono'));
    fireEvent.click(screen.getByRole('button', { name: 'Publicar' }));
    await waitFor(() => expect(onChange).toHaveBeenCalledWith(published));
    expect(update).toHaveBeenCalledWith('1', {
      isPublic: true, slug: '', showEmail: true, showPhone: true, showReferences: false,
    });
  });

  it('copies the link, unpublishes and closes with Escape', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } });
    const update = vi.spyOn(apiClient, 'updatePublication').mockResolvedValue({ cv: { ...published, isPublic: false } as unknown as CV });
    const onClose = vi.fn();
    render(<MemoryRouter><SignedIn plan={FREE}><ShareModal cvId="1" publication={published} onChange={vi.fn()} onClose={onClose} /></SignedIn></MemoryRouter>);
    fireEvent.click(screen.getByRole('button', { name: 'Copiar' }));
    expect(await screen.findByText('Enlace copiado.')).toBeInTheDocument();
    expect(writeText).toHaveBeenCalledWith(publicPageUrl('ana-ruiz'));
    vi.unstubAllGlobals();
    fireEvent.click(screen.getByRole('button', { name: 'Dejar de publicar' }));
    await screen.findByText('Tu página ya no se puede ver.');
    expect(update.mock.calls[0]?.[1]).toMatchObject({ isPublic: false, slug: 'ana-ruiz' });
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('reports a link that is already used', async () => {
    vi.spyOn(apiClient, 'updatePublication').mockRejectedValue(new ApiError('CONFLICT', 'Ese enlace ya está en uso.', 409));
    render(<MemoryRouter><SignedIn plan={FREE}><ShareModal cvId="1" publication={published} onChange={vi.fn()} onClose={vi.fn()} /></SignedIn></MemoryRouter>);
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));
    expect(await screen.findByText('Ese enlace ya está en uso.')).toBeInTheDocument();
  });
});

describe('readable accent', () => {
  it('darkens light colors and keeps dark ones', () => {
    expect(toReadableAccent('#111827')).toBe('#111827');
    for (const color of ['#ffff00', '#d99b16', '#ffffff']) {
      const readable = toReadableAccent(color);
      expect(readable).not.toBe(color);
      expect(toReadableAccent(readable)).toBe(readable);
      expect(needsDarkText(color)).toBe(true);
      expect(needsDarkText(readable)).toBe(false);
    }
  });
});
