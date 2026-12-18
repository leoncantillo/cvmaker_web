import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import App from '../src/App';

afterEach(() => {
  window.location.hash = '';
});

describe('App', () => {
  it('renders the home route with the template repertoire and filters', () => {
    window.location.hash = '#/';

    render(<App />);

    expect(
      screen.getByRole('heading', { name: 'Repertorio de Plantillas' }),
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
