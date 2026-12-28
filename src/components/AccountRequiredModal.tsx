import { useEffect, useId, type ReactElement } from 'react';
import { Link } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faXmark } from '@fortawesome/free-solid-svg-icons';
import '../styles/ShareModal.scss';

/** Sharing needs the CV on the server, so it needs an account. */
export default function AccountRequiredModal({ onClose }: { onClose: () => void }): ReactElement {
  const id = useId();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div
      className="template-modal-backdrop no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby={id}
      onClick={onClose}
    >
      <div className="template-modal share-modal" onClick={(e) => e.stopPropagation()}>
        <div className="template-modal-header">
          <h3 id={id}>Crea una cuenta gratis para compartir</h3>
          <button type="button" className="btn-secondary btn-sm" aria-label="Cerrar" onClick={onClose}>
            <FontAwesomeIcon icon={faXmark} />
          </button>
        </div>
        <div className="template-modal-body share-body">
          <p>
            Tu CV está solo en este navegador. Para tener un enlace que puedas enviar, pásalo a una cuenta
            gratis. No tendrás que escribirlo de nuevo.
          </p>
        </div>
        <div className="share-actions">
          <Link to="/login" className="button btn-secondary">Ya tengo cuenta</Link>
          <Link to="/register" className="btn-primary">Crear cuenta gratis</Link>
        </div>
      </div>
    </div>
  );
}
