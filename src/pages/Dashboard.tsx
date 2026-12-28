import { useCallback, useEffect, useState, type ChangeEvent, type ReactElement } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faPlus,
  faPenToSquare,
  faCopy,
  faTrashCan,
  faFileLines,
  faGaugeHigh,
  faSpinner,
} from '@fortawesome/free-solid-svg-icons';
import ImportGuestCV from '../components/ImportGuestCV';
import { canCreateCV, describePlan, FREE_ACCOUNT_DAYS, isAboutToExpire } from '../config/plans';
import { useAuth } from '../context/useAuth';
import { useCVStore } from '../context/useCVStore';
import { downloadCopy, readCopy } from '../services/cvCopy';
import { GUEST_CV_DAYS, readGuestCV, replaceGuestCV } from '../services/guestCv';
import { ApiError } from '../services/api/client';
import type { CVHeader } from '../services/api/types';
import { getLayoutLabel, getTemplateLabel } from '../config/cv_templates';
import '../styles/Dashboard.scss';

export default function Dashboard(): ReactElement {
  const [cvs, setCvs] = useState<CVHeader[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isCreating, setIsCreating] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const navigate = useNavigate();
  const { store, isGuest } = useCVStore();
  const { user } = useAuth();
  const canCreate = canCreateCV(user?.plan, cvs.length);

  const loadCvs = useCallback(async (): Promise<void> => {
    try {
      const res = await store.listCVs();
      setCvs(res.cvs);
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Error al cargar currículums',
      });
    } finally {
      setIsLoading(false);
    }
  }, [store]);

  useEffect(() => {
    void loadCvs();
  }, [loadCvs]);

  const handleCreateCV = async (): Promise<void> => {
    setIsCreating(true);
    setStatusMessage(null);

    try {
      const res = await store.createCV('Mi Currículum', true);
      void navigate(`/cvs/${res.cv.id}`);
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Error al crear CV',
      });
      setIsCreating(false);
    }
  };

  const handleDuplicateCV = async (id: string): Promise<void> => {
    try {
      const res = await store.duplicateCV(id);
      setStatusMessage({ type: 'success', text: `CV duplicado como "${res.cv.title}"` });
      void loadCvs();
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Error al duplicar CV',
      });
    }
  };

  const handleDeleteCV = async (id: string, title: string): Promise<void> => {
    if (!confirm(`¿Seguro que deseas eliminar "${title}"? Esta acción no se puede deshacer.`)) {
      return;
    }

    try {
      await store.deleteCV(id);
      setCvs((prev) => prev.filter((item) => item.id !== id));
      setStatusMessage({ type: 'success', text: 'CV eliminado correctamente.' });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Error al eliminar CV',
      });
    }
  };

  const handleOpenCopy = async (event: ChangeEvent<HTMLInputElement>): Promise<void> => {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;
    const content = await readCopy(file);
    input.value = '';

    if (!content) {
      setStatusMessage({ type: 'error', text: 'Ese archivo no es una copia de CVmaker.' });
      return;
    }
    if (readGuestCV() && !confirm('La copia reemplazará el CV que tienes en este navegador. ¿Quieres continuar?')) {
      return;
    }
    try {
      replaceGuestCV(content);
      setStatusMessage({ type: 'success', text: 'Copia abierta.' });
      void loadCvs();
    } catch (err) {
      setStatusMessage({ type: 'error', text: err instanceof ApiError ? err.message : 'No se pudo abrir la copia.' });
    }
  };

  const handleDownloadCopy = (): void => {
    const cv = readGuestCV();
    if (cv) downloadCopy(cv);
  };

  if (isLoading) {
    return (
      <div className="loading-banner">
        <FontAwesomeIcon icon={faSpinner} spin />
        <span>Cargando tus currículums...</span>
      </div>
    );
  }

  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <div>
          <h2>{isGuest ? 'Mi Currículum' : 'Mis Currículums'}</h2>
          <p className="subtitle">
            {isGuest && 'Créalo sin registrarte.'}
            {!isGuest && user?.plan.isPremium && 'Crea, edita y gestiona múltiples versiones de tu CV.'}
            {!isGuest && !user?.plan.isPremium &&
              `Tu cuenta gratis incluye un CV. Se borra tras ${FREE_ACCOUNT_DAYS} días sin entrar ni recibir visitas en su página.`}
          </p>
        </div>
        {canCreate && <button
          type="button"
          onClick={() => { void handleCreateCV(); }}
          disabled={isCreating}
          className="btn-primary btn-create-cv"
        >
          <FontAwesomeIcon icon={isCreating ? faSpinner : faPlus} spin={isCreating} />
          <span>{isCreating ? 'Creando CV...' : 'Crear Nuevo CV'}</span>
        </button>}
        {!canCreate && !isGuest && <Link to="/premium" className="button btn-secondary">Crear más CVs con premium</Link>}
      </div>

      {user && isAboutToExpire(user.plan) && (
        <p className="status-banner warning">
          {describePlan(user.plan)}. Después conservarás tus CVs, pero no podrás crear más.{' '}
          <Link to="/premium">Ampliar premium</Link>
        </p>
      )}

      {statusMessage && (
        <div className={`status-banner ${statusMessage.type}`}>
          {statusMessage.text}
        </div>
      )}

      {isGuest ? (
        <section className="guest-notice" aria-label="Dónde se guarda tu CV">
          <p>
            <strong>Tu CV se guarda solo en este navegador.</strong> Se borra tras {GUEST_CV_DAYS} días sin abrir
            CVmaker, o si borras los datos del navegador. En un equipo compartido, otras personas podrían verlo.
          </p>
          <div className="guest-notice-actions">
            {cvs.length > 0 && (
              <button type="button" className="btn-secondary btn-sm" onClick={handleDownloadCopy}>
                Descargar copia
              </button>
            )}
            <label className="button btn-secondary btn-sm">
              Abrir una copia
              <input
                type="file"
                className="visually-hidden"
                accept="application/json,.json"
                onChange={(e) => { void handleOpenCopy(e); }}
              />
            </label>
            <Link to="/register" className="button btn-secondary btn-sm">Guardarlo en una cuenta gratis</Link>
          </div>
        </section>
      ) : (
        <ImportGuestCV
          cvs={cvs}
          canCreate={canCreate}
          onImported={(title) => {
            setStatusMessage({ type: 'success', text: `«${title}» ya está en tu cuenta.` });
            void loadCvs();
          }}
        />
      )}

      {cvs.length === 0 ? (
        <div className="empty-state-card">
          <div className="empty-icon">
            <FontAwesomeIcon icon={faFileLines} />
          </div>
          <h3>Aún no has creado ningún currículum</h3>
          <p>
            Haz clic en <strong>Crear Nuevo CV</strong> para comenzar.
            {!isGuest && ' Importaremos automáticamente tus datos de perfil para que tu primer CV esté listo en segundos.'}
          </p>
          <button
            type="button"
            onClick={() => { void handleCreateCV(); }}
            disabled={isCreating}
            className="btn-primary"
          >
            <FontAwesomeIcon icon={faPlus} />
            <span>Comenzar Ahora</span>
          </button>
        </div>
      ) : (
        <div className="cv-grid">
          {cvs.map((item) => (
            <div key={item.id} className="cv-card">
              <div className="cv-card-body">
                <span className="cv-badge">
                  A4 • {getTemplateLabel(item.template)} · {getLayoutLabel(item.layout)}
                </span>
                {item.isPublic && item.slug && (
                  <a className="cv-public-link" href={`#/p/${item.slug}`} target="_blank" rel="noreferrer">
                    Publicado · Ver página
                  </a>
                )}
                <h3 className="cv-card-title">{item.title}</h3>
                <p className="cv-date">
                  Actualizado: {new Date(item.updatedAt).toLocaleDateString()} {new Date(item.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
              <div className="cv-card-actions">
                <button
                  type="button"
                  onClick={() => { void navigate(`/cvs/${item.id}`); }}
                  className="btn-primary btn-sm"
                >
                  <FontAwesomeIcon icon={faPenToSquare} />
                  <span>Editar y Vista Previa</span>
                </button>
                <button
                  type="button"
                  onClick={() => { void navigate(`/ats?cv=${item.id}`); }}
                  className="btn-secondary btn-sm"
                  title="Analizar compatibilidad ATS"
                >
                  <FontAwesomeIcon icon={faGaugeHigh} />
                  <span>Analizar ATS</span>
                </button>
                {canCreate && <button
                  type="button"
                  onClick={() => { void handleDuplicateCV(item.id); }}
                  className="btn-secondary btn-sm"
                  title="Duplicar CV"
                >
                  <FontAwesomeIcon icon={faCopy} />
                  <span>Duplicar</span>
                </button>}
                <button
                  type="button"
                  onClick={() => { void handleDeleteCV(item.id, item.title); }}
                  className="btn-danger-sm btn-icon-compact"
                  title="Eliminar CV"
                  aria-label="Eliminar CV"
                >
                  <FontAwesomeIcon icon={faTrashCan} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
