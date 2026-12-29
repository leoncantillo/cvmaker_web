import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ProtectedRoute } from '../src/components/ProtectedRoute';
import AccountPage from '../src/pages/Account';
import Dashboard from '../src/pages/Dashboard';
import Login from '../src/pages/Login';
import Register from '../src/pages/Register';
import { AuthProvider } from '../src/context/AuthContext';
import { apiClient } from '../src/services/api/client';
import type { CV, Plan, ProductsResponse } from '../src/services/api/types';
import { readCopy } from '../src/services/cvCopy';
import { guestStore, readGuestCV } from '../src/services/guestCv';
import { LIFETIME, NO_PREMIUM } from './plans';
import SignedIn from './SignedIn';

const EXPIRED: Plan = { ...NO_PREMIUM, premiumUntil: '2026-12-01T12:00:00.000Z' };
const products: ProductsResponse = { isAvailable: true, prices: { download: 1, pass: 1, lifetime: 1 }, coffee: [] };

const createRouter = (path: string) => createMemoryRouter([
  { path: '/cvs', element: <ProtectedRoute allowGuest><Dashboard /></ProtectedRoute> },
  { path: '/cvs/:id', element: <ProtectedRoute allowGuest><p>Editor</p></ProtectedRoute> },
  { path: '/profile', element: <ProtectedRoute><AccountPage /></ProtectedRoute> },
  { path: '/premium', element: <p>Página de premium</p> },
  { path: '/login', element: <Login /> },
  { path: '/register', element: <Register /> },
], { initialEntries: [path] });

const openAs = (plan: Plan, path: string) => {
  const router = createRouter(path);
  render(<SignedIn plan={plan}><RouterProvider router={router} /></SignedIn>);
  return router;
};

let stored: CV;

beforeEach(async () => {
  localStorage.clear();
  await guestStore.createCV('El del navegador');
  stored = { ...readGuestCV()!, id: 'cv-9', title: 'El de la cuenta' };
  vi.spyOn(apiClient, 'listCVs').mockResolvedValue({ cvs: [stored] });
  vi.spyOn(apiClient, 'checkHealth').mockRejectedValue(new Error('unused'));
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.clear();
});

describe('account without premium', () => {
  it('works with the CV of the browser, and only lets the stored ones be taken out', async () => {
    openAs(EXPIRED, '/cvs');
    expect(await screen.findByRole('button', { name: 'Descargar copia de El de la cuenta' })).toBeInTheDocument();
    expect(screen.getByText(/30 de enero de 2027/)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'El del navegador' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Pasarlo a mi cuenta' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Duplicar' })).not.toBeInTheDocument();

    vi.stubGlobal('confirm', () => true);
    const remove = vi.spyOn(apiClient, 'deleteCV').mockResolvedValue({ success: true, id: 'cv-9' });
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar El de la cuenta' }));
    await waitFor(() => expect(screen.queryByText('El de la cuenta')).not.toBeInTheDocument());
    expect(remove).toHaveBeenCalledWith('cv-9');
    expect(readGuestCV()?.title).toBe('El del navegador');
  });

  it('puts the photo inside the copy, which then opens in the browser', async () => {
    stored = { ...stored, personalInfo: { ...stored.personalInfo, fullName: 'Ana', photoUrl: '/api/photos/1.jpg' } };
    vi.spyOn(apiClient, 'getCV').mockResolvedValue({ cv: stored });
    const photo = new Blob(['photo'], { type: 'image/jpeg' });
    const load = vi.fn().mockResolvedValueOnce({ ok: false, status: 500 }).mockResolvedValue({ ok: true, blob: () => Promise.resolve(photo) });
    vi.stubGlobal('fetch', load);
    const files: Blob[] = [];
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: (file: Blob) => { files.push(file); return 'blob:x'; }, revokeObjectURL: vi.fn() }));
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);

    openAs(EXPIRED, '/cvs');
    const button = await screen.findByRole('button', { name: 'Descargar copia de El de la cuenta' });
    fireEvent.click(button);
    // A copy without the photo must not look complete
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(files).toHaveLength(0);

    fireEvent.click(button);
    await waitFor(() => expect(files).toHaveLength(1));
    const copy = await readCopy(new File(files, 'cv.json'));
    expect(copy?.personalInfo).toMatchObject({ fullName: 'Ana', photoUrl: 'data:image/jpeg;base64,cGhvdG8=' });
  });

  it('opens only the CV of the browser, and with premium only the ones of the account', async () => {
    const visit = async (plan: Plan, path: string): Promise<string> => {
      const router = openAs(plan, path);
      await waitFor(() => expect(router.state.initialized).toBe(true));
      const { pathname } = router.state.location;
      cleanup();
      return pathname;
    };
    expect(await visit(EXPIRED, '/cvs/local')).toBe('/cvs/local');
    expect(await visit(EXPIRED, '/cvs/cv-9')).toBe('/cvs');
    expect(await visit(LIFETIME, '/cvs/cv-9')).toBe('/cvs/cv-9');
    expect(await visit(LIFETIME, '/cvs/local')).toBe('/cvs');
  });

  it('offers no more CVs to a premium account that has six', async () => {
    const cvs = (count: number) => ({ cvs: Array.from({ length: count }, (_, i) => ({ ...stored, id: `cv-${i}` })) });
    const list = vi.spyOn(apiClient, 'listCVs').mockResolvedValue(cvs(5));
    openAs(LIFETIME, '/cvs');
    expect(await screen.findByText('Tienes 5 de 6 CVs.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Crear Nuevo CV' })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Duplicar' })).toHaveLength(5);
    cleanup();
    list.mockResolvedValue(cvs(6));
    openAs(LIFETIME, '/cvs');
    expect(await screen.findByText('Tienes 6 de 6 CVs. Elimina uno para crear otro.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Crear Nuevo CV|Duplicar/ })).not.toBeInTheDocument();
  });

  it('can still be deleted by its owner', async () => {
    openAs(NO_PREMIUM, '/profile');
    expect(await screen.findByText(/aún no tiene premium/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Eliminar mi cuenta' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Comprar premium' })).toHaveAttribute('href', '/premium');
  });
});

describe('getting an account', () => {
  const open = (path: string) => render(<AuthProvider><RouterProvider router={createRouter(path)} /></AuthProvider>);

  it('is not offered while premium is not for sale', async () => {
    vi.spyOn(apiClient, 'getProducts').mockResolvedValue({ ...products, isAvailable: false });
    open('/register');
    expect(await screen.findByText(/estará a la venta pronto/)).toBeInTheDocument();
    expect(screen.queryByLabelText('Correo Electrónico')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ir a mi CV' })).toBeInTheDocument();
  });

  it('leads to buying premium', async () => {
    vi.spyOn(apiClient, 'getProducts').mockResolvedValue(products);
    vi.spyOn(apiClient, 'register').mockResolvedValue({ user: { id: 'u', email: 'a@example.com', plan: NO_PREMIUM }, token: 't' });
    open('/register');
    fireEvent.change(await screen.findByLabelText('Correo Electrónico'), { target: { value: 'a@example.com' } });
    fireEvent.change(screen.getByLabelText(/^Contraseña/), { target: { value: 'Password123!' } });
    fireEvent.change(screen.getByLabelText('Confirmar Contraseña'), { target: { value: 'Password123!' } });
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button', { name: 'Crear Cuenta' }));
    expect(await screen.findByText('Página de premium')).toBeInTheDocument();
  });
});
