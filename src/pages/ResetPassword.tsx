import { useState, type FormEvent, type ReactElement } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import { apiClient } from '../services/api/client';
import { readError } from '../services/readError';

const MIN_PASSWORD_LENGTH = 8;

export default function ResetPassword(): ReactElement {
  const [params] = useSearchParams();
  const { logout } = useAuth();
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDone, setIsDone] = useState(false);

  const handleSubmit = async (e: FormEvent): Promise<void> => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      await apiClient.resetPassword(params.get('token') ?? '', password);
      // The change closes every open session, this one included
      logout();
      setIsDone(true);
    } catch (err) {
      setError(readError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="auth-card">
      <h2>Elige una contraseña nueva</h2>
      {isDone ? (
        <>
          <p role="status">Tu contraseña cambió. Cerramos las sesiones que estaban abiertas.</p>
          <Link to="/login" className="button btn-primary">Iniciar sesión</Link>
        </>
      ) : (
        <>
          {error && <div className="error-banner" role="alert">{error}</div>}
          <form onSubmit={(e) => { void handleSubmit(e); }} className="auth-form">
            <div className="form-group">
              <label htmlFor="new-password">Contraseña nueva (mínimo {MIN_PASSWORD_LENGTH} caracteres)</label>
              <input
                id="new-password"
                type="password"
                value={password}
                minLength={MIN_PASSWORD_LENGTH}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="new-password"
              />
            </div>
            <button type="submit" disabled={isSubmitting} className="btn-primary">
              {isSubmitting ? 'Guardando...' : 'Cambiar contraseña'}
            </button>
          </form>
          <p className="auth-switch"><Link to="/recuperar">Pedir otro enlace</Link></p>
        </>
      )}
    </div>
  );
}
