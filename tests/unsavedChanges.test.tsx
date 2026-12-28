import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createMemoryRouter, Link, Outlet, RouterProvider } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../src/context/AuthContext';
import CVEditor from '../src/pages/CVEditor';
import ProfilePage from '../src/pages/Profile';
import { apiClient } from '../src/services/api/client';
import type { CV, Profile } from '../src/services/api/types';

const PROFILE: Profile = {
  id: 'p-1', userId: 'u-1', fullName: 'Ana', headline: null, phone: null, location: null,
  bio: null, photoUrl: null, links: [], educations: [],
};

const CV_DATA: CV = {
  id: 'cv-1', userId: 'u-1', title: 'Mi CV', template: 'classic', layout: 'single',
  personalInfo: { fullName: 'Ana', email: 'ana@test.com' }, sections: [], createdAt: '', updatedAt: '',
};

function renderAt(path: string): void {
  const router = createMemoryRouter(
    [{
      element: <><Link to="/otra">Otra página</Link><Outlet /></>,
      children: [
        { path: '/profile', element: <ProfilePage /> },
        { path: '/cvs/:id', element: <CVEditor /> },
        { path: '/otra', element: <p>Destino</p> },
      ],
    }],
    { initialEntries: [path] },
  );
  render(<AuthProvider><RouterProvider router={router} /></AuthProvider>);
}

function unloadIsBlocked(): boolean {
  return !window.dispatchEvent(new Event('beforeunload', { cancelable: true }));
}

const confirmMock = vi.fn<(message?: string) => boolean>();

beforeEach(() => {
  vi.stubGlobal('confirm', confirmMock);
  vi.spyOn(apiClient, 'getProfile').mockResolvedValue({ profile: PROFILE });
  vi.spyOn(apiClient, 'getCV').mockResolvedValue({ cv: CV_DATA });
});

afterEach(() => {
  cleanup();
  confirmMock.mockReset();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

async function typeEducation(): Promise<void> {
  fireEvent.click(await screen.findByRole('button', { name: /^Educación/ }));
  fireEvent.click(screen.getByRole('button', { name: 'Añadir Educación' }));
  fireEvent.change(screen.getByPlaceholderText('Universidad o instituto'), { target: { value: 'EDA' } });
}

vi.setConfig({ testTimeout: 15_000 });

describe('unsaved profile changes', () => {
  it('leaves without asking when nothing changed', async () => {
    renderAt('/profile');
    await screen.findByDisplayValue('Ana');
    expect(unloadIsBlocked()).toBe(false);
    fireEvent.click(screen.getByText('Otra página'));
    expect(await screen.findByText('Destino')).toBeInTheDocument();
    expect(confirmMock).not.toHaveBeenCalled();
  });

  it('keeps the data between tabs and when the user decides to stay', async () => {
    confirmMock.mockReturnValue(false);
    renderAt('/profile');
    await typeEducation();
    expect(unloadIsBlocked()).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: /^Experiencia/ }));
    expect(screen.getByText(/Tienes cambios sin guardar/)).toBeInTheDocument();
    expect(confirmMock).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: /^Educación/ }));

    fireEvent.click(screen.getByText('Otra página'));
    await waitFor(() => expect(confirmMock).toHaveBeenCalledTimes(1));
    expect(screen.getByDisplayValue('EDA')).toBeInTheDocument();
  });

  it('leaves once the user accepts losing the data', async () => {
    confirmMock.mockReturnValue(true);
    renderAt('/profile');
    await typeEducation();
    fireEvent.click(screen.getByText('Otra página'));
    expect(await screen.findByText('Destino')).toBeInTheDocument();
    expect(confirmMock).toHaveBeenCalledTimes(1);
    expect(unloadIsBlocked()).toBe(false);
  });

  it('stops warning after saving', async () => {
    vi.spyOn(apiClient, 'updateProfile').mockResolvedValue({ profile: PROFILE });
    renderAt('/profile');
    await typeEducation();
    fireEvent.click(screen.getByRole('button', { name: 'Guardar Todo' }));
    expect(await screen.findByText('Perfil actualizado exitosamente.')).toBeInTheDocument();
    expect(screen.queryByText(/Tienes cambios sin guardar/)).not.toBeInTheDocument();
    expect(unloadIsBlocked()).toBe(false);
  });
});

describe('unsaved CV changes', () => {
  it('saves at once when leaving before the automatic save', async () => {
    const save = vi.spyOn(apiClient, 'updateCV').mockResolvedValue({ cv: CV_DATA });
    renderAt('/cvs/cv-1');
    fireEvent.change(await screen.findByDisplayValue('Mi CV'), { target: { value: 'CV nuevo' } });
    expect(save).not.toHaveBeenCalled();
    expect(unloadIsBlocked()).toBe(true);
    fireEvent.click(screen.getByText('Otra página'));
    await waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    expect(save).toHaveBeenCalledWith('cv-1', expect.objectContaining({ title: 'CV nuevo' }));
  });

  it('does not save when nothing changed or a change is undone', async () => {
    const save = vi.spyOn(apiClient, 'updateCV').mockResolvedValue({ cv: CV_DATA });
    renderAt('/cvs/cv-1');
    const title = await screen.findByDisplayValue('Mi CV');
    fireEvent.change(title, { target: { value: 'Otro' } });
    fireEvent.change(title, { target: { value: 'Mi CV' } });
    expect(unloadIsBlocked()).toBe(false);
    fireEvent.click(screen.getByText('Otra página'));
    await screen.findByText('Destino');
    expect(save).not.toHaveBeenCalled();
  });

  it('asks before leaving when saving failed', async () => {
    confirmMock.mockReturnValue(false);
    const save = vi.spyOn(apiClient, 'updateCV').mockRejectedValue(new Error('sin conexión'));
    renderAt('/cvs/cv-1');
    fireEvent.change(await screen.findByDisplayValue('Mi CV'), { target: { value: 'CV nuevo' } });
    await waitFor(() => expect(save).toHaveBeenCalled(), { timeout: 5000 });
    await waitFor(() => expect(unloadIsBlocked()).toBe(true));
    fireEvent.click(screen.getByText('Otra página'));
    await waitFor(() => expect(confirmMock).toHaveBeenCalled());
    expect(screen.queryByText('Destino')).not.toBeInTheDocument();
  });
});
