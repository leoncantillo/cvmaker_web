import { useState, type FormEvent, type ReactElement } from 'react';
import { Link } from 'react-router-dom';
import { apiClient } from '../services/api/client';
import { readError } from '../services/readError';

export default function ForgotPassword(): ReactElement {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSent, setIsSent] = useState(false);

  const handleSubmit = async (e: FormEvent): Promise<void> => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      await apiClient.requestPasswordReset(email);
      setIsSent(true);
    } catch (err) {
      setError(readError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="auth-card">
      <h2>Recuperar contraseña</h2>
      {isSent ? (
        <p role="status">
          Si <strong>{email}</strong> tiene una cuenta, recibirá un enlace para cambiar la contraseña. Caduca en una
          hora. Si no lo ves, revisa el correo no deseado.
        </p>
      ) : (
        <>
          {error && <div className="error-banner" role="alert">{error}</div>}
          <form onSubmit={(e) => { void handleSubmit(e); }} className="auth-form">
            <div className="form-group">
              <label htmlFor="forgot-email">Correo Electrónico</label>
              <input
                id="forgot-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
              />
            </div>
            <button type="submit" disabled={isSubmitting} className="btn-primary">
              {isSubmitting ? 'Enviando...' : 'Enviarme el enlace'}
            </button>
          </form>
        </>
      )}
      <p className="auth-switch"><Link to="/login">Volver a iniciar sesión</Link></p>
    </div>
  );
}
