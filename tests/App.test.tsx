import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from '../src/App';

afterEach(() => {
  window.location.hash = '';
});

vi.setConfig({ testTimeout: 15_000 });

describe('App', () => {
  it('renders the home route with the template repertoire and filters', async () => {
    window.location.hash = '#/';

    render(<App />);

    expect(
      await screen.findByRole('heading', { name: 'Repertorio de Plantillas' }, { timeout: 5000 }),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Clásico' })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Minimalista' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Moderno' })).toBeInTheDocument();
    expect(window.location.hash).toBe('#/');

    const searchInput = screen.getByLabelText('Buscar plantilla');
    fireEvent.change(searchInput, { target: { value: 'Minimalista' } });
    expect(
      screen.getByRole('heading', { name: 'Minimalista' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: 'Clásico' }),
    ).not.toBeInTheDocument();
  });
});
