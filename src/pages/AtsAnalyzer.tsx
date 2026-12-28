import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type ReactElement,
} from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faFileArrowUp,
  faGaugeHigh,
  faPenToSquare,
  faSpinner,
} from '@fortawesome/free-solid-svg-icons';
import AtsReportView from '../components/AtsReportView';
import { analyzeResume } from '../ats/analyze';
import { ACCEPTED_FILES, ResumeFileError, readResumeFile } from '../ats/fileReader';
import { parseJobPosting } from '../ats/jobPosting';
import { resumeFromCV } from '../ats/resumeDocument';
import type { JobPosting, ResumeDocument } from '../ats/types';
import { useCVStore } from '../context/useCVStore';
import { ApiError } from '../services/api/client';
import type { CVHeader } from '../services/api/types';
import '../styles/AtsAnalyzer.scss';

type Source = 'account' | 'file';

interface OfferDraft {
  title: string;
  text: string;
  keywords: string;
}

interface Analysis {
  resume: ResumeDocument;
  job: JobPosting | null;
  cvId: string | null;
}

const EMPTY_OFFER: OfferDraft = { title: '', text: '', keywords: '' };
const OFFER_STORAGE_KEY = 'cvmaker_ats_offer';

/** Keeps the offer while the user goes to the editor and comes back. */
function loadOffer(): OfferDraft {
  try {
    const stored: unknown = JSON.parse(sessionStorage.getItem(OFFER_STORAGE_KEY) ?? 'null');
    if (typeof stored !== 'object' || stored === null) return EMPTY_OFFER;
    const read = (key: string): string => {
      const value = (stored as Record<string, unknown>)[key];
      return typeof value === 'string' ? value : '';
    };
    return { title: read('title'), text: read('text'), keywords: read('keywords') };
  } catch {
    return EMPTY_OFFER;
  }
}

