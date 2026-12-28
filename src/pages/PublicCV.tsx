import { useEffect, useState, type CSSProperties, type ReactElement } from 'react';
import { useParams } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowUpRightFromSquare, faEnvelope, faLocationDot, faPhone } from '@fortawesome/free-solid-svg-icons';
import RichText from '../components/RichText';
import {
  buildAccentVariables,
  getDefaultAccent,
  needsDarkText,
  normalizeCustomization,
  toReadableAccent,
} from '../config/cv_design';
import { normalizeCVDesign } from '../config/cv_templates';
import { formatPeriod } from '../config/dates';
import { readLanguage } from '../config/languages';
import { toWebUrl } from '../config/links';
import { resolvePhotoUrl } from '../config/photos';
import { apiClient, ApiError } from '../services/api/client';
import type { GenericSectionItem, PublicCV } from '../services/api/types';
import '../styles/PublicCV.scss';

type PublicSection = PublicCV['sections'][number];

/** The free server sleeps when idle and takes up to a minute to answer. */
const SLOW_LOAD_MS = 4000;

function ExternalLink({ url, children }: { url: string; children: string }): ReactElement {
  return (
    <a className="public-link" href={url} target="_blank" rel="noreferrer">
      {children}<FontAwesomeIcon icon={faArrowUpRightFromSquare} aria-hidden="true" />
    </a>
  );
}

function TimelineItem({ item }: { item: GenericSectionItem }): ReactElement {
  const period = formatPeriod(item);
  const organization = item.company || item.institution;

  return (
    <li className="public-entry">
      {period && <p className="public-period">{period}</p>}
      <h3>{item.role || item.degree}</h3>
      {organization && <p className="public-organization">{organization}</p>}
      {item.location && <p className="public-city">{item.location}</p>}
      {item.description && <RichText className="public-text" value={item.description} />}
    </li>
  );
}

function CardItem({ item, type }: { item: GenericSectionItem; type: string }): ReactElement {
  const projectUrl = type === 'projects' ? toWebUrl(item.url) : null;
  const credentialUrl = type === 'certifications' ? toWebUrl(item.credentialUrl) : null;
  const detail = [item.issuer || item.relationship, item.company, item.date || item.issueDate, item.contact]
    .filter(Boolean)
    .join(' · ');

  return (
    <li className="public-card">
      <h3>{item.name || item.title}</h3>
      {detail && <p className="public-place">{detail}</p>}
      {item.description && <RichText className="public-text" value={item.description} />}
      {projectUrl && <ExternalLink url={projectUrl}>Ver proyecto</ExternalLink>}
      {credentialUrl && <ExternalLink url={credentialUrl}>Ver certificado</ExternalLink>}
    </li>
  );
}

function SectionContent({ section }: { section: PublicSection }): ReactElement {
  const items = section.items ?? [];

  switch (section.type) {
    case 'summary':
    case 'custom':
      return <RichText className="public-text" value={section.content ?? ''} />;
    case 'experience':
    case 'education':
      return <ol className="public-timeline">{items.map((item, i) => <TimelineItem key={i} item={item} />)}</ol>;
    case 'skills':
      return <ul className="public-chips">{items.map((item, i) => <li key={i}>{item.name}</li>)}</ul>;
    case 'languages':
      return (
        <ul className="public-languages">
          {items.map((item, i) => {
            const { language, proficiency } = readLanguage(item);
            return <li key={i}><strong>{language}</strong> {proficiency}</li>;
          })}
        </ul>
      );
    default:
      return (
        <ul className="public-cards">
          {items.map((item, i) => <CardItem key={i} item={item} type={section.type} />)}
        </ul>
      );
  }
}

function hasContent(section: PublicSection): boolean {
  return Boolean(section.content?.trim()) || (section.items?.length ?? 0) > 0;
}

function LandingPage({ cv }: { cv: PublicCV }): ReactElement {
  const { fullName, headline, location, email, phone, links = [] } = cv.personalInfo;
  const { accentColor } = normalizeCustomization(cv.design);
  const accent = accentColor ?? getDefaultAccent(normalizeCVDesign(cv.template, undefined).template);
  const photo = resolvePhotoUrl(cv.personalInfo.photoUrl);

  const style = {
    ...buildAccentVariables(toReadableAccent(accent)),
    '--hero-bg': accent,
  } as CSSProperties;

  return (
    <div className="public-cv" style={style}>
      <header className={`public-hero ${needsDarkText(accent) ? 'public-hero--light' : ''}`}>
        <div className="public-hero-inner">
          <div>
            <h1>{fullName || 'Currículum'}</h1>
            {headline && <p className="public-headline">{headline}</p>}
            {location && (
              <p className="public-location">
                <FontAwesomeIcon icon={faLocationDot} aria-hidden="true" /> {location}
              </p>
            )}
            <div className="public-contact">
              {email && (
                <a className="public-cta" href={`mailto:${email}`}>
                  <FontAwesomeIcon icon={faEnvelope} aria-hidden="true" /> Escríbeme
                </a>
              )}
              {phone && (
                <a href={`tel:${phone.replace(/\s+/g, '')}`}>
                  <FontAwesomeIcon icon={faPhone} aria-hidden="true" /> {phone}
                </a>
              )}
              {links.map((link, i) => {
                const url = toWebUrl(link.url);
                return url && (
                  <a key={i} href={url} target="_blank" rel="noreferrer">{link.label || link.url}</a>
                );
              })}
            </div>
          </div>
          {photo && <img src={photo} alt={fullName ? `Foto de ${fullName}` : 'Foto'} />}
        </div>
      </header>

      <main className="public-main">
        {cv.sections.filter(hasContent).map((section) => (
          <section key={section.id} className={`public-section public-section--${section.type}`}>
            <h2>{section.title}</h2>
            <SectionContent section={section} />
          </section>
        ))}
      </main>

      <footer className="public-footer">
        {email && <p>¿Hablamos? <a href={`mailto:${email}`}>{email}</a></p>}
        <a href="#/">Creado con CVmaker</a>
      </footer>
    </div>
  );
}

export default function PublicCVPage(): ReactElement {
  const { slug = '' } = useParams<{ slug: string }>();
  const [cv, setCV] = useState<PublicCV | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSlow, setIsSlow] = useState(false);

  useEffect(() => {
    let isMounted = true;
    setCV(null);
    setError(null);
    const slowTimer = setTimeout(() => setIsSlow(true), SLOW_LOAD_MS);

    apiClient
      .getPublicCV(slug)
      .then((res) => {
        if (isMounted) setCV(res.cv);
      })
      .catch((err: unknown) => {
        if (!isMounted) return;
        setError(
          err instanceof ApiError && err.status === 404
            ? 'Este currículum no está disponible.'
            : 'No se pudo cargar la página. Inténtalo de nuevo en un momento.',
        );
      })
      .finally(() => clearTimeout(slowTimer));

    return () => {
      isMounted = false;
      clearTimeout(slowTimer);
    };
  }, [slug]);

  const fullName = cv?.personalInfo.fullName;
  useEffect(() => {
    if (!fullName) return;
    const previousTitle = document.title;
    document.title = fullName;
    return () => {
      document.title = previousTitle;
    };
  }, [fullName]);

  if (cv) return <LandingPage cv={cv} />;

  return (
    <main className="public-status" role="status">
      <p>{error ?? 'Cargando currículum...'}</p>
      {!error && isSlow && <p>El servidor se está activando. Puede tardar cerca de un minuto.</p>}
      {error && <a href="#/">Ir a CVmaker</a>}
    </main>
  );
}
