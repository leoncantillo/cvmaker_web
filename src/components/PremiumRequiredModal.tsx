import { useEffect, useId, type ReactElement } from 'react';
import { Link } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faXmark } from '@fortawesome/free-solid-svg-icons';
import { useAuth } from '../context/useAuth';
import '../styles/ShareModal.scss';

/** Sharing needs the CV on the server, which is part of premium. */
export default function PremiumRequiredModal({ onClose }: { onClose: () => void }): ReactElement {
  const id = useId();
  const { isAuthenticated } = useAuth();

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
          <h3 id={id}>El enlace personal es de premium</h3>
          <button type="button" className="btn-secondary btn-sm" aria-label="Cerrar" onClick={onClose}>
            <FontAwesomeIcon icon={faXmark} />
          </button>
        </div>
        <div className="template-modal-body share-body">
          <p>
            Con premium, tu CV se guarda en tu cuenta y tienes un enlace para enviarlo como página web. El CV que ya
            hiciste se pasa a ella, sin escribirlo de nuevo. Descargarlo en PDF no exige cuenta.
          </p>
        </div>
        <div className="share-actions">
          {!isAuthenticated && <Link to="/login" className="button btn-secondary">Ya tengo premium</Link>}
          <Link to="/premium" className="btn-primary">Ver premium</Link>
        </div>
      </div>
    </div>
  );
}
