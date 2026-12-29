import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ProtectedRoute } from '../src/components/ProtectedRoute';
import SlowServerNotice from '../src/components/SlowServerNotice';
import { AuthProvider } from '../src/context/AuthContext';
import Login from '../src/pages/Login';
import { apiClient, ApiError } from '../src/services/api/client';
import { NO_PREMIUM } from './plans';
import TestRouter from './TestRouter';

const wait = (ms: number): Promise<void> => act(async () => { await vi.advanceTimersByTimeAsync(ms); });

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe('a server that takes long to answer', () => {
  it('explains the wait only while something is being waited for', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('fetch', vi.fn(() => new Promise((resolve) => {
      setTimeout(() => resolve(new Response('{}')), 20_000);
    })));
    render(<SlowServerNotice />);
    const notice = /se está activando/;

    void apiClient.checkHealth();
    await wait(5000);
    expect(screen.queryByText(notice)).not.toBeInTheDocument();

    void apiClient.getProducts();
    await wait(3000);
    expect(screen.queryByText(notice)).not.toBeInTheDocument();
    await wait(2000);
    expect(screen.getByText(notice)).toBeInTheDocument();
    await wait(16_000);
    expect(screen.queryByText(notice)).not.toBeInTheDocument();
  });

  it('wakes the server when the sign in page opens', () => {
    const health = vi.spyOn(apiClient, 'checkHealth').mockRejectedValue(new Error('asleep'));
    render(<AuthProvider><TestRouter><Login /></TestRouter></AuthProvider>);
    expect(health).toHaveBeenCalledOnce();
  });

  it('keeps the session and lets the person try again', async () => {
    localStorage.setItem('cvmaker_token', 'token');
    vi.spyOn(apiClient, 'getMe')
      .mockRejectedValueOnce(new ApiError('NETWORK_ERROR', 'Sin conexión', 0))
      .mockResolvedValueOnce({ user: { id: 'u', email: 'a@example.com', plan: NO_PREMIUM } });
    render(
      <AuthProvider>
        <TestRouter><ProtectedRoute allowGuest><p>Mis datos</p></ProtectedRoute></TestRouter>
      </AuthProvider>,
    );

    expect(await screen.findByText(/Tu sesión sigue abierta/)).toBeInTheDocument();
    expect(screen.queryByText('Mis datos')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByText('Mis datos')).toBeInTheDocument();
    expect(localStorage.getItem('cvmaker_token')).toBe('token');
  });
});
