import { useId, useState, type ReactElement } from 'react';
import { apiClient, ApiError } from '../services/api/client';
import type { CVHeader } from '../services/api/types';
import { deleteGuestCV, readGuestCV } from '../services/guestCv';

interface ImportGuestCVProps {
  /** CVs already in the account */
  cvs: CVHeader[];
  /** Whether the plan allows one more; otherwise the person chooses which one to keep. */
  canCreate: boolean;
  onImported: (title: string) => void;
}

/** Offers to move to the account the CV made in this browser before having one. */
export default function ImportGuestCV({ cvs, canCreate, onImported }: ImportGuestCVProps): ReactElement | null {
  const [cv, setCv] = useState(readGuestCV);
  const [isImporting, setIsImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState('');
  const selectId = useId();

  if (!cv) return null;

  const replaced = canCreate ? undefined : (cvs.find(({ id }) => id === selectedId) ?? cvs[0]);

  const handleImport = async (): Promise<void> => {
    if (replaced && !confirm(`Se borrará «${replaced.title}» de tu cuenta y quedará «${cv.title}» en su lugar. ¿Quieres continuar?`)) {
      return;
    }
    setIsImporting(true);
    setError(null);
    try {
      const { title, template, layout, design, personalInfo, sections } = cv;
      await apiClient.importCV({ title, template, layout, design, personalInfo, sections }, replaced?.id);
      // Only now is it safe to delete it here, unless another tab changed it meanwhile
      const current = readGuestCV();
      if (current?.updatedAt === cv.updatedAt) deleteGuestCV();
      setCv(readGuestCV());
      onImported(title);
    } catch (err) {
      setError(
        err instanceof ApiError && err.status > 0
          ? err.message
          : 'No se pudo pasar el CV a tu cuenta. Sigue guardado en este navegador.',
      );
    } finally {
      setIsImporting(false);
    }
  };

  const handleDelete = (): void => {
    if (!confirm(`¿Borrar «${cv.title}» de este navegador? Esta acción no se puede deshacer.`)) return;
    deleteGuestCV();
    setCv(null);
  };

  return (
    <section className="guest-notice" aria-label="CV guardado en este navegador">
      <p>
        <strong>Tienes un CV en este navegador: «{cv.title}».</strong>{' '}
        {replaced
          ? `Tu cuenta gratis guarda un CV y ya tiene «${replaced.title}». Elige cuál conservar.`
          : 'Pásalo a tu cuenta para no perderlo y poder compartirlo.'}
      </p>
      {replaced && cvs.length > 1 && (
        <div className="form-group">
          <label htmlFor={selectId}>CV de la cuenta que se reemplaza</label>
          <select id={selectId} value={replaced.id} onChange={(e) => setSelectedId(e.target.value)}>
            {cvs.map(({ id, title }) => <option key={id} value={id}>{title}</option>)}
          </select>
        </div>
      )}
      {error && <p role="alert">{error}</p>}
      <div className="guest-notice-actions">
        <button type="button" className="btn-primary btn-sm" disabled={isImporting} onClick={() => { void handleImport(); }}>
          {isImporting ? 'Pasando...' : replaced ? 'Conservar el de este navegador' : 'Pasarlo a mi cuenta'}
        </button>
        <button type="button" className="btn-secondary btn-sm" disabled={isImporting} onClick={handleDelete}>
          {replaced ? 'Conservar el de mi cuenta' : 'Borrarlo de este navegador'}
        </button>
      </div>
    </section>
  );
}
