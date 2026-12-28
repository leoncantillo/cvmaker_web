import type { CSSProperties, ReactElement } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faEnvelope,
  faGlobe,
  faLocationDot,
  faPhone,
} from '@fortawesome/free-solid-svg-icons';
import { env } from '../config/env';
import RichText from './RichText';
import { formatPeriod } from '../config/dates';
import { displayUrl, toWebUrl } from '../config/links';
import type { CVLayoutId, CVTemplateId } from '../config/cv_templates';
import {
  DEFAULT_CV_CUSTOMIZATION,
  buildCustomizationStyle,
  normalizeSectionSide,
  type CVDesignCustomization,
} from '../config/cv_design';
import type {
  CVPersonalInfo,
  CVSection,
  GenericSectionItem,
} from '../services/api/types';
import '../styles/CVPreview.scss';

export interface CVPreviewSheetProps {
  template: CVTemplateId;
  layout: CVLayoutId;
  customization?: CVDesignCustomization | undefined;
  personalInfo: CVPersonalInfo;
  sections: CVSection[];
  id?: string | undefined;
  className?: string | undefined;
}

function normalizeExternalHref(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

export default function CVPreviewSheet({
  template,
  layout,
  customization = DEFAULT_CV_CUSTOMIZATION,
  personalInfo,
  sections,
  id,
  className,
}: CVPreviewSheetProps): ReactElement {
  const photoFullUrl = personalInfo.photoUrl
    ? personalInfo.photoUrl.startsWith('http') ||
      personalInfo.photoUrl.startsWith('data:') ||
      personalInfo.photoUrl.startsWith('blob:') ||
      personalInfo.photoUrl.startsWith('/assets/') ||
      personalInfo.photoUrl.startsWith('/src/')
      ? personalInfo.photoUrl
      : `${env.apiUrl}${personalInfo.photoUrl}`
    : null;

  const visibleSections = sections.filter((s) => s.visible !== false);
  const isATS = layout === 'ats';
  const isTwoColumn = layout === 'two-column';
  const placement = isTwoColumn ? customization.personalInfoPlacement : 'header';
  const sidebarSections = isTwoColumn
    ? visibleSections.filter(
        (s) => normalizeSectionSide(s.column, s.type) === 'sidebar',
      )
    : [];
  const sidebarSectionIds = new Set(sidebarSections.map((s) => s.id));
  const mainSections = visibleSections.filter(
    (s) => !sidebarSectionIds.has(s.id),
  );
  const useSidebar =
    isTwoColumn && (sidebarSections.length > 0 || placement === 'sidebar');
  const effectiveCustomization: CVDesignCustomization = isATS
    ? {
        ...DEFAULT_CV_CUSTOMIZATION,
        accentColor: customization.accentColor,
        personalInfoPlacement: 'header',
      }
    : customization;
  const sheetStyle = buildCustomizationStyle(
    effectiveCustomization,
  ) as CSSProperties;

  const renderSection = (sec: CVSection, index: number): ReactElement => (
    <section
      key={sec.id || index}
      aria-label={sec.title}
      className={`a4-section ${sec.paginationRule === 'avoid-break' ? 'avoid-page-break' : ''}`}
    >
      <h2 className="a4-section-title">{sec.title}</h2>

      {(sec.type === 'summary' || sec.type === 'custom') && sec.content && (
        <RichText className="a4-section-text" value={sec.content} />
      )}

      {sec.type === 'experience' && Array.isArray(sec.items) && (
        <div className="a4-items-container">
          {sec.items.map((item: GenericSectionItem, i: number) => (
            <div key={i} className="a4-item">
              <div className="a4-item-heading">
                <h3 className="a4-item-role">{item.role}</h3>
                {item.company && (
                  <span className="a4-item-company">{item.company}</span>
                )}
                {item.location && (
                  <span className="a4-item-location">{item.location}</span>
                )}
                <span className="a4-item-date">
                  {formatPeriod(item)}
                </span>
              </div>
              {item.description && (
                <RichText className="a4-item-desc" value={item.description} />
              )}
            </div>
          ))}
        </div>
      )}

      {sec.type === 'education' && Array.isArray(sec.items) && (
        <div className="a4-items-container">
          {sec.items.map((item: GenericSectionItem, i: number) => (
            <div key={i} className="a4-item">
              <div className="a4-item-heading">
                <h3 className="a4-item-role">{item.degree}</h3>
                {item.institution && (
                  <span className="a4-item-company">{item.institution}</span>
                )}
                {item.location && (
                  <span className="a4-item-location">{item.location}</span>
                )}
                <span className="a4-item-date">
                  {formatPeriod(item)}
                </span>
              </div>
              {item.description && (
                <RichText className="a4-item-desc" value={item.description} />
              )}
            </div>
          ))}
        </div>
      )}

      {sec.type === 'skills' && Array.isArray(sec.items) && (
        <ul className="a4-skills-list">
          {sec.items.map((sk: GenericSectionItem, i: number) => {
            const isSoft = sk.category === 'soft';
            const categoryClass = isSoft
              ? 'a4-skill-soft skill-soft'
              : 'a4-skill-technical skill-technical';

            return (
              <li key={i} className={`a4-skill-tag ${categoryClass}`}>
                {sk.name}
              </li>
            );
          })}
        </ul>
      )}

      {!['summary', 'custom', 'experience', 'education', 'skills'].includes(
        sec.type,
      ) &&
        Array.isArray(sec.items) && (
          <div className="a4-items-container">
            {sec.items.map((item: GenericSectionItem, i: number) => {
              const credentialUrl = sec.type === 'certifications' ? toWebUrl(item.credentialUrl) : null;
              const projectUrl = sec.type === 'projects' ? toWebUrl(item.url) : null;
              const itemUrl = credentialUrl ?? projectUrl;
              return (
                <div key={i} className="a4-item">
                  <div className="a4-item-heading">
                    <h3 className="a4-item-role">
                      {item.name || item.title || item.language}
                    </h3>
                    <span>
                      {item.issuer ||
                        item.proficiency ||
                        item.relationship ||
                        item.company ||
                        ''}
                    </span>
                    <span>
                      {item.date || item.issueDate || item.contact || ''}
                    </span>
                  </div>
                  {itemUrl && (
                    <a
                      href={itemUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="a4-item-link no-print"
                    >
                      {projectUrl ? displayUrl(projectUrl) : 'Ver certificado'}
                    </a>
                  )}
                  {item.description && (
                    <RichText className="a4-item-desc" value={item.description} />
                  )}
                </div>
              );
            })}
          </div>
        )}
    </section>
  );

  const renderPersonalInfo = (
    variant: 'top' | 'sidebar' | 'main',
  ): ReactElement => (
    <header className={`a4-header a4-header--${variant}`}>
      <div className="a4-header-text">
        <h1 className="a4-name">{personalInfo.fullName || 'Tu Nombre'}</h1>
        {personalInfo.headline && (
          <p className="a4-headline">{personalInfo.headline}</p>
        )}
        <div className="a4-contact-bar">
          {personalInfo.email && (
            <a href={`mailto:${personalInfo.email}`} className="a4-contact-link">
              {!isATS && <FontAwesomeIcon icon={faEnvelope} aria-hidden="true" />}{' '}
              <span>{personalInfo.email}</span>
            </a>
          )}
          {personalInfo.phone && (
            <a
              href={`tel:${personalInfo.phone.replace(/\s+/g, '')}`}
              className="a4-contact-link"
            >
              {!isATS && <FontAwesomeIcon icon={faPhone} aria-hidden="true" />}{' '}
              <span>{personalInfo.phone}</span>
            </a>
          )}
          {personalInfo.location && (
            <span>
              {!isATS && (
                <FontAwesomeIcon icon={faLocationDot} aria-hidden="true" />
              )}{' '}
              <span>{personalInfo.location}</span>
            </span>
          )}
          {Array.isArray(personalInfo.links) &&
            personalInfo.links.map((link, i) => (
              <a
                key={i}
                href={normalizeExternalHref(link.url)}
                target="_blank"
                rel="noreferrer"
                className="a4-contact-link"
              >
                {!isATS && <FontAwesomeIcon icon={faGlobe} aria-hidden="true" />}{' '}
                <span>{link.label || link.url}</span>
              </a>
            ))}
        </div>
      </div>
      {!isATS && photoFullUrl && (
        <div className="a4-photo-wrapper">
          <img
            src={photoFullUrl}
            alt={
              personalInfo.fullName
                ? `Foto de ${personalInfo.fullName}`
                : 'Foto CV'
            }
            className="a4-photo"
          />
        </div>
      )}
    </header>
  );

  const classes = ['a4-sheet', `template-${template}`, `layout-${layout}`];
  if (className) classes.push(className);

  return (
    <article
      className={classes.join(' ')}
      id={id}
      style={sheetStyle}
      data-ats-compliant="true"
      data-ats-mode={isATS ? 'strict' : 'standard'}
    >
      {placement === 'header' && renderPersonalInfo('top')}

      {/* Main sections precede sidebar in DOM for linear ATS PDF reading order;
          CSS Grid positions each column visually according to the template. */}
      <div className={`a4-body ${useSidebar ? 'a4-body-two-col' : ''}`}>
        <div className="a4-sections">
          {placement === 'main' && renderPersonalInfo('main')}
          {mainSections.map(renderSection)}
        </div>
        {useSidebar && (
          <aside className="a4-sidebar" aria-label="Secciones laterales">
            {placement === 'sidebar' && renderPersonalInfo('sidebar')}
            {sidebarSections.map(renderSection)}
          </aside>
        )}
      </div>
    </article>
  );
}
