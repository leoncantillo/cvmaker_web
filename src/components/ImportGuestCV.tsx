import { useState, type ReactElement } from 'react';
import { apiClient, ApiError } from '../services/api/client';
import { deleteGuestCV, readGuestCV } from '../services/guestCv';

/** Offers to move to the account the CV made in this browser before having premium. */
export default function ImportGuestCV({ onImported }: { onImported: (title: string) => void }): ReactElement | null {
  const [cv, setCv] = useState(readGuestCV);
  const [isImporting, setIsImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!cv) return null;

  const handleImport = async (): Promise<void> => {
    setIsImporting(true);
    setError(null);
    try {
      const { title, template, layout, design, personalInfo, sections } = cv;
      await apiClient.importCV({ title, template, layout, design, personalInfo, sections });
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
        Pásalo a tu cuenta para no perderlo y poder compartirlo.
      </p>
      {error && <p role="alert">{error}</p>}
      <div className="guest-notice-actions">
        <button type="button" className="btn-primary btn-sm" disabled={isImporting} onClick={() => { void handleImport(); }}>
          {isImporting ? 'Pasando...' : 'Pasarlo a mi cuenta'}
        </button>
        <button type="button" className="btn-secondary btn-sm" disabled={isImporting} onClick={handleDelete}>
          Borrarlo de este navegador
        </button>
      </div>
    </section>
  );
}
