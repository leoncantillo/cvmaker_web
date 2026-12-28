import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../src/App';
import ImportGuestCV from '../src/components/ImportGuestCV';
import Dashboard from '../src/pages/Dashboard';
import { apiClient, ApiError } from '../src/services/api/client';
import { readCopy } from '../src/services/cvCopy';
import { guestStore, readContent, readGuestCV, refreshGuestCV } from '../src/services/guestCv';
import { FREE } from './plans';
import SignedIn from './SignedIn';
import TestRouter from './TestRouter';

const DAY_MS = 24 * 60 * 60 * 1000;
const PHOTO = 'data:image/jpeg;base64,AAAA';

vi.setConfig({ testTimeout: 15_000 });

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal('fetch', fetchMock);
  vi.stubGlobal('confirm', () => true);
});

afterEach(() => {
  cleanup();
  fetchMock.mockReset();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('CV without an account', () => {
  it('is created, saved in the browser and never sent to the API', async () => {
    window.location.hash = '#/';
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: 'Crear mi CV' }, { timeout: 8000 }));
    const name = await screen.findByPlaceholderText('Ej. María Rodríguez', undefined, { timeout: 8000 });
    fireEvent.change(name, { target: { value: 'Ana Ruiz' } });

    // Closing the page saves the change that was still waiting, without stopping the person
    expect(window.dispatchEvent(new Event('beforeunload', { cancelable: true }))).toBe(true);
    expect(readGuestCV()?.personalInfo.fullName).toBe('Ana Ruiz');

    fireEvent.click(screen.getByRole('button', { name: 'Compartir' }));
    expect(screen.getByRole('dialog', { name: 'Crea una cuenta gratis para compartir' })).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('keeps a single CV and does not bring back a deleted one', async () => {
    await guestStore.createCV();
    await expect(guestStore.createCV()).rejects.toMatchObject({ code: 'CV_LIMIT' });
    await guestStore.deleteCV('local');
    await expect(guestStore.updateCV('local', { title: 'Otra pestaña' })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    expect(readGuestCV()).toBeNull();
  });

  it('is deleted after 60 days without opening the app', async () => {
    await guestStore.createCV();
    const start = Date.now();
    refreshGuestCV(start + 59 * DAY_MS);
    refreshGuestCV(start + 118 * DAY_MS);
    expect(readGuestCV()).not.toBeNull();
    refreshGuestCV(start + 179 * DAY_MS);
    expect(readGuestCV()).toBeNull();
  });

  it('explains when the browser cannot save', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new DOMException('full', 'QuotaExceededError'); });
    await expect(guestStore.createCV()).rejects.toThrow('Este navegador no permite guardar tu CV');
  });

  it('opens only valid copies and removes unexpected data', async () => {
    const cv = { personalInfo: { fullName: 'Ana', photoUrl: PHOTO }, sections: [{ type: 'skills', items: [{ name: { a: 1 }, level: 'x' }] }] };
    const copy = await readCopy(new File([JSON.stringify({ format: 'cvmaker', cv })], 'cv.json'));
    expect(copy?.personalInfo.photoUrl).toBe(PHOTO);
    expect(copy?.sections[0]?.items).toEqual([{ level: 'x' }]);
    expect(readContent({ ...cv, personalInfo: { photoUrl: 'https://example.com/a.png' } })?.personalInfo.photoUrl).toBeNull();
    expect(await readCopy(new File(['{"otro":1}'], 'x.json'))).toBeNull();
    expect(await readCopy(new File(['no es json'], 'x.json'))).toBeNull();
  });
});

describe('moving the CV to an account', () => {
  it('deletes the browser copy only after the API confirms', async () => {
    await guestStore.createCV('Mi primer CV');
    const importCV = vi
      .spyOn(apiClient, 'importCV')
      .mockRejectedValueOnce(new ApiError('NETWORK_ERROR', 'Unable to reach the API.', 0))
      .mockResolvedValueOnce({ cv: readGuestCV()! });
    const onImported = vi.fn();
    render(<ImportGuestCV cvs={[]} canCreate onImported={onImported} />);

    fireEvent.click(screen.getByRole('button', { name: 'Pasarlo a mi cuenta' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Sigue guardado en este navegador');
    expect(readGuestCV()?.title).toBe('Mi primer CV');

    fireEvent.click(screen.getByRole('button', { name: 'Pasarlo a mi cuenta' }));
    await waitFor(() => expect(onImported).toHaveBeenCalledWith('Mi primer CV'));
    expect(readGuestCV()).toBeNull();
    expect(importCV).toHaveBeenCalledTimes(2);
  });

  it('lets a free account that already has a CV choose which one to keep', async () => {
    await guestStore.createCV('El del navegador');
    const account = { ...readGuestCV()!, id: 'cv-9', title: 'El de la cuenta' };
    vi.spyOn(apiClient, 'listCVs').mockResolvedValue({ cvs: [account] });
    const importCV = vi.spyOn(apiClient, 'importCV').mockResolvedValue({ cv: account });
    render(<SignedIn plan={FREE}><TestRouter><Dashboard /></TestRouter></SignedIn>);

    expect(await screen.findByText(/Elige cuál conservar/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Crear Nuevo CV' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Duplicar' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Conservar el de este navegador' }));
    await waitFor(() => expect(readGuestCV()).toBeNull());
    expect(importCV).toHaveBeenCalledWith(expect.objectContaining({ title: 'El del navegador' }), 'cv-9');
  });
});
