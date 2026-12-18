import { useEffect, useMemo, useState, type ReactElement } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCheck, faXmark } from '@fortawesome/free-solid-svg-icons';
import {
  CV_TEMPLATES,
  TEMPLATE_CATEGORIES,
  getCategoryLabel,
  type CVLayoutId,
  type CVTemplateCategory,
  type CVTemplateId,
} from '../config/cv_templates';
import type { CVDesignCustomization } from '../config/cv_design';
import { SAMPLE_CV_DATA } from '../config/sample_cv';
import type { CVPersonalInfo, CVSection } from '../services/api/types';
import TemplateMiniature from './TemplateMiniature';
import '../styles/TemplateGallery.scss';

export interface TemplatePickerModalProps {
  isOpen: boolean;
  selectedTemplate: CVTemplateId;
  layout: CVLayoutId;
  customization: CVDesignCustomization;
  personalInfo: CVPersonalInfo;
  sections: CVSection[];
  onSelect: (templateId: CVTemplateId) => void;
  onClose: () => void;
}

export default function TemplatePickerModal({
  isOpen,
  selectedTemplate,
  layout,
  customization,
  personalInfo,
  sections,
  onSelect,
  onClose,
}: TemplatePickerModalProps): ReactElement | null {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<
    CVTemplateCategory | 'all'
  >('all');

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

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

  if (!isOpen) return null;

  const hasUserContent =
    Boolean(personalInfo.fullName?.trim()) || sections.length > 0;
  const previewPersonalInfo = hasUserContent
    ? personalInfo
    : SAMPLE_CV_DATA.personalInfo;
  const previewSections = hasUserContent ? sections : SAMPLE_CV_DATA.sections;

  return (
    <div
      className="template-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Seleccionar plantilla visual"
      onClick={onClose}
    >
      <div className="template-modal" onClick={(e) => e.stopPropagation()}>
        <div className="template-modal-header">
          <h3>Elegir estilo visual ({CV_TEMPLATES.length} plantillas)</h3>
          <button
            type="button"
            className="btn-secondary btn-sm"
            aria-label="Cerrar selector de plantillas"
            onClick={onClose}
          >
            <FontAwesomeIcon icon={faXmark} />
          </button>
        </div>

        <div className="template-modal-body">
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
                const isSelected = tpl.id === selectedTemplate;
                return (
                  <article
                    key={tpl.id}
                    className={`template-gallery-card ${isSelected ? 'active' : ''}`}
                  >
                    <div className="template-gallery-preview">
                      <TemplateMiniature
                        template={tpl.id}
                        layout={layout}
                        customization={customization}
                        personalInfo={previewPersonalInfo}
                        sections={previewSections}
                      />
                    </div>
                    <div className="template-gallery-body">
                      <div className="template-gallery-heading">
                        <h4 className="template-gallery-title">
                          <span
                            className="template-swatch"
                            style={{ backgroundColor: tpl.defaultAccent }}
                            aria-hidden="true"
                          />
                          <span>{tpl.label}</span>
                        </h4>
                        <span className="template-category-badge">
                          {getCategoryLabel(tpl.category)}
                        </span>
                      </div>
                      <p className="template-gallery-desc">{tpl.description}</p>
                      <div className="template-gallery-actions">
                        <button
                          type="button"
                          className={
                            isSelected
                              ? 'btn-secondary btn-sm'
                              : 'btn-primary btn-sm'
                          }
                          onClick={() => {
                            onSelect(tpl.id);
                            onClose();
                          }}
                        >
                          {isSelected && <FontAwesomeIcon icon={faCheck} />}
                          <span>
                            {isSelected ? 'Seleccionada' : 'Aplicar estilo'}
                          </span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
