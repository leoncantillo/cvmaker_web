import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createMemoryRouter, MemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import DownloadModal from '../src/components/DownloadModal';
import PublicCVPage from '../src/pages/PublicCV';
import { loadAdScript, showRewardedAd } from '../src/services/ads';
import { apiClient, ApiError } from '../src/services/api/client';
import { allowPrinting, revokePrinting } from '../src/services/printPermission';

vi.mock('../src/services/ads', () => ({ showRewardedAd: vi.fn(), loadAdScript: vi.fn(), pushAd: vi.fn() }));
vi.mock('../src/config/ads', () => ({ hasPageAds: true, adsConfig: { client: 'ca-pub-1', pageSlot: '1' } }));

const showAd = vi.mocked(showRewardedAd);
const state = (adsViewed: number, openSeconds = 0) => ({ download: { id: 'd-1', adsRequired: 2, adsViewed, openSeconds } });
const onReady = vi.fn();
const onShare = vi.fn();
const openModal = () => render(<DownloadModal cvId={undefined} onReady={onReady} onShare={onShare} onClose={vi.fn()} />, { wrapper: MemoryRouter });

beforeEach(() => {
  localStorage.clear();
  vi.spyOn(apiClient, 'getProducts').mockRejectedValue(new ApiError('NETWORK_ERROR', 'x', 0));
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('PDF download', () => {
  it('counts only the ads watched to the end and then opens the PDF', async () => {
    const open = vi.spyOn(apiClient, 'openDownload').mockResolvedValue(state(0));
    const countAd = vi.spyOn(apiClient, 'countAd').mockResolvedValueOnce(state(1)).mockResolvedValueOnce(state(2, 600));
    openModal();
    expect(await screen.findByText(/Son solo 2 anuncios cortos y tendrás tu CV en PDF/)).toBeInTheDocument();
    const { guestCode } = open.mock.calls[0]![0];
    expect(guestCode).toMatch(/^[0-9a-f-]{36}$/);

    for (const [result, text] of [
      ['dismissed', /se cerró antes de terminar/],
      ['unavailable', /no hay anuncios disponibles/],
      ['blocked', /un bloqueador impide/],
    ] as const) {
      showAd.mockResolvedValueOnce(result);
      fireEvent.click(screen.getByRole('button', { name: 'Ver anuncio 1 de 2' }));
      expect(await screen.findByText(text)).toBeInTheDocument();
    }
    expect(countAd).not.toHaveBeenCalled();

    showAd.mockResolvedValue('viewed');
    fireEvent.click(screen.getByRole('button', { name: 'Ver anuncio 1 de 2' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Ver anuncio 2 de 2' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Abrir mi PDF' }));
    expect(onReady).toHaveBeenCalledWith(600);
    expect(countAd).toHaveBeenCalledWith('d-1', guestCode);
  });

  it('opens the PDF at once when no ads are needed', async () => {
    vi.spyOn(apiClient, 'openDownload').mockResolvedValue({ download: { id: null, adsRequired: 0, adsViewed: 0, openSeconds: 600 } });
    openModal();
    await waitFor(() => expect(onReady).toHaveBeenCalledWith(600));
  });

  it('can be retried when the API does not answer, and offers sharing for free', async () => {
    vi.spyOn(apiClient, 'openDownload').mockRejectedValueOnce(new ApiError('NETWORK_ERROR', 'x', 0)).mockResolvedValue(state(1));
    openModal();
    fireEvent.click(await screen.findByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByRole('button', { name: 'Ver anuncio 2 de 2' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Compartir con un enlace' }));
    expect(onShare).toHaveBeenCalled();
  });

  it('gives permission to print only for a while', () => {
    vi.useFakeTimers();
    const root = document.documentElement;
    allowPrinting(600);
    vi.advanceTimersByTime(599_000);
    expect(root).toHaveClass('can-print');
    vi.advanceTimersByTime(1000);
    expect(root).not.toHaveClass('can-print');
    allowPrinting(600);
    revokePrinting();
    expect(root).not.toHaveClass('can-print');
    vi.useRealTimers();
  });
});

describe('ads on the shared page', () => {
  const openPage = async (showAds: boolean, isWide: boolean): Promise<number> => {
    vi.stubGlobal('matchMedia', () => ({ matches: isWide, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    vi.spyOn(apiClient, 'getPublicCV').mockResolvedValue({
      cv: { template: 'classic', hasContact: false, showAds, personalInfo: { fullName: 'Ana' }, sections: [] },
    });
    const router = createMemoryRouter([{ path: '/p/:slug', element: <PublicCVPage /> }], { initialEntries: ['/p/x'] });
    render(<RouterProvider router={router} />);
    await screen.findByRole('heading', { name: 'Ana' });
    return document.querySelectorAll('.public-ad').length;
  };

  it('shows one per side on wide screens, one at the end on the rest and none for premium', async () => {
    vi.mocked(loadAdScript).mockReturnValue(new Promise(() => undefined));
    expect(await openPage(true, true)).toBe(2);
    cleanup();
    expect(await openPage(true, false)).toBe(1);
    cleanup();
    expect(await openPage(false, true)).toBe(0);
  });

  it('leaves no empty space when the ads are blocked', async () => {
    vi.mocked(loadAdScript).mockResolvedValue(false);
    await openPage(true, true);
    await waitFor(() => expect(document.querySelectorAll('.public-ad')).toHaveLength(0));
  });
});
