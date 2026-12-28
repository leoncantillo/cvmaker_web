import { useEffect, useId, useRef, useState, type FormEvent, type ReactElement } from 'react';
import { Link } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowUpRightFromSquare, faCopy, faXmark } from '@fortawesome/free-solid-svg-icons';
import { publicPageUrl, readPublication } from '../config/publication';
import { hasPageAds } from '../config/ads';
import { FREE_ACCOUNT_DAYS } from '../config/plans';
import { useAuth } from '../context/useAuth';
import { apiClient, ApiError } from '../services/api/client';
import type { CVPublication } from '../services/api/types';
import '../styles/ShareModal.scss';

interface ShareModalProps {
  cvId: string;
  publication: CVPublication;
  onChange: (publication: CVPublication) => void;
  onClose: () => void;
}

const OPTIONS = [
  { field: 'showEmail', label: 'Mostrar mi correo' },
  { field: 'showPhone', label: 'Mostrar mi teléfono' },
  { field: 'showReferences', label: 'Mostrar mis referencias y sus datos de contacto' },
] as const;

export default function ShareModal({ cvId, publication, onChange, onClose }: ShareModalProps): ReactElement {
  const id = useId();
  const { user } = useAuth();
  const linkRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState(publication);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const save = async (isPublic: boolean): Promise<void> => {
    setIsSaving(true);
    setMessage(null);
    try {
      const { cv } = await apiClient.updatePublication(cvId, { ...form, slug: form.slug ?? '', isPublic });
      const saved = readPublication(cv);
      setForm(saved);
      onChange(saved);
      setMessage({
        type: 'success',
        text: isPublic ? 'Tu página está publicada.' : 'Tu página ya no se puede ver.',
      });
    } catch (err) {
      setMessage({ type: 'error', text: err instanceof ApiError ? err.message : 'No se pudo guardar.' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleSubmit = (e: FormEvent): void => {
    e.preventDefault();
    void save(true);
  };

  const handleCopy = async (url: string): Promise<void> => {
    try {
      await navigator.clipboard.writeText(url);
      setMessage({ type: 'success', text: 'Enlace copiado.' });
    } catch {
      // Without clipboard permission the link is left selected to copy it by hand
      linkRef.current?.select();
      setMessage({ type: 'error', text: 'No se pudo copiar. El enlace quedó seleccionado para copiarlo.' });
    }
  };

  const url = publication.isPublic && publication.slug ? publicPageUrl(publication.slug) : null;

  return (
    <div
      className="template-modal-backdrop no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby={`${id}-title`}
      onClick={onClose}
    >
      <form className="template-modal share-modal" onClick={(e) => e.stopPropagation()} onSubmit={handleSubmit}>
        <div className="template-modal-header">
          <h3 id={`${id}-title`}>Compartir como página web</h3>
          <button type="button" className="btn-secondary btn-sm" aria-label="Cerrar" onClick={onClose}>
            <FontAwesomeIcon icon={faXmark} />
          </button>
        </div>

        <div className="template-modal-body share-body">
          {url ? (
            <div className="form-group">
              <label htmlFor={`${id}-link`}>Tu enlace</label>
              <div className="share-link">
                <input id={`${id}-link`} ref={linkRef} type="text" readOnly value={url} />
                <button type="button" className="btn-secondary" onClick={() => { void handleCopy(url); }}>
                  <FontAwesomeIcon icon={faCopy} />
                  <span>Copiar</span>
                </button>
                <a className="button btn-secondary" href={url} target="_blank" rel="noreferrer">
                  <FontAwesomeIcon icon={faArrowUpRightFromSquare} />
                  <span>Ver</span>
                </a>
              </div>
            </div>
          ) : (
            <p>
              Publica este CV para compartirlo con un enlace. Cualquiera que tenga el enlace podrá verlo, y los
              cambios que hagas después aparecerán en la página.
            </p>
          )}

          {user?.plan.isPremium && <div className="form-group">
            <label htmlFor={`${id}-slug`}>Final del enlace</label>
            <input
              id={`${id}-slug`}
              type="text"
              maxLength={60}
              autoComplete="off"
              placeholder="Se crea con tu nombre si lo dejas vacío"
              value={form.slug ?? ''}
              aria-describedby={`${id}-slug-hint`}
              onChange={(e) => setForm({ ...form, slug: e.target.value })}
            />
            <small id={`${id}-slug-hint`} className="form-hint">
              {url ? 'Si lo cambias, el enlace anterior dejará de funcionar.' : 'Por ejemplo: ana-ruiz'}
            </small>
          </div>}

          <fieldset className="share-options">
            <legend>Datos visibles</legend>
            {OPTIONS.map(({ field, label }) => (
              <label key={field}>
                <input
                  type="checkbox"
                  checked={form[field]}
                  onChange={(e) => setForm({ ...form, [field]: e.target.checked })}
                />
                <span>{label}</span>
              </label>
            ))}
            <small className="form-hint">Las secciones ocultas del CV tampoco aparecen en la página.</small>
          </fieldset>

          {user && !user.plan.isPremium && (
            <p>
              Con la cuenta gratis, tu página y tu CV se borran tras {FREE_ACCOUNT_DAYS} días sin que entres ni
              reciban visitas.{hasPageAds && ' La página puede mostrar anuncios.'} Con{' '}
              <Link to="/premium">premium</Link> eliges el final del enlace, por ejemplo tu nombre, y nunca hay anuncios.
            </p>
          )}

          <div role="status">
            {message && <p className={`status-banner ${message.type}`}>{message.text}</p>}
          </div>
        </div>

        <div className="share-actions">
          {publication.isPublic && (
            <button type="button" className="btn-secondary" disabled={isSaving} onClick={() => { void save(false); }}>
              Dejar de publicar
            </button>
          )}
          <button type="submit" className="btn-primary" disabled={isSaving}>
            {isSaving ? 'Guardando...' : publication.isPublic ? 'Guardar cambios' : 'Publicar'}
          </button>
        </div>
      </form>
    </div>
  );
}