export default function AtsAnalyzer(): ReactElement {
  const [searchParams] = useSearchParams();
  const { store } = useCVStore();
  const requestedId = searchParams.get('cv') ?? '';

  const [cvs, setCvs] = useState<CVHeader[]>([]);
  const [isLoadingCvs, setIsLoadingCvs] = useState<boolean>(true);
  const [source, setSource] = useState<Source>('account');
  const [selectedId, setSelectedId] = useState<string>(requestedId);
  const [file, setFile] = useState<File | null>(null);
  const [offer, setOffer] = useState<OfferDraft>(loadOffer);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [ignored, setIgnored] = useState<ReadonlySet<string>>(new Set());
  const resultRef = useRef<HTMLElement>(null);

  useEffect(() => {
    let isMounted = true;

    async function loadCvs(): Promise<void> {
      try {
        const res = await store.listCVs();
        if (!isMounted) return;
        setCvs(res.cvs);
        setSelectedId((current) =>
          res.cvs.some((cv) => cv.id === current) ? current : (res.cvs[0]?.id ?? ''),
        );
        if (res.cvs.length === 0) setSource('file');
      } catch (err) {
        if (isMounted) {
          setErrorMessage(err instanceof ApiError ? err.message : 'Error al cargar currículums');
        }
      } finally {
        if (isMounted) setIsLoadingCvs(false);
      }
    }

    void loadCvs();
    return () => {
      isMounted = false;
    };
  }, [store]);

  useEffect(() => {
    try {
      sessionStorage.setItem(OFFER_STORAGE_KEY, JSON.stringify(offer));
    } catch {
      // Storage can be blocked or full; the draft just does not persist.
    }
  }, [offer]);

  useEffect(() => {
    if (analysis) resultRef.current?.focus();
  }, [analysis]);

  const report = useMemo(
    () => (analysis ? analyzeResume(analysis.resume, analysis.job, ignored) : null),
    [analysis, ignored],
  );

  const canAnalyze = source === 'account' ? selectedId !== '' : file !== null;
  const hasOffer = Object.values(offer).some((value: string) => value.trim() !== '');

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>): void => {
    setFile(event.target.files?.[0] ?? null);
    setErrorMessage(null);
  };

  const handleSubmit = async (event: FormEvent): Promise<void> => {
    event.preventDefault();
    if (!canAnalyze) return;
    setIsAnalyzing(true);
    setErrorMessage(null);

    try {
      let resume: ResumeDocument;
      if (source === 'file' && file) {
        resume = await readResumeFile(file);
      } else {
        const res = await store.getCV(selectedId);
        resume = resumeFromCV(res.cv);
      }
      const job = hasOffer
        ? parseJobPosting({
            text: offer.text,
            title: offer.title,
            extraKeywords: offer.keywords.split(/[,;\n]/),
          })
        : null;
      setIgnored(new Set());
      setAnalysis({ resume, job, cvId: source === 'account' ? selectedId : null });
    } catch (err) {
      setAnalysis(null);
      setErrorMessage(
        err instanceof ApiError || err instanceof ResumeFileError
          ? err.message
          : 'No se pudo analizar el CV. Inténtalo de nuevo.',
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="ats-page">
      <header className="ats-intro">
        <h2>Análisis ATS</h2>
        <p>
          Compara tu CV con una oferta como lo haría un filtro de selección y descubre qué mejorar.
        </p>
      </header>

      <form className="ats-form" onSubmit={(event) => { void handleSubmit(event); }}>
        <fieldset className="ats-card">
          <legend>1. Elige el CV</legend>
          <div className="ats-source">
            <label>
              <input
                type="radio"
                name="ats-source"
                checked={source === 'account'}
                onChange={() => setSource('account')}
              />
              <span>Uno de mis CVs</span>
            </label>
            <label>
              <input
                type="radio"
                name="ats-source"
                checked={source === 'file'}
                onChange={() => setSource('file')}
              />
              <span>Cargar un archivo</span>
            </label>
          </div>

          {source === 'account' ? (
            <div className="form-group">
              <label htmlFor="ats-cv">CV guardado</label>
              {!isLoadingCvs && cvs.length === 0 ? (
                <p className="ats-hint">
                  Aún no tienes CVs guardados. <Link to="/cvs">Crea uno</Link> o carga un archivo.
                </p>
              ) : (
                <select
                  id="ats-cv"
                  value={selectedId}
                  onChange={(event) => setSelectedId(event.target.value)}
                  disabled={isLoadingCvs}
                >
                  {isLoadingCvs && <option value={selectedId}>Cargando...</option>}
                  {cvs.map((cv) => (
                    <option key={cv.id} value={cv.id}>{cv.title}</option>
                  ))}
                </select>
              )}
            </div>
          ) : (
            <div className="form-group">
              <label htmlFor="ats-file">
                <FontAwesomeIcon icon={faFileArrowUp} aria-hidden="true" /> Archivo PDF, DOCX o TXT (máx. 5 MB)
              </label>
              <input id="ats-file" type="file" accept={ACCEPTED_FILES} onChange={handleFileChange} />
              <p className="ats-hint">El archivo se analiza en tu navegador. No se sube ni se guarda.</p>
            </div>
          )}
        </fieldset>

        <fieldset className="ats-card">
          <legend>2. Añade la oferta</legend>
          <div className="form-group">
            <label htmlFor="ats-offer">Texto de la oferta</label>
            <textarea
              id="ats-offer"
              rows={9}
              value={offer.text}
              onChange={(event) => setOffer({ ...offer, text: event.target.value })}
              placeholder="Pega aquí la descripción completa, con sus requisitos."
            />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="ats-title">Cargo (opcional)</label>
              <input
                id="ats-title"
                type="text"
                value={offer.title}
                onChange={(event) => setOffer({ ...offer, title: event.target.value })}
                placeholder="Ej. Analista de datos"
              />
            </div>
            <div className="form-group">
              <label htmlFor="ats-keywords">Palabras clave obligatorias (opcional)</label>
              <input
                id="ats-keywords"
                type="text"
                value={offer.keywords}
                onChange={(event) => setOffer({ ...offer, keywords: event.target.value })}
                placeholder="Ej. SQL, Power BI, Scrum"
              />
            </div>
          </div>
          <p className="ats-hint">
            Sin oferta solo se revisan la lectura y el contenido del CV, no las palabras clave.
          </p>
        </fieldset>

        {errorMessage && <div className="status-banner error" role="alert">{errorMessage}</div>}

        <button type="submit" className="btn-primary" disabled={!canAnalyze || isAnalyzing}>
          <FontAwesomeIcon icon={isAnalyzing ? faSpinner : faGaugeHigh} spin={isAnalyzing} />
          <span>{isAnalyzing ? 'Analizando...' : 'Analizar CV'}</span>
        </button>
      </form>

      {report && analysis && (
        <section ref={resultRef} tabIndex={-1} className="ats-result" aria-label="Resultado del análisis">
          <div className="ats-result-header">
            <h3>{analysis.resume.name}</h3>
            {analysis.cvId && (
              <Link to={`/cvs/${analysis.cvId}`} className="btn-secondary">
                <FontAwesomeIcon icon={faPenToSquare} aria-hidden="true" />
                <span>Editar este CV</span>
              </Link>
            )}
          </div>
          <AtsReportView
            report={report}
            offerWithoutKeywords={analysis.job !== null && analysis.job.keywords.length === 0}
            ignoredCount={ignored.size}
            onIgnoreKeyword={(label) => setIgnored((current) => new Set(current).add(label))}
            onRestoreKeywords={() => setIgnored(new Set())}
          />
        </section>
      )}
    </div>
  );
}
