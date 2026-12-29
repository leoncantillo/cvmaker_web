import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import DownloadModal from '../src/components/DownloadModal';
import { showRewardedAd } from '../src/services/ads';
import { apiClient, ApiError } from '../src/services/api/client';
import { allowPrinting, revokePrinting } from '../src/services/printPermission';

vi.mock('../src/services/ads', () => ({ showRewardedAd: vi.fn() }));

const showAd = vi.mocked(showRewardedAd);
const state = (adsViewed: number, openSeconds = 0) => ({ download: { id: 'd-1', adsRequired: 2, adsViewed, openSeconds } });
const onReady = vi.fn();
const openModal = () => render(<DownloadModal onReady={onReady} onClose={vi.fn()} />, { wrapper: MemoryRouter });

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
    const guestCode = open.mock.calls[0]![0];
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

  it('can be retried when the API does not answer', async () => {
    vi.spyOn(apiClient, 'openDownload').mockRejectedValueOnce(new ApiError('NETWORK_ERROR', 'x', 0)).mockResolvedValue(state(1));
    openModal();
    fireEvent.click(await screen.findByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByRole('button', { name: 'Ver anuncio 2 de 2' })).toBeInTheDocument();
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
