import { useEffect, useState, type ReactElement } from 'react';
import { Link } from 'react-router-dom';
import { DAYS_WITHOUT_PREMIUM, formatDate, getDeletionDate } from '../config/plans';
import { apiClient } from '../services/api/client';
import type { CVHeader, Plan } from '../services/api/types';
import { downloadAccountCopy } from '../services/cvCopy';
import { readError } from '../services/readError';
import '../styles/Dashboard.scss';

/** For someone signed in whose premium ended or was never bought: their stored CVs can only be taken out. */
export default function NoPremiumNotice({ plan }: { plan: Plan }): ReactElement {
  const [cvs, setCvs] = useState<CVHeader[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const deletionDate = getDeletionDate(plan);

  useEffect(() => {
    let isCurrent = true;
    apiClient.listCVs().then(
      (res) => { if (isCurrent) setCvs(res.cvs); },
      (err: unknown) => { if (isCurrent) setError(readError(err)); },
    );
    return () => { isCurrent = false; };
  }, []);

  const run = async (id: string, action: () => Promise<void>): Promise<void> => {
    setBusyId(id);
    setError(null);
    try {
      await action();
    } catch (err) {
      setError(readError(err));
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = ({ id, title }: CVHeader): void => {
    if (!confirm(`¿Seguro que deseas eliminar "${title}"? Esta acción no se puede deshacer.`)) return;
    void run(id, async () => {
      await apiClient.deleteCV(id);
      setCvs((current) => current.filter((cv) => cv.id !== id));
    });
  };

  return (
    <section className="guest-notice" aria-label="Tu cuenta no tiene premium">
      <p>
        {deletionDate ? (
          <>
            <strong>Tu premium terminó.</strong> Tus enlaces ya no funcionan. El {formatDate(deletionDate)} se
            borrarán tu cuenta y todo lo que guarda, si no lo renuevas antes.
          </>
        ) : (
          <>
            <strong>Tu cuenta aún no tiene premium.</strong> Con premium guardas tus CVs en ella y tienes un enlace
            personal. Una cuenta sin premium se borra a los {DAYS_WITHOUT_PREMIUM} días.
          </>
        )}
      </p>
      {cvs.length > 0 && (
        <>
          <p>Estos CVs siguen en tu cuenta. Puedes descargar una copia y abrirla en este navegador para editarla.</p>
          <ul className="stored-cvs">
            {cvs.map((cv) => (
              <li key={cv.id}>
                <span>{cv.title}</span>
                <button
                  type="button"
                  className="btn-secondary btn-sm"
                  aria-label={`Descargar copia de ${cv.title}`}
                  disabled={busyId !== null}
                  onClick={() => { void run(cv.id, () => downloadAccountCopy(cv.id)); }}
                >
                  {busyId === cv.id ? 'Un momento...' : 'Descargar copia'}
                </button>
                <button
                  type="button"
                  className="btn-secondary btn-sm"
                  aria-label={`Eliminar ${cv.title}`}
                  disabled={busyId !== null}
                  onClick={() => handleDelete(cv)}
                >
                  Eliminar
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      {error && <p role="alert">{error}</p>}
      <div className="guest-notice-actions">
        <Link to="/premium" className="btn-primary btn-sm">{deletionDate ? 'Renovar premium' : 'Comprar premium'}</Link>
      </div>
    </section>
  );
}
