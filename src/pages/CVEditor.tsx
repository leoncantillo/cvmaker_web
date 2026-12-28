import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactElement,
} from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faArrowLeft,
  faCheck,
  faSpinner,
  faTriangleExclamation,
  faPrint,
  faShareNodes,
  faUser,
  faListCheck,
  faPlus,
  faChevronUp,
  faChevronDown,
  faEllipsisVertical,
  faEye,
  faEyeSlash,
  faFileLines,
  faGaugeHigh,
  faTrashCan,
  faPalette,
  faRightLeft,
  faRotateLeft,
} from '@fortawesome/free-solid-svg-icons';
import {
  CV_LAYOUTS,
  DEFAULT_CV_LAYOUT,
  DEFAULT_CV_TEMPLATE,
  getCategoryLabel,
  getTemplateDefinition,
  normalizeCVDesign,
  type CVLayoutId,
  type CVTemplateId,
} from '../config/cv_templates';
import {
  DEFAULT_CV_CUSTOMIZATION,
  PERSONAL_INFO_PLACEMENTS,
  SIDEBAR_WIDTH_MAX,
  SIDEBAR_WIDTH_MIN,
  getDefaultAccent,
  getEffectiveSidebarBackground,
  normalizeCustomization,
  normalizeSectionSide,
  type CVDesignCustomization,
} from '../config/cv_design';
import { useUnsavedChanges } from '../context/useUnsavedChanges';
import AccountRequiredModal from '../components/AccountRequiredModal';
import CVPreviewSheet from '../components/CVPreviewSheet';
import DownloadModal from '../components/DownloadModal';
import ItemUrlField from '../components/ItemUrlField';
import LanguageFields from '../components/LanguageFields';
import MaximizeButton from '../components/MaximizeButton';
import ShareModal from '../components/ShareModal';
import PersonalExtras from '../components/PersonalExtras';
import PeriodFields from '../components/PeriodFields';
import RichTextEditor from '../components/RichTextEditor';
import TemplatePickerModal from '../components/TemplatePickerModal';
import { DEFAULT_PUBLICATION, readPublication } from '../config/publication';
import { readLanguage } from '../config/languages';
import { sortSkillSections } from '../config/skills';
import { useAuth } from '../context/useAuth';
import { useCVStore } from '../context/useCVStore';
import { ApiError } from '../services/api/client';
import { allowPrinting, revokePrinting } from '../services/printPermission';
import { downloadCopy } from '../services/cvCopy';
import { GUEST_CV_DAYS } from '../services/guestCv';
import type { CVPersonalInfo, CVPublication, CVSection, GenericSectionItem } from '../services/api/types';
import '../styles/CVEditor.scss';
import '../styles/CVPreview.scss';

const PERSONAL_INFO_BLOCK = 'personal-info';
const DESIGN_BLOCK = 'design';

const PREMIUM_PRINT_SECONDS = 600;

const AUTO_SAVE_DELAY_MS = 3000;
/** Saving in the browser costs nothing, so it does not need to wait as long. */
const GUEST_AUTO_SAVE_DELAY_MS = 500;

const UNSAVED_MESSAGE =
  'No se pudieron guardar los últimos cambios de este CV. Si sales ahora, se perderán. ¿Quieres salir?';

