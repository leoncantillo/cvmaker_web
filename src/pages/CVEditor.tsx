import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactElement,
} from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faArrowLeft,
  faCheck,
  faSpinner,
  faTriangleExclamation,
  faPrint,
  faUser,
  faListCheck,
  faPlus,
  faChevronUp,
  faChevronDown,
  faEllipsisVertical,
  faEye,
  faEyeSlash,
  faFileLines,
  faTrashCan,
  faEnvelope,
  faPhone,
  faLocationDot,
  faGlobe,
  faPalette,
  faRightLeft,
  faRotateLeft,
} from '@fortawesome/free-solid-svg-icons';
import { env } from '../config/env';
import {
  CV_LAYOUTS,
  CV_TEMPLATES,
  DEFAULT_CV_LAYOUT,
  DEFAULT_CV_TEMPLATE,
  normalizeCVDesign,
  type CVLayoutId,
  type CVTemplateId,
} from '../config/cv_templates';
import {
  DEFAULT_CV_CUSTOMIZATION,
  PERSONAL_INFO_PLACEMENTS,
  SIDEBAR_WIDTH_MAX,
  SIDEBAR_WIDTH_MIN,
  buildCustomizationStyle,
  getDefaultAccent,
  getEffectiveSidebarBackground,
  normalizeCustomization,
  normalizeSectionSide,
  type CVDesignCustomization,
} from '../config/cv_design';
import { apiClient, ApiError } from '../services/api/client';
import type { CVPersonalInfo, CVSection, GenericSectionItem } from '../services/api/types';
import '../styles/CVEditor.scss';
import '../styles/CVPreview.scss';

