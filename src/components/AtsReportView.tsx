import { useState, type ReactElement } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faCircleCheck,
  faCircleExclamation,
  faCircleXmark,
  faXmark,
} from '@fortawesome/free-solid-svg-icons';
import type { AtsReport, CheckStatus, KeywordResult, KeywordStatus } from '../ats/types';

interface AtsReportViewProps {
  report: AtsReport;
  offerWithoutKeywords: boolean;
  ignoredCount: number;
  onIgnoreKeyword: (label: string) => void;
  onRestoreKeywords: () => void;
}

const VISIBLE_SUGGESTIONS = 6;

const LEVEL_LABELS = { high: 'Alta', medium: 'Media', low: 'Baja' } as const;
const PRIORITY_LABELS = { high: 'Prioridad alta', medium: 'Prioridad media', low: 'Prioridad baja' } as const;
const CHECK_ICONS = { pass: faCircleCheck, warn: faCircleExclamation, fail: faCircleXmark } as const;
const CHECK_LABELS: Record<CheckStatus, string> = { pass: 'Correcto', warn: 'Mejorable', fail: 'Falla' };

const KEYWORD_GROUPS: { status: KeywordStatus; label: string }[] = [
  { status: 'missing', label: 'Faltan' },
  { status: 'synonym', label: 'Con otro nombre' },
  { status: 'list-only', label: 'Solo en la lista de habilidades' },
  { status: 'found', label: 'Encontradas' },
];

function levelOf(score: number): 'high' | 'medium' | 'low' {
  return score >= 75 ? 'high' : score >= 50 ? 'medium' : 'low';
}

function Bar({ value, label }: { value: number; label: string }): ReactElement {
  const rounded = Math.round(value);
  return (
    <div
      className={`ats-bar level-${levelOf(rounded)}`}
      role="meter"
      aria-label={label}
      aria-valuenow={rounded}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <span style={{ width: `${rounded}%` }} />
    </div>
  );
}

function formatGain(gain: number): string {
  return gain < 1 ? 'menos de 1 punto' : `hasta +${Math.round(gain)} ${Math.round(gain) === 1 ? 'punto' : 'puntos'}`;
}

export default function AtsReportView({
  report,
  offerWithoutKeywords,
  ignoredCount,
  onIgnoreKeyword,
  onRestoreKeywords,
}: AtsReportViewProps): ReactElement {
  const [showAll, setShowAll] = useState<boolean>(false);
  const suggestions = showAll ? report.suggestions : report.suggestions.slice(0, VISIBLE_SUGGESTIONS);
  const checkedCategories = report.categories.filter((category) => category.checks.length > 0);

  const renderKeyword = (keyword: KeywordResult): ReactElement => (
    <li key={keyword.label} className={`ats-keyword ${keyword.status}`}>
      <span>{keyword.offerTerms[0] ?? keyword.label}</span>
      {keyword.importance === 'required' && <small>requisito</small>}
      {keyword.importance === 'preferred' && <small>deseable</small>}
      <button
        type="button"
        onClick={() => onIgnoreKeyword(keyword.label)}
        aria-label={`Ignorar ${keyword.label}`}
        title="No es relevante: quitar del cálculo"
      >
        <FontAwesomeIcon icon={faXmark} aria-hidden="true" />
      </button>
    </li>
  );

  return (
    <>
      <div className="ats-card ats-score">
        <div className="ats-score-head">
          <span className="ats-score-title">
            {report.targeted ? 'Compatibilidad con la oferta' : 'Preparación general para ATS'}
          </span>
          <span className="ats-score-value">
            <strong>{report.score}%</strong> {LEVEL_LABELS[report.level]}
          </span>
        </div>
        <Bar value={report.score} label="Puntuación ATS" />
        {report.cap && (
          <p className="ats-cap" role="note">
            <strong>Puntuación limitada a {report.cap.max}%.</strong> {report.cap.reason}{' '}
            Las demás mejoras no subirán el porcentaje hasta resolverlo.
          </p>
        )}
        {!report.targeted && (
          <p className="ats-cap" role="note">
            Pega una oferta para comprobar palabras clave, cargo y requisitos.
          </p>
        )}
        <ul className="ats-categories">
          {report.categories.map((category) => (
            <li key={category.id}>
              <span>{category.label}</span>
              <Bar value={category.score} label={category.label} />
              <span className="ats-category-value">{Math.round(category.score)}%</span>
            </li>
          ))}
        </ul>
        <p className="ats-hint">
          Es una estimación propia, no la probabilidad de ser seleccionado. Cada empresa configura su
          sistema de forma distinta y muchas descartan por preguntas del formulario, no por el CV.
        </p>
      </div>

      <div className="ats-card">
        <h4>Qué mejorar</h4>
        {report.suggestions.length === 0 ? (
          <p>No hay mejoras pendientes en lo que este análisis puede medir.</p>
        ) : (
          <ol className="ats-suggestions">
            {suggestions.map((suggestion) => (
              <li key={suggestion.id} className={`priority-${suggestion.priority}`}>
                <div className="ats-suggestion-head">
                  <strong>{suggestion.title}</strong>
                  <span>{PRIORITY_LABELS[suggestion.priority]} ·{' '}
                    {suggestion.liftsCap ? 'quita el límite' : formatGain(suggestion.gain)}</span>
                </div>
                <p>{suggestion.detail}</p>
              </li>
            ))}
          </ol>
        )}
        {report.suggestions.length > VISIBLE_SUGGESTIONS && (
          <button type="button" className="btn-secondary" onClick={() => setShowAll(!showAll)}>
            {showAll ? 'Ver menos' : `Ver las ${report.suggestions.length} sugerencias`}
          </button>
        )}
      </div>

      {(report.keywords.length > 0 || ignoredCount > 0) && (
        <div className="ats-card">
          <h4>Palabras clave de la oferta</h4>
          <p className="ats-hint">Quita con la X las que no sean un filtro real y el porcentaje se recalcula.</p>
          {KEYWORD_GROUPS.map(({ status, label }) => {
            const group = report.keywords.filter((keyword) => keyword.status === status);
            return group.length === 0 ? null : (
              <div key={status} className="ats-keyword-group">
                <h5>{label} ({group.length})</h5>
                <ul>{group.map(renderKeyword)}</ul>
              </div>
            );
          })}
          {ignoredCount > 0 && (
            <button type="button" className="btn-secondary" onClick={onRestoreKeywords}>
              Restaurar {ignoredCount} {ignoredCount === 1 ? 'ignorada' : 'ignoradas'}
            </button>
          )}
        </div>
      )}

      {offerWithoutKeywords && (
        <div className="ats-card">
          <p>
            No se reconocieron palabras clave en la oferta. Pega el texto completo o escríbelas en
            «Palabras clave obligatorias».
          </p>
        </div>
      )}

      {!report.targeted && report.detectedSkills.length > 0 && (
        <div className="ats-card">
          <h4>Habilidades que se reconocen en tu CV</h4>
          <p>{report.detectedSkills.join(', ')}</p>
        </div>
      )}

      <div className="ats-card">
        <h4>Comprobaciones</h4>
        {checkedCategories.map((category) => (
          <div key={category.id} className="ats-check-group">
            <h5>{category.label}</h5>
            <ul>
              {category.checks.map((item) => (
                <li key={item.id} className={`ats-check ${item.status}`}>
                  <FontAwesomeIcon icon={CHECK_ICONS[item.status]} title={CHECK_LABELS[item.status]} />
                  <span><strong>{item.label}.</strong> {item.detail}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </>
  );
}