export default function CVEditor(): ReactElement {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { store, isGuest } = useCVStore();
  const { user } = useAuth();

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
  /** Id of the editor block shown full screen. */
  const [maximizedId, setMaximizedId] = useState<string | null>(null);
  const [isTemplatePickerOpen, setIsTemplatePickerOpen] = useState<boolean>(false);

  const [publication, setPublication] = useState<CVPublication>(DEFAULT_PUBLICATION);
  const [isShareOpen, setIsShareOpen] = useState<boolean>(false);
  const [isDownloadOpen, setIsDownloadOpen] = useState<boolean>(false);

  /** Content last sent to be saved; null until the CV is loaded. */
  const sentSnapshotRef = useRef<string | null>(null);
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** Save still waiting for the debounce, so leaving the editor can run it at once. */
  const pendingSaveRef = useRef<(() => Promise<void>) | null>(null);

  useUnsavedChanges(saveStatus === 'error', UNSAVED_MESSAGE);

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
    if (maximizedId === null || isTemplatePickerOpen) return;
    const handleKeyDown = (e: KeyboardEvent): void => {
      // Escape closes an open menu or the template picker first
      if (e.key === 'Escape' && openMenuIdx === null) setMaximizedId(null);
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [maximizedId, openMenuIdx, isTemplatePickerOpen]);

  // The panel shrinks while a block is maximized, so its scroll position is lost.
  useEffect(() => {
    if (maximizedId === null) return;
    return () => {
      document.getElementById(`editor-block-${maximizedId}`)?.scrollIntoView({ block: 'nearest' });
    };
  }, [maximizedId]);

  const toggleMaximized = (blockId: string): void => {
    setMaximizedId((current) => (current === blockId ? null : blockId));
  };

  useEffect(() => {
    let isMounted = true;

    async function loadCV(): Promise<void> {
      if (!id) return;

      try {
        const res = await store.getCV(id);
        if (isMounted) {
          setTitle(res.cv.title);
          setPersonalInfo(res.cv.personalInfo || { fullName: '', email: '' });
          setSections(sortSkillSections(res.cv.sections || []));
          const design = normalizeCVDesign(res.cv.template, res.cv.layout);
          setTemplate(design.template);
          setLayout(design.layout);
          setCustomization(normalizeCustomization(res.cv.design));
          setPublication(readPublication(res.cv));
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
  }, [id, store]);

  // Auto-save debounced effect
  useEffect(() => {
    if (!id || isLoading) return;

    const data = { title, template, layout, design: customization, personalInfo, sections };
    const snapshot = JSON.stringify(data);
    if (sentSnapshotRef.current === null) {
      // Just loaded: there is nothing to save yet
      sentSnapshotRef.current = snapshot;
      return;
    }
    if (sentSnapshotRef.current === snapshot) {
      if (pendingSaveRef.current) {
        // The last change was undone before it was saved
        pendingSaveRef.current = null;
        setSaveStatus('saved');
      }
      return;
    }

    setSaveStatus('saving');

    const save = async (): Promise<void> => {
      pendingSaveRef.current = null;
      try {
        sentSnapshotRef.current = snapshot;
        await store.updateCV(id, data);
        if (sentSnapshotRef.current === snapshot && !pendingSaveRef.current) setSaveStatus('saved');
      } catch {
        // Forces the next change to be sent, even if it restores the earlier content
        sentSnapshotRef.current = '';
        setSaveStatus('error');
      }
    };
    pendingSaveRef.current = save;
    saveTimeoutRef.current = setTimeout(() => { void save(); }, isGuest ? GUEST_AUTO_SAVE_DELAY_MS : AUTO_SAVE_DELAY_MS);

    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, [title, template, layout, customization, personalInfo, sections, id, isLoading, store, isGuest]);

  useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent): void => {
      // The browser store saves at once, so there is no need to stop the person
      if (isGuest) void pendingSaveRef.current?.();
      if (pendingSaveRef.current) event.preventDefault();
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      void pendingSaveRef.current?.();
    };
  }, [isGuest]);

  const openPdf = (seconds: number): void => {
    setIsDownloadOpen(false);
    allowPrinting(seconds);
    window.print();
  };

  const handleDownload = (): void => {
    if (user?.plan.isPremium) openPdf(PREMIUM_PRINT_SECONDS);
    else setIsDownloadOpen(true);
  };

  // The permission is only for this CV
  useEffect(() => revokePrinting, [id]);

  const closeDownload = useCallback((): void => setIsDownloadOpen(false), []);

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

  const isTwoColumn = layout === 'two-column';
  const isATS = layout === 'ats';
  const activeTemplateDef = getTemplateDefinition(template);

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
            <span>{isGuest ? 'Mi CV' : 'Mis CVs'}</span>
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
                <span>{isGuest ? 'Guardado en este navegador' : 'Guardado'}</span>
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
            onClick={() => { void navigate(`/ats?cv=${id ?? ''}`); }}
            className="btn-secondary"
            // Leaving with a pending auto-save would lose the last changes.
            disabled={saveStatus !== 'saved'}
          >
            <FontAwesomeIcon icon={faGaugeHigh} />
            <span>Analizar ATS</span>
          </button>
          <button
            type="button"
            className="btn-secondary btn-sm"
            onClick={() => setIsShareOpen(true)}
          >
            <FontAwesomeIcon icon={faShareNodes} />
            <span>{publication.isPublic ? 'Publicado' : 'Compartir'}</span>
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="btn-primary btn-print"
          >
            <FontAwesomeIcon icon={faPrint} />
            <span>Descargar PDF</span>
          </button>
        </div>
      </header>

      {/* Main Split Body */}
      <div className="editor-split-container">
        {/* Left Side: Form Editor (Hidden when printing) */}
        <div className="editor-panel no-print">
          {isGuest && (
            <section className="guest-notice" aria-label="Dónde se guarda tu CV">
              {saveStatus === 'error' ? (
                <p role="alert">
                  <strong>Este navegador no pudo guardar los cambios.</strong> Descarga una copia para no
                  perderlos.
                </p>
              ) : (
                <p>
                  <strong>Tu CV está solo en este navegador.</strong> Se borra tras {GUEST_CV_DAYS} días sin abrir
                  CVmaker o si borras los datos del navegador.
                </p>
              )}
              <div className="guest-notice-actions">
                <button
                  type="button"
                  className="btn-secondary btn-sm"
                  onClick={() => downloadCopy({ title, template, layout, design: customization, personalInfo, sections })}
                >
                  Descargar copia
                </button>
                <Link to="/register" className="button btn-secondary btn-sm">Guardarlo en una cuenta gratis</Link>
              </div>
            </section>
          )}
          <div
            id={`editor-block-${PERSONAL_INFO_BLOCK}`}
            className={`editor-card ${maximizedId === PERSONAL_INFO_BLOCK ? 'is-maximized' : ''}`}
          >
            <div className="card-header-flex">
              <h3>
                <FontAwesomeIcon icon={faUser} />
                <span>Información Personal</span>
              </h3>
              <MaximizeButton
                sectionTitle="Información Personal"
                isMaximized={maximizedId === PERSONAL_INFO_BLOCK}
                onToggle={() => toggleMaximized(PERSONAL_INFO_BLOCK)}
              />
            </div>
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
            <PersonalExtras
              value={personalInfo}
              canEditPhoto={isGuest}
              onChange={(changes) => setPersonalInfo((current) => ({ ...current, ...changes }))}
            />
          </div>

          {/* Design Selector: visual style and layout are independent */}
          <div
            id={`editor-block-${DESIGN_BLOCK}`}
            className={`editor-card ${maximizedId === DESIGN_BLOCK ? 'is-maximized' : ''}`}
          >
            <div className="card-header-flex">
              <h3>
                <FontAwesomeIcon icon={faPalette} />
                <span>Diseño del Currículum</span>
              </h3>
              <MaximizeButton
                sectionTitle="Diseño del Currículum"
                isMaximized={maximizedId === DESIGN_BLOCK}
                onToggle={() => toggleMaximized(DESIGN_BLOCK)}
              />
            </div>

            <div className="design-group">
              <h4 className="design-group-title">Estilo visual</h4>
              <div className="active-template-card">
                <div className="active-template-info">
                  <div className="active-template-title-row">
                    <span
                      className="template-swatch"
                      style={{ backgroundColor: activeTemplateDef.defaultAccent }}
                      aria-hidden="true"
                    />
                    <strong className="active-template-label">
                      {activeTemplateDef.label}
                    </strong>
                    <span className="template-category-badge">
                      {getCategoryLabel(activeTemplateDef.category)}
                    </span>
                  </div>
                  <p className="active-template-desc">
                    {activeTemplateDef.description}
                  </p>
                </div>
                <button
                  type="button"
                  className="btn-secondary btn-sm"
                  onClick={() => setIsTemplatePickerOpen(true)}
                >
                  <FontAwesomeIcon icon={faPalette} />
                  <span>Cambiar plantilla</span>
                </button>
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
              {isATS && (
                <p className="ats-mode-notice" role="status">
                  Modo ATS activo: una sola columna fija (no se permite cambiar a dos
                  columnas). Se ocultan la foto, los iconos y los elementos decorativos
                  para maximizar la lectura automática.
                </p>
              )}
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
                id={`editor-block-${sec.id || idx}`}
                className={`section-editor-block ${sec.visible === false ? 'section-hidden' : ''} ${
                  maximizedId === (sec.id || String(idx)) && sec.visible !== false ? 'is-maximized' : ''
                }`}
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

                  {sec.visible !== false && (
                    <MaximizeButton
                      sectionTitle={sec.title}
                      isMaximized={maximizedId === (sec.id || String(idx))}
                      onToggle={() => toggleMaximized(sec.id || String(idx))}
                    />
                  )}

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
                        <RichTextEditor
                          label={sec.title}
                          value={sec.content || ''}
                          onChange={(html) => {
                            const copy = [...sections];
                            const s = copy[idx];
                            if (s) {
                              copy[idx] = { ...s, content: html };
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
                                placeholder="Ubicación (opcional)"
                                aria-label="Ubicación"
                                value={exp.location || ''}
                                onChange={(e) => {
                                  const copy = [...sections];
                                  const s = copy[idx];
                                  if (s && s.items) {
                                    s.items[expIdx] = { ...s.items[expIdx], location: e.target.value };
                                    setSections(copy);
                                  }
                                }}
                              />
                            </div>
                            <PeriodFields
                              value={exp}
                              currentLabel="Trabajo aquí actualmente"
                              onChange={(changes) => {
                                const copy = [...sections];
                                const s = copy[idx];
                                if (s && s.items) {
                                  s.items[expIdx] = { ...s.items[expIdx], ...changes };
                                  setSections(copy);
                                }
                              }}
                            />
                            <RichTextEditor
                              label="Descripción y logros"
                              placeholder="Descripción..."
                              value={exp.description || ''}
                              onChange={(html) => {
                                const copy = [...sections];
                                const s = copy[idx];
                                if (s && s.items) {
                                  s.items[expIdx] = { ...s.items[expIdx], description: html };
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
                            <div className="form-row">
                              <input
                                type="text"
                                placeholder="Ubicación (opcional)"
                                aria-label="Ubicación"
                                value={edu.location || ''}
                                onChange={(e) => {
                                  const copy = [...sections];
                                  const s = copy[idx];
                                  if (s && s.items) {
                                    s.items[eduIdx] = { ...s.items[eduIdx], location: e.target.value };
                                    setSections(copy);
                                  }
                                }}
                              />
                            </div>
                            <PeriodFields
                              value={edu}
                              currentLabel="Estudio aquí actualmente"
                              onChange={(changes) => {
                                const copy = [...sections];
                                const s = copy[idx];
                                if (s && s.items) {
                                  s.items[eduIdx] = { ...s.items[eduIdx], ...changes };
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
                      <div
                        className="skills-pill-editor"
                        onBlur={(e) => {
                          // Sorting while typing would move the field away from the cursor
                          if (!e.currentTarget.contains(e.relatedTarget)) setSections(sortSkillSections);
                        }}
                      >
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
                            {sec.type === 'languages' ? (
                              <LanguageFields
                                value={readLanguage(item)}
                                onChange={(changes) => {
                                  const copy = [...sections];
                                  const s = copy[idx];
                                  if (s && s.items) {
                                    // Drops the generic fields that would hide the edited ones.
                                    const { name: _n, title: _t, issuer: _i, ...rest } = item;
                                    s.items[itemIdx] = { ...rest, ...changes };
                                    setSections(copy);
                                  }
                                }}
                              />
                            ) : (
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
                            )}
                            {sec.type === 'certifications' && (
                              <ItemUrlField
                                label="Enlace del certificado (opcional)"
                                value={item.credentialUrl || ''}
                                onChange={(credentialUrl) => {
                                  const copy = [...sections];
                                  const s = copy[idx];
                                  if (s && s.items) {
                                    s.items[itemIdx] = { ...s.items[itemIdx], credentialUrl };
                                    setSections(copy);
                                  }
                                }}
                              />
                            )}
                            {sec.type === 'projects' && (
                              <ItemUrlField
                                label="Enlace del proyecto (opcional)"
                                value={item.url || ''}
                                onChange={(url) => {
                                  const copy = [...sections];
                                  const s = copy[idx];
                                  if (s && s.items) {
                                    s.items[itemIdx] = { ...s.items[itemIdx], url };
                                    setSections(copy);
                                  }
                                }}
                              />
                            )}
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
          <CVPreviewSheet
            id="cv-print-area"
            template={template}
            layout={layout}
            customization={customization}
            personalInfo={personalInfo}
            sections={sections}
          />
        </div>
      </div>

      {isDownloadOpen && (
        <DownloadModal
          cvId={isGuest ? undefined : id}
          onReady={openPdf}
          onShare={() => {
            setIsDownloadOpen(false);
            setIsShareOpen(true);
          }}
          onClose={closeDownload}
        />
      )}

      {isShareOpen && isGuest && <AccountRequiredModal onClose={() => setIsShareOpen(false)} />}

      {isShareOpen && !isGuest && id && (
        <ShareModal
          cvId={id}
          publication={publication}
          onChange={setPublication}
          onClose={() => setIsShareOpen(false)}
        />
      )}

      <TemplatePickerModal
        isOpen={isTemplatePickerOpen}
        selectedTemplate={template}
        layout={layout}
        customization={customization}
        personalInfo={personalInfo}
        sections={sections}
        onSelect={(nextTemplate) => setTemplate(nextTemplate)}
        onClose={() => setIsTemplatePickerOpen(false)}
      />
    </div>
  );
}
