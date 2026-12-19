import type { CSSProperties, ReactElement } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faEnvelope,
  faGlobe,
  faLocationDot,
  faPhone,
} from '@fortawesome/free-solid-svg-icons';
import { env } from '../config/env';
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
  const sheetStyle = buildCustomizationStyle(customization) as CSSProperties;

  const renderSection = (sec: CVSection, index: number): ReactElement => (
    <div
      key={sec.id || index}
      className={`a4-section ${sec.paginationRule === 'avoid-break' ? 'avoid-page-break' : ''}`}
    >
      <h2 className="a4-section-title">{sec.title}</h2>

      {(sec.type === 'summary' || sec.type === 'custom') && sec.content && (
        <p className="a4-section-text">{sec.content}</p>
      )}

      {sec.type === 'experience' && Array.isArray(sec.items) && (
        <div className="a4-items-container">
          {sec.items.map((item: GenericSectionItem, i: number) => (
            <div key={i} className="a4-item">
              <div className="a4-item-heading">
                <span className="a4-item-role">
                  <strong>{item.role}</strong>
                </span>
                <span className="a4-item-company">{item.company}</span>
                <span className="a4-item-date">
                  {item.period ||
                    (item.startDate
                      ? `${item.startDate} - ${item.endDate || 'Actual'}`
                      : '')}
                </span>
              </div>
              {item.description && (
                <p className="a4-item-desc">{item.description}</p>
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
                <span className="a4-item-role">
                  <strong>{item.degree}</strong>
                </span>
                <span className="a4-item-company">{item.institution}</span>
                <span className="a4-item-date">
                  {item.startDate
                    ? `${item.startDate} - ${item.endDate || ''}`
                    : ''}
                </span>
              </div>
              {item.description && (
                <p className="a4-item-desc">{item.description}</p>
              )}
            </div>
          ))}
        </div>
      )}

      {sec.type === 'skills' && Array.isArray(sec.items) && (
        <div className="a4-skills-list">
          {sec.items.map((sk: GenericSectionItem, i: number) => {
            const isSoft = sk.category === 'soft';
            const categoryClass = isSoft
              ? 'a4-skill-soft skill-soft'
              : 'a4-skill-technical skill-technical';

            return (
              <span key={i} className={`a4-skill-tag ${categoryClass}`}>
                {sk.name}
              </span>
            );
          })}
        </div>
      )}

      {!['summary', 'custom', 'experience', 'education', 'skills'].includes(
        sec.type,
      ) &&
        Array.isArray(sec.items) && (
          <div className="a4-items-container">
            {sec.items.map((item: GenericSectionItem, i: number) => (
              <div key={i} className="a4-item">
                <div className="a4-item-heading">
                  <strong>{item.name || item.title || item.language}</strong>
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
                {item.description && (
                  <p className="a4-item-desc">{item.description}</p>
                )}
              </div>
            ))}
          </div>
        )}
    </div>
  );

  const renderPersonalInfo = (
    variant: 'top' | 'sidebar' | 'main',
  ): ReactElement => (
    <div className={`a4-header a4-header--${variant}`}>
      <div className="a4-header-text">
        <h1 className="a4-name">{personalInfo.fullName || 'Tu Nombre'}</h1>
        {personalInfo.headline && (
          <p className="a4-headline">{personalInfo.headline}</p>
        )}
        <div className="a4-contact-bar">
          {personalInfo.email && (
            <span>
              <FontAwesomeIcon icon={faEnvelope} /> {personalInfo.email}
            </span>
          )}
          {personalInfo.phone && (
            <span>
              <FontAwesomeIcon icon={faPhone} /> {personalInfo.phone}
            </span>
          )}
          {personalInfo.location && (
            <span>
              <FontAwesomeIcon icon={faLocationDot} /> {personalInfo.location}
            </span>
          )}
          {Array.isArray(personalInfo.links) &&
            personalInfo.links.map((link, i) => (
              <span key={i}>
                <FontAwesomeIcon icon={faGlobe} /> {link.label || link.url}
              </span>
            ))}
        </div>
      </div>
      {photoFullUrl && (
        <div className="a4-photo-wrapper">
          <img src={photoFullUrl} alt="Foto CV" className="a4-photo" />
        </div>
      )}
    </div>
  );

  const classes = ['a4-sheet', `template-${template}`, `layout-${layout}`];
  if (className) classes.push(className);

  return (
    <div className={classes.join(' ')} id={id} style={sheetStyle}>
      {placement === 'header' && renderPersonalInfo('top')}

      <div className={`a4-body ${useSidebar ? 'a4-body-two-col' : ''}`}>
        {useSidebar && (
          <aside className="a4-sidebar" aria-label="Secciones laterales">
            {placement === 'sidebar' && renderPersonalInfo('sidebar')}
            {sidebarSections.map(renderSection)}
          </aside>
        )}
        <div className="a4-sections">
          {placement === 'main' && renderPersonalInfo('main')}
          {mainSections.map(renderSection)}
        </div>
      </div>
    </div>
  );
}
