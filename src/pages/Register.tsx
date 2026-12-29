import { useState, type FormEvent, type ReactElement } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import LegalConsent from '../components/LegalConsent';
import { DAYS_WITHOUT_PREMIUM } from '../config/plans';
import { useAuth } from '../context/useAuth';
import { useProducts } from '../context/useProducts';
import { ApiError } from '../services/api/client';

export default function Register(): ReactElement {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [hasAccepted, setHasAccepted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { register } = useAuth();
  const { products, hasFailed } = useProducts();
  const navigate = useNavigate();

  const handleSubmit = async (e: FormEvent): Promise<void> => {
    e.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError('La contraseña debe tener al menos 8 caracteres.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Las contraseñas no coinciden.');
      return;
    }

    setIsSubmitting(true);

    try {
      await register(email, password);
      void navigate('/premium');
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Ocurrió un error inesperado al registrar la cuenta.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // The API refuses new accounts while premium is not for sale
  if (!hasFailed && !products?.isAvailable) {
    return (
      <div className="auth-card">
        <h2>Crear Cuenta</h2>
        {products === null ? (
          <p role="status">Cargando...</p>
        ) : (
          <>
            <p>
              Las cuentas son para premium, que estará a la venta pronto. Mientras tanto, puedes crear tu CV y
              descargarlo en PDF sin registrarte.
            </p>
            <Link to="/cvs" className="btn-primary">Ir a mi CV</Link>
          </>
        )}
        <p className="auth-switch">
          ¿Ya tienes cuenta? <Link to="/login">Inicia sesión aquí</Link>
        </p>
      </div>
    );
  }

  return (
    <div className="auth-card">
      <h2>Crear Cuenta</h2>
      {error && <div className="error-banner">{error}</div>}
      <form onSubmit={(e) => { void handleSubmit(e); }} className="auth-form">
        <div className="form-group">
          <label htmlFor="reg-email">Correo Electrónico</label>
          <input
            id="reg-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
          />
        </div>

        <div className="form-group">
          <label htmlFor="reg-password">Contraseña (mínimo 8 caracteres)</label>
          <input
            id="reg-password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="new-password"
          />
        </div>

        <div className="form-group">
          <label htmlFor="reg-confirm-password">Confirmar Contraseña</label>
          <input
            id="reg-confirm-password"
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
            autoComplete="new-password"
          />
        </div>

        <p className="auth-note">
          La cuenta es para usar premium, que eliges y pagas en el paso siguiente. Si no lo compras, se borra a los{' '}
          {DAYS_WITHOUT_PREMIUM} días. Para crear un CV y descargarlo no la necesitas.
        </p>

        <LegalConsent isAccepted={hasAccepted} onChange={setHasAccepted} />

        <button type="submit" disabled={isSubmitting} className="btn-primary">
          {isSubmitting ? 'Registrando...' : 'Crear Cuenta'}
        </button>
      </form>

      <p className="auth-switch">
        ¿Ya tienes cuenta? <Link to="/login">Inicia sesión aquí</Link>
      </p>
    </div>
  );
}
