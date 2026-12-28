import { useCallback, useEffect, useId, useRef, useState, type ReactElement } from 'react';
import { Link } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCheck, faFilePdf, faPlay, faShareNodes, faXmark } from '@fortawesome/free-solid-svg-icons';
import LegalConsent from './LegalConsent';
import { formatPrice } from '../config/plans';
import { useProducts } from '../context/useProducts';
import { showRewardedAd, type AdResult } from '../services/ads';
import { apiClient } from '../services/api/client';
import type { PdfDownload } from '../services/api/types';
import { startCheckout } from '../services/checkout';
import { getGuestCode } from '../services/guestCode';
import { readError } from '../services/readError';
import '../styles/DownloadModal.scss';

interface DownloadModalProps {
  /** undefined for the CV of someone without an account */
  cvId: string | undefined;
  /** Opens the PDF, which stays available for these seconds. */
  onReady: (seconds: number) => void;
  onShare: () => void;
  onClose: () => void;
}

const SLOW_LOAD_MS = 4000;

const AD_MESSAGES: Record<Exclude<AdResult, 'viewed'>, string> = {
  dismissed: 'El anuncio se cerró antes de terminar, así que no cuenta. Puedes verlo de nuevo.',
  unavailable: 'Ahora no hay anuncios disponibles. Tu avance queda guardado 24 horas: inténtalo en unos minutos.',
  blocked:
    'Parece que un bloqueador impide cargar el anuncio. Desactívalo para esta página, normalmente desde su icono junto a la barra de direcciones, y pulsa el botón otra vez.',
};

export default function DownloadModal({ cvId, onReady, onShare, onClose }: DownloadModalProps): ReactElement {
  const id = useId();
  const guestCode = cvId === undefined ? getGuestCode() : undefined;
  const [download, setDownload] = useState<PdfDownload | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(true);
  const [isSlow, setIsSlow] = useState(false);
  const { products } = useProducts();
  const [hasAccepted, setHasAccepted] = useState(false);
  const onReadyRef = useRef(onReady);

  useEffect(() => {
    onReadyRef.current = onReady;
  }, [onReady]);

  const load = useCallback(async (isCurrent: () => boolean): Promise<void> => {
    try {
      const { download: state } = await apiClient.openDownload({ cvId, guestCode });
      if (!isCurrent()) return;
      // Nothing left to do here: no ads are needed, or they were already watched
      if (state.openSeconds > 0) onReadyRef.current(state.openSeconds);
      else setDownload(state);
    } catch (err) {
      if (isCurrent()) setMessage(readError(err));
    } finally {
      if (isCurrent()) setIsBusy(false);
    }
  }, [cvId, guestCode]);

  useEffect(() => {
    let isCurrent = true;
    const slowTimer = setTimeout(() => setIsSlow(true), SLOW_LOAD_MS);
    void load(() => isCurrent).finally(() => clearTimeout(slowTimer));
    return () => {
      isCurrent = false;
      clearTimeout(slowTimer);
    };
  }, [load]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleRetry = (): void => {
    setMessage(null);
    setIsBusy(true);
    void load(() => true);
  };

  const handleWatch = async (downloadId: string): Promise<void> => {
    setMessage(null);
    setIsBusy(true);
    try {
      const result = await showRewardedAd();
      if (result === 'viewed') setDownload((await apiClient.countAd(downloadId, guestCode)).download);
      else setMessage(AD_MESSAGES[result]);
    } catch (err) {
      setMessage(readError(err));
    } finally {
      setIsBusy(false);
    }
  };

  const handlePay = async (): Promise<void> => {
    setMessage(null);
    setIsBusy(true);
    try {
      await startCheckout({ product: 'download', cvId, guestCode });
    } catch (err) {
      setMessage(readError(err));
      setIsBusy(false);
    }
  };

  const total = download?.adsRequired ?? 0;
  const viewed = download?.adsViewed ?? 0;
  const isReady = download !== null && download.openSeconds > 0;

  return (
    <div
      className="template-modal-backdrop no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby={`${id}-title`}
      onClick={onClose}
    >
      <div className="template-modal download-modal" onClick={(e) => e.stopPropagation()}>
        <div className="template-modal-header">
          <h3 id={`${id}-title`}>Descargar en PDF</h3>
          <button type="button" className="btn-secondary btn-sm" aria-label="Cerrar" onClick={onClose}>
            <FontAwesomeIcon icon={faXmark} />
          </button>
        </div>

        <div className="template-modal-body download-body">
          {download === null && isBusy && (
            <p role="status">
              Preparando tu descarga...
              {isSlow && ' El servidor se está activando. Puede tardar cerca de un minuto.'}
            </p>
          )}

          {download !== null && (
            <>
              <p className="download-intro">
                {isReady
                  ? '¡Listo! Tu CV ya se puede guardar en PDF.'
                  : `${total === 1 ? 'Es solo 1 anuncio corto' : `Son solo ${total} anuncios cortos`} y tendrás tu CV en PDF, listo para enviar.`}
              </p>
              <ol className="download-steps" aria-label={`${viewed} de ${total} anuncios vistos`}>
                {Array.from({ length: total }, (_, i) => (
                  <li key={i} className={i < viewed ? 'is-done' : ''}>
                    {i < viewed ? <FontAwesomeIcon icon={faCheck} /> : i + 1}
                  </li>
                ))}
              </ol>
            </>
          )}

          <div role="status">{message && <p className="status-banner warning">{message}</p>}</div>

          {download === null && !isBusy && (
            <button type="button" className="btn-primary" onClick={handleRetry}>Reintentar</button>
          )}
          {isReady && (
            <>
              <button type="button" className="btn-primary" onClick={() => onReady(download.openSeconds)}>
                <FontAwesomeIcon icon={faFilePdf} />
                <span>Abrir mi PDF</span>
              </button>
              <p className="form-hint">Si cierras la ventana de impresión, puedes volver a abrirla durante 10 minutos.</p>
            </>
          )}
          {download?.id && !isReady && (
            <button
              type="button"
              className="btn-primary"
              disabled={isBusy}
              onClick={() => { if (download.id) void handleWatch(download.id); }}
            >
              <FontAwesomeIcon icon={faPlay} />
              <span>{isBusy ? 'Cargando anuncio...' : `Ver anuncio ${viewed + 1} de ${total}`}</span>
            </button>
          )}
        </div>

        {!isReady && (
          <div className="download-alternative">
            <p>¿Prefieres no ver anuncios? Compartir tu CV con un enlace es gratis.</p>
            {download !== null && products?.isAvailable && (
              <>
                <LegalConsent isAccepted={hasAccepted} onChange={setHasAccepted} />
                <button type="button" className="btn-secondary btn-sm" disabled={isBusy || !hasAccepted} onClick={() => { void handlePay(); }}>
                  Pagar esta descarga: {formatPrice(products.prices.download)}
                </button>
                <Link to="/premium" className="button btn-secondary btn-sm">Ver premium</Link>
              </>
            )}
            <button type="button" className="btn-secondary btn-sm" onClick={onShare}>
              <FontAwesomeIcon icon={faShareNodes} />
              <span>Compartir con un enlace</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
