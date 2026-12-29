import { useId, useState, type FormEvent, type ReactElement } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import { apiClient } from '../services/api/client';
import { readError } from '../services/readError';
import { setUnsavedMessage } from '../services/unsavedChanges';
import '../styles/DeleteAccount.scss';

export default function DeleteAccount(): ReactElement {
  const id = useId();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const close = (): void => {
    setIsOpen(false);
    setPassword('');
    setError(null);
  };

  const handleSubmit = async (e: FormEvent): Promise<void> => {
    e.preventDefault();
    setError(null);
    setIsDeleting(true);
    try {
      await apiClient.deleteAccount(password);
    } catch (err) {
      setError(readError(err));
      setIsDeleting(false);
      return;
    }
    // There is no longer a profile where unsaved changes could be saved
    setUnsavedMessage(null);
    // Shown before signing out, or the profile would open the sign in page without the message
    await navigate('/login', { replace: true, flushSync: true, state: { isAccountDeleted: true } });
    logout();
  };

  return (
    <section className="delete-account" aria-labelledby={`${id}-title`}>
      <h3 id={`${id}-title`}>Eliminar mi cuenta</h3>
      {!isOpen ? (
        <button type="button" className="btn-secondary" onClick={() => setIsOpen(true)}>Eliminar mi cuenta</button>
      ) : (
        <form onSubmit={(e) => { void handleSubmit(e); }}>
          <p>
            Se borrarán para siempre tu perfil, tus fotos y los CVs de tu cuenta. Los enlaces que compartiste dejarán de
            funcionar.{user?.plan.isPremium && <strong> También perderás tu premium.</strong>}
          </p>
          <div className="form-group">
            <label htmlFor={`${id}-password`}>Escribe tu contraseña para confirmar</label>
            <input
              id={`${id}-password`}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoFocus
              autoComplete="current-password"
            />
          </div>
          {error && <p className="status-banner error" role="alert">{error}</p>}
          <div className="delete-account-actions">
            <button type="button" className="btn-secondary" disabled={isDeleting} onClick={close}>Cancelar</button>
            <button type="submit" className="btn-danger" disabled={isDeleting}>
              {isDeleting ? 'Eliminando...' : 'Eliminar para siempre'}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