export default function CVEditor(): ReactElement {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [title, setTitle] = useState<string>('');
  const [personalInfo, setPersonalInfo] = useState<CVPersonalInfo>({
    fullName: '',
    email: '',
  });
  const [sections, setSections] = useState<CVSection[]>([]);
  const [template, setTemplate] = useState<CVTemplateId>(DEFAULT_CV_TEMPLATE);
  const [layout, setLayout] = useState<CVLayoutId>(DEFAULT_CV_LAYOUT);
  const [customization, setCustomization] = useState<CVDesignCustomization>(
    DEFAULT_CV_CUSTOMIZATION,
  );
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('saved');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [openMenuIdx, setOpenMenuIdx] = useState<number | null>(null);

  const isInitialMount = useRef(true);
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Close kebab menu on outside click or escape
  useEffect(() => {
    const handleDocumentClick = (): void => {
      setOpenMenuIdx(null);
    };
    const handleKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') {
        setOpenMenuIdx(null);
      }
    };
    document.addEventListener('click', handleDocumentClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('click', handleDocumentClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function loadCV(): Promise<void> {
      if (!id) return;

      try {
        const res = await apiClient.getCV(id);
        if (isMounted) {
          setTitle(res.cv.title);
          setPersonalInfo(res.cv.personalInfo || { fullName: '', email: '' });
          setSections(res.cv.sections || []);
          const design = normalizeCVDesign(res.cv.template, res.cv.layout);
          setTemplate(design.template);
          setLayout(design.layout);
          setCustomization(normalizeCustomization(res.cv.design));
        }
      } catch (err) {
        if (isMounted) {
          setErrorMessage(err instanceof ApiError ? err.message : 'Error al cargar CV');
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    void loadCV();

    return () => {
      isMounted = false;
    };
  }, [id]);

  // Auto-save debounced effect
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }

    if (!id || isLoading) return;

    setSaveStatus('saving');

    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }

    saveTimeoutRef.current = setTimeout(async () => {
      try {
        await apiClient.updateCV(id, {
          title,
          template,
          layout,
          design: customization,
          personalInfo,
          sections,
        });
        setSaveStatus('saved');
      } catch {
        setSaveStatus('error');
      }
    }, 1000);

    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, [title, template, layout, customization, personalInfo, sections, id, isLoading]);

  const handlePrint = (): void => {
    window.print();
  };

  const handleMoveSection = (index: number, direction: 'up' | 'down'): void => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= sections.length) return;

    const copy = [...sections];
    const [moved] = copy.splice(index, 1);
    if (moved) {
      copy.splice(targetIndex, 0, moved);
      setSections(copy);
    }
    setOpenMenuIdx(null);
  };

  const handleToggleSectionVisibility = (index: number): void => {
    const copy = [...sections];
    const sec = copy[index];
    if (sec) {
      copy[index] = { ...sec, visible: !sec.visible };
      setSections(copy);
    }
    setOpenMenuIdx(null);
  };

  const handleTogglePagination = (index: number): void => {
    const copy = [...sections];
    const sec = copy[index];
    if (sec) {
      const nextRule = sec.paginationRule === 'avoid-break' ? 'break' : 'avoid-break';
      copy[index] = { ...sec, paginationRule: nextRule };
      setSections(copy);
    }
    setOpenMenuIdx(null);
  };

  const handleToggleSectionSide = (index: number): void => {
    const copy = [...sections];
    const sec = copy[index];
    if (sec) {
      const currentSide = normalizeSectionSide(sec.column, sec.type);
      copy[index] = {
        ...sec,
        column: currentSide === 'sidebar' ? 'main' : 'sidebar',
      };
      setSections(copy);
    }
    setOpenMenuIdx(null);
  };

  const handleDeleteSection = (index: number): void => {
    if (!confirm('¿Deseas eliminar esta sección del currículum?')) return;
    setSections(sections.filter((_, i) => i !== index));
    setOpenMenuIdx(null);
  };

  const handleAddCustomSection = (): void => {
    const newSec: CVSection = {
      id: `sec-custom-${Date.now()}`,
      type: 'custom',
      title: 'Sección Personalizada',
      visible: true,
      paginationRule: 'break',
      content: 'Escribe aquí tu contenido personalizado...',
    };
    setSections([...sections, newSec]);
  };

  if (isLoading) {
    return (
      <div className="loading-banner">
        <FontAwesomeIcon icon={faSpinner} spin />
        <span>Cargando editor de CV...</span>
      </div>
    );
  }

  if (errorMessage) {
    return (
      <div className="error-banner">
        <FontAwesomeIcon icon={faTriangleExclamation} />
        <span>{errorMessage}</span>
        <button
          type="button"
          onClick={() => { void navigate('/cvs'); }}
          className="btn-secondary"
          style={{ marginLeft: '1rem' }}
        >
          Volver a Mis CVs
        </button>
      </div>
    );
  }

  const photoFullUrl = personalInfo.photoUrl
    ? `${env.apiUrl}${personalInfo.photoUrl}`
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
  const mainSections = visibleSections.filter((s) => !sidebarSectionIds.has(s.id));
  const useSidebar =
    isTwoColumn && (sidebarSections.length > 0 || placement === 'sidebar');
  const sheetStyle = buildCustomizationStyle(customization) as CSSProperties;

  const renderSection = (sec: CVSection, index: number): ReactElement => (
    <div
      key={sec.id || index}
      className={`a4-section ${sec.paginationRule === 'avoid-break' ? 'avoid-page-break' : ''}`}
    >
      <h2 className="a4-section-title">{sec.title}</h2>

      {/* Summary / Custom text */}
      {(sec.type === 'summary' || sec.type === 'custom') && sec.content && (
        <p className="a4-section-text">{sec.content}</p>
      )}

      {/* Experience items */}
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
                    (item.startDate ? `${item.startDate} - ${item.endDate || 'Actual'}` : '')}
                </span>
              </div>
              {item.description && <p className="a4-item-desc">{item.description}</p>}
            </div>
          ))}
        </div>
      )}

      {/* Education items */}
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
                  {item.startDate ? `${item.startDate} - ${item.endDate || ''}` : ''}
                </span>
              </div>
              {item.description && <p className="a4-item-desc">{item.description}</p>}
            </div>
          ))}
        </div>
      )}

      {/* Skills with internal classes for technical vs soft */}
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

      {/* Generic fallback items */}
      {!['summary', 'custom', 'experience', 'education', 'skills'].includes(sec.type) &&
        Array.isArray(sec.items) && (
          <div className="a4-items-container">
            {sec.items.map((item: GenericSectionItem, i: number) => (
              <div key={i} className="a4-item">
                <div className="a4-item-heading">
                  <strong>{item.name || item.title || item.language}</strong>
                  <span>{item.issuer || item.proficiency || item.relationship || item.company || ''}</span>
                  <span>{item.date || item.issueDate || item.contact || ''}</span>
                </div>
                {item.description && <p className="a4-item-desc">{item.description}</p>}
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

  return (
    <div className="cv-editor-layout">
      {/* Top Bar (Hidden when printing) */}
      <header className="editor-topbar no-print">
        <div className="topbar-left">
          <button
            type="button"
            onClick={() => { void navigate('/cvs'); }}
            className="btn-secondary btn-sm"
          >
            <FontAwesomeIcon icon={faArrowLeft} />
            <span>Mis CVs</span>
          </button>
          <input
            type="text"
            className="cv-title-input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Título del Currículum"
          />
        </div>

        <div className="topbar-right">
          <span className={`save-status-badge ${saveStatus}`}>
            {saveStatus === 'saving' && (
              <>
                <FontAwesomeIcon icon={faSpinner} spin />
                <span>Guardando...</span>
              </>
            )}
            {saveStatus === 'saved' && (
              <>
                <FontAwesomeIcon icon={faCheck} />
                <span>Guardado</span>
              </>
            )}
            {saveStatus === 'error' && (
              <>
                <FontAwesomeIcon icon={faTriangleExclamation} />
                <span>Error al guardar</span>
              </>
            )}
          </span>
          <button
            type="button"
            onClick={handlePrint}
            className="btn-primary btn-print"
          >
            <FontAwesomeIcon icon={faPrint} />
            <span>Imprimir / Guardar PDF (A4)</span>
          </button>
        </div>
      </header>

      {/* Main Split Body */}
      <div className="editor-split-container">
        {/* Left Side: Form Editor (Hidden when printing) */}
        <div className="editor-panel no-print">
          <div className="editor-card">
            <h3>
              <FontAwesomeIcon icon={faUser} />
              <span>Información Personal</span>
            </h3>
            <div className="form-group">
              <label>Nombre Completo</label>
              <input
                type="text"
                value={personalInfo.fullName}
                onChange={(e) => setPersonalInfo({ ...personalInfo, fullName: e.target.value })}
                placeholder="Ej. María Rodríguez"
              />
            </div>
            <div className="form-group">
              <label>Titular Profesional</label>
              <input
                type="text"
                value={personalInfo.headline || ''}
                onChange={(e) => setPersonalInfo({ ...personalInfo, headline: e.target.value })}
                placeholder="Ej. Diseñadora de Producto UI/UX"
              />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Email</label>
                <input
                  type="email"
                  value={personalInfo.email}
                  onChange={(e) => setPersonalInfo({ ...personalInfo, email: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Teléfono</label>
                <input
                  type="text"
                  value={personalInfo.phone || ''}
                  onChange={(e) => setPersonalInfo({ ...personalInfo, phone: e.target.value })}
                />
              </div>
            </div>
            <div className="form-group">
              <label>Ubicación</label>
              <input
                type="text"
                value={personalInfo.location || ''}
                onChange={(e) => setPersonalInfo({ ...personalInfo, location: e.target.value })}
                placeholder="Ej. Madrid, España"
              />
            </div>
          </div>

          {/* Design Selector: visual style and layout are independent */}
          <div className="editor-card">
            <h3>
              <FontAwesomeIcon icon={faPalette} />
              <span>Diseño del Currículum</span>
            </h3>

            <div className="design-group">
              <h4 className="design-group-title">Estilo visual</h4>
              <div className="template-options" role="radiogroup" aria-label="Estilo visual del CV">
                {CV_TEMPLATES.map((tpl) => (
                  <label
                    key={tpl.id}
                    className={`template-option ${template === tpl.id ? 'active' : ''}`}
                  >
                    <input
                      type="radio"
                      name="cv-template"
                      value={tpl.id}
                      checked={template === tpl.id}
                      onChange={() => setTemplate(tpl.id)}
                    />
                    <span className="template-option-info">
                      <span className="template-option-label">{tpl.label}</span>
                      <span className="template-option-desc">{tpl.description}</span>
                    </span>
                  </label>
                ))}
              </div>
            </div>

            <div className="design-group">
              <h4 className="design-group-title">Distribución</h4>
              <div className="template-options" role="radiogroup" aria-label="Distribución del CV">
                {CV_LAYOUTS.map((opt) => (
                  <label
                    key={opt.id}
                    className={`template-option ${layout === opt.id ? 'active' : ''}`}
                  >
                    <input
                      type="radio"
                      name="cv-layout"
                      value={opt.id}
                      checked={layout === opt.id}
                      onChange={() => setLayout(opt.id)}
                    />
                    <span className="template-option-info">
                      <span className="template-option-label">{opt.label}</span>
                      <span className="template-option-desc">{opt.description}</span>
                    </span>
                  </label>
                ))}
              </div>
            </div>

            <div className="design-group">
              <h4 className="design-group-title">Personalización</h4>

              <div className="design-field">
                <label htmlFor="cv-accent-color">Color de acento</label>
                <div className="design-color-control">
                  <input
                    id="cv-accent-color"
                    type="color"
                    aria-label="Color de acento"
                    value={customization.accentColor ?? getDefaultAccent(template)}
                    onChange={(e) =>
                      setCustomization((prev) => ({
                        ...prev,
                        accentColor: e.target.value,
                      }))
                    }
                  />
                  <span className="design-color-value">
                    {customization.accentColor ?? getDefaultAccent(template)}
                  </span>
                  <button
                    type="button"
                    className="btn-reset-color"
                    aria-label="Restablecer color de acento"
                    disabled={!customization.accentColor}
                    onClick={() =>
                      setCustomization((prev) => ({ ...prev, accentColor: null }))
                    }
                  >
                    <FontAwesomeIcon icon={faRotateLeft} />
                    <span>Estilo</span>
                  </button>
                </div>
              </div>

              {isTwoColumn && (
                <>
                  <div className="design-field">
                    <label htmlFor="cv-sidebar-width">
                      Ancho de la columna lateral{' '}
                      <strong>{customization.sidebarWidth}%</strong>
                    </label>
                    <input
                      id="cv-sidebar-width"
                      type="range"
                      min={SIDEBAR_WIDTH_MIN}
                      max={SIDEBAR_WIDTH_MAX}
                      step={1}
                      value={customization.sidebarWidth}
                      onChange={(e) =>
                        setCustomization((prev) => ({
                          ...prev,
                          sidebarWidth: Number(e.target.value),
                        }))
                      }
                    />
                  </div>

                  <div className="design-field">
                    <label htmlFor="cv-sidebar-bg">Color de fondo lateral</label>
                    <div className="design-color-control">
                      <input
                        id="cv-sidebar-bg"
                        type="color"
                        aria-label="Color de fondo lateral"
                        value={
                          customization.sidebarBackground ??
                          getEffectiveSidebarBackground(
                            template,
                            customization.accentColor,
                          )
                        }
                        onChange={(e) =>
                          setCustomization((prev) => ({
                            ...prev,
                            sidebarBackground: e.target.value,
                          }))
                        }
                      />
                      <span className="design-color-value">
                        {customization.sidebarBackground ??
                          getEffectiveSidebarBackground(
                            template,
                            customization.accentColor,
                          )}
                      </span>
                      <button
                        type="button"
                        className="btn-reset-color"
                        aria-label="Restablecer color de fondo lateral"
                        disabled={!customization.sidebarBackground}
                        onClick={() =>
                          setCustomization((prev) => ({
                            ...prev,
                            sidebarBackground: null,
                          }))
                        }
                      >
                        <FontAwesomeIcon icon={faRotateLeft} />
                        <span>Estilo</span>
                      </button>
                    </div>
                  </div>

                  <div className="design-field">
                    <span className="design-field-label">
                      Información personal
                    </span>
                    <div
                      className="placement-options"
                      role="radiogroup"
                      aria-label="Ubicación de la información personal"
                    >
                      {PERSONAL_INFO_PLACEMENTS.map((opt) => (
                        <label
                          key={opt.id}
                          className={`placement-option ${
                            customization.personalInfoPlacement === opt.id
                              ? 'active'
                              : ''
                          }`}
                          title={opt.description}
                        >
                          <input
                            type="radio"
                            name="cv-personal-placement"
                            value={opt.id}
                            checked={
                              customization.personalInfoPlacement === opt.id
                            }
                            onChange={() =>
                              setCustomization((prev) => ({
                                ...prev,
                                personalInfoPlacement: opt.id,
                              }))
                            }
                          />
                          <span>{opt.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Sections List */}
          <div className="editor-card">
            <div className="card-header-flex">
              <h3>
                <FontAwesomeIcon icon={faListCheck} />
                <span>Secciones del Currículum</span>
              </h3>
              <button
                type="button"
                onClick={handleAddCustomSection}
                className="btn-secondary btn-sm"
              >
                <FontAwesomeIcon icon={faPlus} />
                <span>Sección Personalizada</span>
              </button>
            </div>

            {sections.map((sec, idx) => (
              <div
                key={sec.id || idx}
                className={`section-editor-block ${sec.visible === false ? 'section-hidden' : ''}`}
              >
                {/* Section Header with Right Click and Kebab options */}
                <div
                  className="section-block-header"
                  onContextMenu={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setOpenMenuIdx(openMenuIdx === idx ? null : idx);
                  }}
                >
                  <div className="section-meta">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => handleMoveSection(idx, 'up')}
                      className="btn-icon"
                      title="Subir posición"
                    >
                      <FontAwesomeIcon icon={faChevronUp} />
                    </button>
                    <button
                      type="button"
                      disabled={idx === sections.length - 1}
                      onClick={() => handleMoveSection(idx, 'down')}
                      className="btn-icon"
                      title="Bajar posición"
                    >
                      <FontAwesomeIcon icon={faChevronDown} />
                    </button>
                    <input
                      type="text"
                      className="section-title-input"
                      value={sec.title}
                      onChange={(e) => {
                        const copy = [...sections];
                        const s = copy[idx];
                        if (s) {
                          copy[idx] = { ...s, title: e.target.value };
                          setSections(copy);
                        }
                      }}
                    />
                    {isTwoColumn && (
                      <button
                        type="button"
                        className={`btn-side-toggle side-${normalizeSectionSide(sec.column, sec.type)}`}
                        onClick={() => handleToggleSectionSide(idx)}
                        title={
                          normalizeSectionSide(sec.column, sec.type) === 'sidebar'
                            ? 'Cambiar a la columna principal'
                            : 'Cambiar a la columna lateral'
                        }
                        aria-label={`Mover ${sec.title} a ${
                          normalizeSectionSide(sec.column, sec.type) === 'sidebar'
                            ? 'columna principal'
                            : 'columna lateral'
                        }`}
                      >
                        <FontAwesomeIcon icon={faRightLeft} />
                        <span>
                          {normalizeSectionSide(sec.column, sec.type) === 'sidebar'
                            ? 'Lateral'
                            : 'Principal'}
                        </span>
                      </button>
                    )}
                    {sec.visible === false && (
                      <span className="badge-hidden" title="Sección oculta en el CV">
                        <FontAwesomeIcon icon={faEyeSlash} /> Oculta
                      </span>
                    )}
                  </div>

                  {/* Kebab / Context dropdown menu */}
                  <div
                    className="section-dropdown-wrapper"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      className="btn-icon btn-kebab"
                      onClick={() => setOpenMenuIdx(openMenuIdx === idx ? null : idx)}
                      title="Opciones de sección (clic o clic derecho)"
                      aria-label="Opciones de sección"
                    >
                      <FontAwesomeIcon icon={faEllipsisVertical} />
                    </button>

                    {openMenuIdx === idx && (
                      <div className="section-kebab-menu" role="menu">
                        <button
                          type="button"
                          className="menu-item"
                          onClick={() => handleToggleSectionVisibility(idx)}
                        >
                          <FontAwesomeIcon icon={sec.visible !== false ? faEyeSlash : faEye} />
                          <span>{sec.visible !== false ? 'Ocultar del CV' : 'Mostrar en CV'}</span>
                        </button>
                        <button
                          type="button"
                          className="menu-item"
                          onClick={() => handleTogglePagination(idx)}
                        >
                          <FontAwesomeIcon icon={faFileLines} />
                          <span>
                            {sec.paginationRule === 'avoid-break'
                              ? 'Permitir salto de página'
                              : 'Mantener junta (sin saltos)'}
                          </span>
                        </button>
                        {isTwoColumn && (
                          <button
                            type="button"
                            className="menu-item"
                            onClick={() => handleToggleSectionSide(idx)}
                          >
                            <FontAwesomeIcon icon={faRightLeft} />
                            <span>
                              {normalizeSectionSide(sec.column, sec.type) === 'sidebar'
                                ? 'Mover a columna principal'
                                : 'Mover a columna lateral'}
                            </span>
                          </button>
                        )}
                        <button
                          type="button"
                          className="menu-item"
                          disabled={idx === 0}
                          onClick={() => handleMoveSection(idx, 'up')}
                        >
                          <FontAwesomeIcon icon={faChevronUp} />
                          <span>Subir sección</span>
                        </button>
                        <button
                          type="button"
                          className="menu-item"
                          disabled={idx === sections.length - 1}
                          onClick={() => handleMoveSection(idx, 'down')}
                        >
                          <FontAwesomeIcon icon={faChevronDown} />
                          <span>Bajar sección</span>
                        </button>
                        <button
                          type="button"
                          className="menu-item danger"
                          onClick={() => handleDeleteSection(idx)}
                        >
                          <FontAwesomeIcon icon={faTrashCan} />
                          <span>Eliminar sección</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {sec.visible !== false && (
                  <div className="section-block-body">
                    {/* Summary / Custom textarea */}
                    {(sec.type === 'summary' || sec.type === 'custom') && (
                      <div className="form-group">
                        <textarea
                          rows={4}
                          value={sec.content || ''}
                          onChange={(e) => {
                            const copy = [...sections];
                            const s = copy[idx];
                            if (s) {
                              copy[idx] = { ...s, content: e.target.value };
                              setSections(copy);
                            }
                          }}
                          placeholder="Contenido de la sección..."
                        />
                      </div>
                    )}

                    {/* Experiences */}
                    {sec.type === 'experience' && (
                      <div className="items-list">
                        {(sec.items || []).map((exp: GenericSectionItem, expIdx: number) => (
                          <div key={expIdx} className="item-subcard">
                            <div className="subcard-header">
                              <span className="subcard-title">
                                <strong>{exp.role || 'Cargo'}{exp.company ? ` — ${exp.company}` : ''}</strong>
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  const copy = [...sections];
                                  const s = copy[idx];
                                  if (s) {
                                    copy[idx] = {
                                      ...s,
                                      items: (s.items || []).filter((_: GenericSectionItem, i: number) => i !== expIdx),
                                    };
                                    setSections(copy);
                                  }
                                }}
                                className="btn-remove-compact"
                                title="Eliminar experiencia"
                                aria-label="Eliminar experiencia"
                              >
                                <FontAwesomeIcon icon={faTrashCan} />
                              </button>
                            </div>
                            <div className="form-row">
                              <input
                                type="text"
                                placeholder="Empresa"
                                value={exp.company || ''}
                                onChange={(e) => {
                                  const copy = [...sections];
                                  const s = copy[idx];
                                  if (s && s.items) {
                                    s.items[expIdx] = { ...s.items[expIdx], company: e.target.value };
                                    setSections(copy);
                                  }
                                }}
                              />
                              <input
                                type="text"
                                placeholder="Cargo"
                                value={exp.role || ''}
                                onChange={(e) => {
                                  const copy = [...sections];
                                  const s = copy[idx];
                                  if (s && s.items) {
                                    s.items[expIdx] = { ...s.items[expIdx], role: e.target.value };
                                    setSections(copy);
                                  }
                                }}
                              />
                            </div>
                            <div className="form-row">
                              <input
                                type="text"
                                placeholder="Periodo (ej. 2021 - 2023)"
                                value={exp.startDate ? `${exp.startDate} - ${exp.endDate || 'Actual'}` : (exp.period || '')}
                                onChange={(e) => {
                                  const copy = [...sections];
                                  const s = copy[idx];
                                  if (s && s.items) {
                                    s.items[expIdx] = { ...s.items[expIdx], period: e.target.value };
                                    setSections(copy);
                                  }
                                }}
                              />
                            </div>
                            <textarea
                              rows={2}
                              placeholder="Descripción..."
                              value={exp.description || ''}
                              onChange={(e) => {
                                const copy = [...sections];
                                const s = copy[idx];
                                if (s && s.items) {
                                  s.items[expIdx] = { ...s.items[expIdx], description: e.target.value };
                                  setSections(copy);
                                }
                              }}
                            />
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={() => {
                            const copy = [...sections];
                            const s = copy[idx];
                            if (s) {
                              copy[idx] = {
                                ...s,
                                items: [...(s.items || []), { company: '', role: '', description: '' }],
                              };
                              setSections(copy);
                            }
                          }}
                          className="btn-secondary btn-sm"
                        >
                          <FontAwesomeIcon icon={faPlus} />
                          <span>Añadir Experiencia</span>
                        </button>
                      </div>
                    )}

                    {/* Educations */}
                    {sec.type === 'education' && (
                      <div className="items-list">
                        {(sec.items || []).map((edu: GenericSectionItem, eduIdx: number) => (
                          <div key={eduIdx} className="item-subcard">
                            <div className="subcard-header">
                              <span className="subcard-title">
                                <strong>{edu.degree || 'Título'}{edu.institution ? ` — ${edu.institution}` : ''}</strong>
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  const copy = [...sections];
                                  const s = copy[idx];
                                  if (s) {
                                    copy[idx] = {
                                      ...s,
                                      items: (s.items || []).filter((_: GenericSectionItem, i: number) => i !== eduIdx),
                                    };
                                    setSections(copy);
                                  }
                                }}
                                className="btn-remove-compact"
                                title="Eliminar educación"
                                aria-label="Eliminar educación"
                              >
                                <FontAwesomeIcon icon={faTrashCan} />
                              </button>
                            </div>
                            <div className="form-row">
                              <input
                                type="text"
                                placeholder="Institución"
                                value={edu.institution || ''}
                                onChange={(e) => {
                                  const copy = [...sections];
                                  const s = copy[idx];
                                  if (s && s.items) {
                                    s.items[eduIdx] = { ...s.items[eduIdx], institution: e.target.value };
                                    setSections(copy);
                                  }
                                }}
                              />
                              <input
                                type="text"
                                placeholder="Título / Grado"
                                value={edu.degree || ''}
                                onChange={(e) => {
                                  const copy = [...sections];
                                  const s = copy[idx];
                                  if (s && s.items) {
                                    s.items[eduIdx] = { ...s.items[eduIdx], degree: e.target.value };
                                    setSections(copy);
                                  }
                                }}
                              />
                            </div>
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={() => {
                            const copy = [...sections];
                            const s = copy[idx];
                            if (s) {
                              copy[idx] = {
                                ...s,
                                items: [...(s.items || []), { institution: '', degree: '' }],
                              };
                              setSections(copy);
                            }
                          }}
                          className="btn-secondary btn-sm"
                        >
                          <FontAwesomeIcon icon={faPlus} />
                          <span>Añadir Educación</span>
                        </button>
                      </div>
                    )}

                    {/* Skills with Technical vs Soft category & compact remove */}
                    {sec.type === 'skills' && (
                      <div className="skills-pill-editor">
                        {(sec.items || []).map((sk: GenericSectionItem, skIdx: number) => (
                          <div
                            key={skIdx}
                            className={`skill-chip ${sk.category === 'soft' ? 'chip-soft' : 'chip-technical'}`}
                          >
                            <input
                              type="text"
                              className="skill-chip-input"
                              value={sk.name || ''}
                              onChange={(e) => {
                                const copy = [...sections];
                                const s = copy[idx];
                                if (s && s.items) {
                                  s.items[skIdx] = { ...s.items[skIdx], name: e.target.value };
                                  setSections(copy);
                                }
                              }}
                              placeholder="Habilidad"
                            />
                            <select
                              className="skill-cat-select"
                              value={sk.category || 'technical'}
                              onChange={(e) => {
                                const copy = [...sections];
                                const s = copy[idx];
                                if (s && s.items) {
                                  s.items[skIdx] = {
                                    ...s.items[skIdx],
                                    category: e.target.value as 'technical' | 'soft',
                                  };
                                  setSections(copy);
                                }
                              }}
                              title="Categoría de habilidad"
                            >
                              <option value="technical">Técnica</option>
                              <option value="soft">Blanda</option>
                            </select>
                            <button
                              type="button"
                              onClick={() => {
                                const copy = [...sections];
                                const s = copy[idx];
                                if (s) {
                                  copy[idx] = {
                                    ...s,
                                    items: (s.items || []).filter((_: GenericSectionItem, i: number) => i !== skIdx),
                                  };
                                  setSections(copy);
                                }
                              }}
                              className="btn-remove-compact"
                              title="Eliminar habilidad"
                              aria-label="Eliminar habilidad"
                            >
                              <FontAwesomeIcon icon={faTrashCan} />
                            </button>
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={() => {
                            const copy = [...sections];
                            const s = copy[idx];
                            if (s) {
                              copy[idx] = {
                                ...s,
                                items: [...(s.items || []), { name: '', category: 'technical' }],
                              };
                              setSections(copy);
                            }
                          }}
                          className="btn-secondary btn-sm"
                        >
                          <FontAwesomeIcon icon={faPlus} />
                          <span>Añadir Habilidad</span>
                        </button>
                      </div>
                    )}

                    {/* Professional references */}
                    {sec.type === 'references' && (
                      <div className="items-list">
                        {(sec.items || []).map((reference: GenericSectionItem, referenceIdx: number) => (
                          <div key={referenceIdx} className="item-subcard">
                            <div className="subcard-header">
                              <span className="subcard-title">
                                <strong>{reference.name || 'Nueva referencia'}</strong>
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  const copy = [...sections];
                                  const s = copy[idx];
                                  if (s) {
                                    copy[idx] = {
                                      ...s,
                                      items: (s.items || []).filter(
                                        (_: GenericSectionItem, i: number) => i !== referenceIdx,
                                      ),
                                    };
                                    setSections(copy);
                                  }
                                }}
                                className="btn-remove-compact"
                                title="Eliminar referencia"
                                aria-label="Eliminar referencia"
                              >
                                <FontAwesomeIcon icon={faTrashCan} />
                              </button>
                            </div>
                            <div className="form-row">
                              <input
                                type="text"
                                placeholder="Nombre de la referencia"
                                value={reference.name || ''}
                                onChange={(e) => {
                                  const copy = [...sections];
                                  const s = copy[idx];
                                  if (s?.items?.[referenceIdx]) {
                                    s.items[referenceIdx] = {
                                      ...s.items[referenceIdx],
                                      name: e.target.value,
                                    };
                                    setSections(copy);
                                  }
                                }}
                              />
                              <input
                                type="text"
                                placeholder="Empresa o relación"
                                value={reference.relationship || reference.company || ''}
                                onChange={(e) => {
                                  const copy = [...sections];
                                  const s = copy[idx];
                                  if (s?.items?.[referenceIdx]) {
                                    s.items[referenceIdx] = {
                                      ...s.items[referenceIdx],
                                      relationship: e.target.value,
                                    };
                                    setSections(copy);
                                  }
                                }}
                              />
                              <input
                                type="text"
                                placeholder="Email o teléfono"
                                value={reference.contact || ''}
                                onChange={(e) => {
                                  const copy = [...sections];
                                  const s = copy[idx];
                                  if (s?.items?.[referenceIdx]) {
                                    s.items[referenceIdx] = {
                                      ...s.items[referenceIdx],
                                      contact: e.target.value,
                                    };
                                    setSections(copy);
                                  }
                                }}
                              />
                            </div>
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={() => {
                            const copy = [...sections];
                            const s = copy[idx];
                            if (s) {
                              copy[idx] = {
                                ...s,
                                items: [
                                  ...(s.items || []),
                                  { name: '', relationship: '', contact: '' },
                                ],
                              };
                              setSections(copy);
                            }
                          }}
                          className="btn-secondary btn-sm"
                        >
                          <FontAwesomeIcon icon={faPlus} />
                          <span>Añadir Referencia</span>
                        </button>
                      </div>
                    )}

                    {/* Generic sections (Certifications, Languages, Projects, etc.) */}
                    {!['summary', 'custom', 'experience', 'education', 'skills', 'references'].includes(sec.type) && (
                      <div className="items-list">
                        {(sec.items || []).map((item: GenericSectionItem, itemIdx: number) => (
                          <div key={itemIdx} className="item-subcard">
                            <div className="subcard-header">
                              <span className="subcard-title">
                                <strong>{item.name || item.title || item.language || 'Elemento'}</strong>
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  const copy = [...sections];
                                  const s = copy[idx];
                                  if (s) {
                                    copy[idx] = {
                                      ...s,
                                      items: (s.items || []).filter((_: GenericSectionItem, i: number) => i !== itemIdx),
                                    };
                                    setSections(copy);
                                  }
                                }}
                                className="btn-remove-compact"
                                title="Eliminar elemento"
                                aria-label="Eliminar elemento"
                              >
                                <FontAwesomeIcon icon={faTrashCan} />
                              </button>
                            </div>
                            <div className="form-row">
                              <input
                                type="text"
                                placeholder="Nombre / Título"
                                value={item.name || item.title || item.language || ''}
                                onChange={(e) => {
                                  const copy = [...sections];
                                  const s = copy[idx];
                                  if (s && s.items) {
                                    s.items[itemIdx] = {
                                      ...s.items[itemIdx],
                                      name: e.target.value,
                                      title: e.target.value,
                                    };
                                    setSections(copy);
                                  }
                                }}
                              />
                              <input
                                type="text"
                                placeholder="Detalle / Institución / Nivel"
                                value={item.issuer || item.proficiency || item.relationship || ''}
                                onChange={(e) => {
                                  const copy = [...sections];
                                  const s = copy[idx];
                                  if (s && s.items) {
                                    s.items[itemIdx] = {
                                      ...s.items[itemIdx],
                                      issuer: e.target.value,
                                      proficiency: e.target.value,
                                    };
                                    setSections(copy);
                                  }
                                }}
                              />
                            </div>
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={() => {
                            const copy = [...sections];
                            const s = copy[idx];
                            if (s) {
                              copy[idx] = {
                                ...s,
                                items: [...(s.items || []), { name: '' }],
                              };
                              setSections(copy);
                            }
                          }}
                          className="btn-secondary btn-sm"
                        >
                          <FontAwesomeIcon icon={faPlus} />
                          <span>Añadir Elemento</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Right Side: Live A4 Preview Sheet */}
        <div className="preview-panel">
          <div
            className={`a4-sheet template-${template} layout-${layout}`}
            id="cv-print-area"
            style={sheetStyle}
          >
            {/* Header / Personal Info */}
            {placement === 'header' && renderPersonalInfo('top')}

            {/* Sections */}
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
        </div>
      </div>
    </div>
  );
}
