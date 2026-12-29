import { useMemo, useState, type ReactElement } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faEye,
  faFolderOpen,
  faPlus,
  faSpinner,
  faXmark,
} from '@fortawesome/free-solid-svg-icons';
import CVPreviewSheet from '../components/CVPreviewSheet';
import TemplateMiniature from '../components/TemplateMiniature';
import {
  CV_LAYOUTS,
  CV_TEMPLATES,
  TEMPLATE_CATEGORIES,
  getCategoryLabel,
  type CVLayoutId,
  type CVTemplateCategory,
  type CVTemplateId,
} from '../config/cv_templates';
import { SAMPLE_CV_DATA } from '../config/sample_cv';
import { useAuth } from '../context/useAuth';
import { useCVStore } from '../context/useCVStore';
import { ApiError } from '../services/api/client';
import { GUEST_CV_ID, readGuestCV } from '../services/guestCv';
import '../styles/Home.scss';
import '../styles/TemplateGallery.scss';

function Home(): ReactElement {
  const { store, isGuest } = useCVStore();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<
    CVTemplateCategory | 'all'
  >('all');
  const [previewTemplateId, setPreviewTemplateId] =
    useState<CVTemplateId | null>(null);
  const [previewLayout, setPreviewLayout] = useState<CVLayoutId>('single');
  const [creatingTemplateId, setCreatingTemplateId] =
    useState<CVTemplateId | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const filteredTemplates = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return CV_TEMPLATES.filter((tpl) => {
      if (selectedCategory !== 'all' && tpl.category !== selectedCategory) {
        return false;
      }
      if (!query) return true;
      return (
        tpl.label.toLowerCase().includes(query) ||
        tpl.description.toLowerCase().includes(query) ||
        getCategoryLabel(tpl.category).toLowerCase().includes(query)
      );
    });
  }, [searchQuery, selectedCategory]);

  const previewTemplate = previewTemplateId
    ? CV_TEMPLATES.find((tpl) => tpl.id === previewTemplateId) ?? null
    : null;

  const handleOpenPreview = (
    templateId: CVTemplateId,
    recommendedLayout: CVLayoutId,
  ): void => {
    setPreviewTemplateId(templateId);
    setPreviewLayout(recommendedLayout);
  };

  const handleUseTemplate = async (
    templateId: CVTemplateId,
    recommendedLayout: CVLayoutId,
    label: string,
  ): Promise<void> => {
    const guestCv = isGuest ? readGuestCV() : null;
    if (guestCv && !confirm('Ya tienes un CV en este navegador. ¿Quieres ponerle esta plantilla? Tus datos no cambian.')) {
      return;
    }

    setCreatingTemplateId(templateId);
    setErrorMessage(null);
    try {
      const created = guestCv ? { cv: guestCv } : await store.createCV(`CV ${label}`, true);
      await store.updateCV(created.cv.id, {
        template: templateId,
        layout: recommendedLayout,
      });
      void navigate(`/cvs/${created.cv.id}`);
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError
          ? err.message
          : 'No se pudo crear el currículum con esta plantilla.',
      );
      setCreatingTemplateId(null);
    }
  };

  const handleStart = async (): Promise<void> => {
    setErrorMessage(null);
    try {
      if (!readGuestCV()) await store.createCV();
      void navigate(`/cvs/${GUEST_CV_ID}`);
    } catch (err) {
      setErrorMessage(err instanceof ApiError ? err.message : 'No se pudo crear el currículum.');
    }
  };

  return (
    <div className="home-page">
      <section className="home-hero">
        <div className="home-hero-copy">
          <h1>Diseña tu currículum profesional</h1>
          <p>
            Explora nuestro repertorio de plantillas visuales, combina estilos y
            distribuciones de columnas de forma independiente y exporta tu CV a
            PDF listo para imprimir.
          </p>
          {isGuest && <p className="home-hero-note">Sin registro. Tu CV se guarda en este navegador.</p>}
        </div>
        <div className="home-hero-actions">
          {!isGuest ? (
            <Link to="/cvs" className="btn-primary">
              <FontAwesomeIcon icon={faFolderOpen} />
              <span>Ir a Mis CVs</span>
            </Link>
          ) : (
            <>
              <button type="button" className="btn-primary" onClick={() => { void handleStart(); }}>
                {readGuestCV() ? 'Continuar mi CV' : 'Crear mi CV'}
              </button>
              {!isAuthenticated && (
                <Link to="/login" className="btn-secondary">
                  Iniciar sesión
                </Link>
              )}
            </>
          )}
        </div>
      </section>

      <section aria-labelledby="template-repertoire-heading">
        <div className="home-repertoire-header">
          <h2 id="template-repertoire-heading">Repertorio de Plantillas</h2>
          <p>
            Vista previa de ejemplo para cada estilo visual. Elige una plantilla
            para empezar o previsualízala en detalle.
          </p>
        </div>

        {errorMessage && (
          <div className="status-banner error">{errorMessage}</div>
        )}

        <div className="template-toolbar">
          <input
            type="search"
            className="template-search-input"
            placeholder="Buscar plantilla por nombre o estilo..."
            aria-label="Buscar plantilla"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <div
            className="template-category-pills"
            role="group"
            aria-label="Filtrar por categoría"
          >
            <button
              type="button"
              className={`template-category-pill ${selectedCategory === 'all' ? 'active' : ''}`}
              onClick={() => setSelectedCategory('all')}
            >
              Todas ({CV_TEMPLATES.length})
            </button>
            {TEMPLATE_CATEGORIES.map((category) => (
              <button
                key={category.id}
                type="button"
                className={`template-category-pill ${selectedCategory === category.id ? 'active' : ''}`}
                onClick={() => setSelectedCategory(category.id)}
              >
                {category.label}
              </button>
            ))}
          </div>
        </div>

        {filteredTemplates.length === 0 ? (
          <div className="template-empty-state">
            No se encontraron plantillas que coincidan con tu búsqueda.
          </div>
        ) : (
          <div className="template-gallery-grid">
            {filteredTemplates.map((tpl) => {
              const isCreating = creatingTemplateId === tpl.id;
              return (
                <article key={tpl.id} className="template-gallery-card">
                  <div className="template-gallery-preview">
                    <TemplateMiniature
                      template={tpl.id}
                      layout={tpl.recommendedLayout}
                      personalInfo={SAMPLE_CV_DATA.personalInfo}
                      sections={SAMPLE_CV_DATA.sections}
                    />
                  </div>
                  <div className="template-gallery-body">
                    <div className="template-gallery-heading">
                      <h3 className="template-gallery-title">
                        <span
                          className="template-swatch"
                          style={{ backgroundColor: tpl.defaultAccent }}
                          aria-hidden="true"
                        />
                        <span>{tpl.label}</span>
                      </h3>
                      <span className="template-category-badge">
                        {getCategoryLabel(tpl.category)}
                      </span>
                    </div>
                    <p className="template-gallery-desc">{tpl.description}</p>
                    <div className="template-gallery-actions">
                      <button
                        type="button"
                        className="btn-secondary btn-sm"
                        onClick={() =>
                          handleOpenPreview(tpl.id, tpl.recommendedLayout)
                        }
                      >
                        <FontAwesomeIcon icon={faEye} />
                        <span>Vista previa</span>
                      </button>
                      <button
                        type="button"
                        className="btn-primary btn-sm"
                        disabled={creatingTemplateId !== null}
                        onClick={() => {
                          void handleUseTemplate(
                            tpl.id,
                            tpl.recommendedLayout,
                            tpl.label,
                          );
                        }}
                      >
                        <FontAwesomeIcon
                          icon={isCreating ? faSpinner : faPlus}
                          spin={isCreating}
                        />
                        <span>
                          {isCreating ? 'Creando...' : 'Usar plantilla'}
                        </span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {previewTemplate && (
        <div
          className="template-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`Vista previa de plantilla ${previewTemplate.label}`}
          onClick={() => setPreviewTemplateId(null)}
        >
          <div
            className="template-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="template-modal-header">
              <div>
                <h3>Plantilla {previewTemplate.label}</h3>
              </div>
              <div className="home-preview-controls">
                {CV_LAYOUTS.map((layoutOpt) => (
                  <button
                    key={layoutOpt.id}
                    type="button"
                    className={`template-category-pill ${previewLayout === layoutOpt.id ? 'active' : ''}`}
                    onClick={() => setPreviewLayout(layoutOpt.id)}
                  >
                    {layoutOpt.label}
                  </button>
                ))}
                <button
                  type="button"
                  className="btn-primary btn-sm"
                  disabled={creatingTemplateId !== null}
                  onClick={() => {
                    void handleUseTemplate(
                      previewTemplate.id,
                      previewLayout,
                      previewTemplate.label,
                    );
                  }}
                >
                  <FontAwesomeIcon icon={faPlus} />
                  <span>Usar esta plantilla</span>
                </button>
                <button
                  type="button"
                  className="btn-secondary btn-sm"
                  aria-label="Cerrar vista previa"
                  onClick={() => setPreviewTemplateId(null)}
                >
                  <FontAwesomeIcon icon={faXmark} />
                </button>
              </div>
            </div>
            <div className="template-modal-body">
              <div className="template-full-preview-stage">
                <CVPreviewSheet
                  template={previewTemplate.id}
                  layout={previewLayout}
                  personalInfo={SAMPLE_CV_DATA.personalInfo}
                  sections={SAMPLE_CV_DATA.sections}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Home;
