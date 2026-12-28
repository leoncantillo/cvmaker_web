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
import { groupSkills } from '../config/skills';
import { toWebUrl } from '../config/links';
import { resolvePhotoUrl } from '../config/photos';
import PublicAds from '../components/PublicAds';
import { hasPageAds } from '../config/ads';
import { useCopyProtection } from '../context/useCopyProtection';
import { apiClient, ApiError } from '../services/api/client';
import type { GenericSectionItem, PublicContact, PublicCV } from '../services/api/types';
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

function CardItem({ item, type, contact }: { item: GenericSectionItem; type: string; contact?: string | undefined }): ReactElement {
  const projectUrl = type === 'projects' ? toWebUrl(item.url) : null;
  const credentialUrl = type === 'certifications' ? toWebUrl(item.credentialUrl) : null;
  const detail = [item.issuer || item.relationship, item.company, item.date || item.issueDate, contact]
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

function SectionContent({ section, contact }: { section: PublicSection; contact: PublicContact | null }): ReactElement {
  const items = section.items ?? [];

  switch (section.type) {
    case 'summary':
    case 'custom':
      return <RichText className="public-text" value={section.content ?? ''} />;
    case 'experience':
    case 'education':
      return <ol className="public-timeline">{items.map((item, i) => <TimelineItem key={i} item={item} />)}</ol>;
    case 'skills':
      return (
        <div className="public-skills">
          {groupSkills(items).map(({ category, skills }) => (
            <ul key={category} className={`public-chips is-${category}`}>
              {skills.map((skill, i) => <li key={i}>{skill.name}</li>)}
            </ul>
          ))}
        </div>
      );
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
          {items.map((item, i) => (
            <CardItem
              key={i}
              item={item}
              type={section.type}
              contact={
                section.type === 'references'
                  ? contact?.references.find(({ name }) => name === item.name?.trim())?.contact
                  : undefined
              }
            />
          ))}
        </ul>
      );
  }
}

function hasContent(section: PublicSection): boolean {
  return Boolean(section.content?.trim()) || (section.items?.length ?? 0) > 0;
}

function LandingPage({ cv, slug }: { cv: PublicCV; slug: string }): ReactElement {
  useCopyProtection();
  const { fullName, headline, location, links = [] } = cv.personalInfo;
  const [contact, setContact] = useState<PublicContact | null>(null);
  const [contactStatus, setContactStatus] = useState<'idle' | 'loading' | 'error'>('idle');
  const { email, phone } = contact ?? {};
  const hasAds = cv.showAds && hasPageAds;

  const showContact = async (): Promise<void> => {
    setContactStatus('loading');
    try {
      setContact((await apiClient.getPublicContact(slug)).contact);
      setContactStatus('idle');
    } catch {
      setContactStatus('error');
    }
  };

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
              {cv.hasContact && !contact && (
                <button
                  type="button"
                  className="public-cta"
                  disabled={contactStatus === 'loading'}
                  onClick={() => { void showContact(); }}
                >
                  <FontAwesomeIcon icon={faEnvelope} aria-hidden="true" />{' '}
                  {contactStatus === 'loading' ? 'Cargando...' : 'Ver contacto'}
                </button>
              )}
              {email && (
                <a className="public-cta" href={`mailto:${email}`}>
                  <FontAwesomeIcon icon={faEnvelope} aria-hidden="true" /> {email}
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
            {contactStatus === 'error' && (
              <p className="public-contact-error" role="alert">
                No se pudo cargar el contacto. Inténtalo de nuevo en unos minutos.
              </p>
            )}
          </div>
          {photo && <img src={photo} alt={fullName ? `Foto de ${fullName}` : 'Foto'} />}
        </div>
      </header>

      <div className={hasAds ? 'public-content public-content--ads' : 'public-content'}>
        <main className="public-main">
          {cv.sections.filter(hasContent).map((section) => (
            <section key={section.id} className={`public-section public-section--${section.type}`}>
              <h2>{section.title}</h2>
              <SectionContent section={section} contact={contact} />
            </section>
          ))}
        </main>
        {hasAds && <PublicAds />}
      </div>

      <footer className="public-footer">
        <a href="#/">Creado con CVmaker</a>
        <a href="privacidad.html">Privacidad</a>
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

  if (cv) return <LandingPage key={slug} cv={cv} slug={slug} />;

  return (
    <main className="public-status" role="status">
      <p>{error ?? 'Cargando currículum...'}</p>
      {!error && isSlow && <p>El servidor se está activando. Puede tardar cerca de un minuto.</p>}
      {error && <a href="#/">Ir a CVmaker</a>}
    </main>
  );
}
