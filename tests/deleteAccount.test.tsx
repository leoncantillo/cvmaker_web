import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import DeleteAccount from '../src/components/DeleteAccount';
import { ProtectedRoute } from '../src/components/ProtectedRoute';
import { AuthProvider } from '../src/context/AuthContext';
import Login from '../src/pages/Login';
import { apiClient, ApiError } from '../src/services/api/client';
import { NO_PREMIUM } from './plans';

beforeEach(() => {
  localStorage.setItem('cvmaker_token', 'token');
  vi.spyOn(apiClient, 'getMe').mockResolvedValue({ user: { id: 'u', email: 'a@example.com', plan: NO_PREMIUM } });
  vi.spyOn(apiClient, 'checkHealth').mockRejectedValue(new Error('unused'));
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  localStorage.clear();
});

async function openForm(): Promise<void> {
  const router = createMemoryRouter([
    { path: '/', element: <ProtectedRoute><DeleteAccount /></ProtectedRoute> },
    { path: '/login', element: <Login /> },
  ]);
  render(<AuthProvider><RouterProvider router={router} /></AuthProvider>);
  fireEvent.click(await screen.findByRole('button', { name: 'Eliminar mi cuenta' }));
  fireEvent.change(screen.getByLabelText(/contraseña/), { target: { value: 'Password123!' } });
}

describe('deleting the account from the profile', () => {
  it('deletes it with the password, signs out and confirms it', async () => {
    const remove = vi.spyOn(apiClient, 'deleteAccount').mockResolvedValue({ success: true });
    await openForm();
    expect(screen.getByText(/dejarán de\s+funcionar/)).toBeInTheDocument();
    expect(remove).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Eliminar para siempre' }));
    expect(await screen.findByText('Tu cuenta y tus datos se eliminaron.')).toBeInTheDocument();
    expect(remove).toHaveBeenCalledWith('Password123!');
    await waitFor(() => expect(localStorage.getItem('cvmaker_token')).toBeNull());
  });

  it('keeps the account and the session when the password is wrong', async () => {
    vi.spyOn(apiClient, 'deleteAccount').mockRejectedValue(
      new ApiError('FORBIDDEN', 'La contraseña no es correcta.', 403),
    );
    await openForm();
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar para siempre' }));
    expect(await screen.findByText('La contraseña no es correcta.')).toBeInTheDocument();
    expect(localStorage.getItem('cvmaker_token')).toBe('token');
  });
});
