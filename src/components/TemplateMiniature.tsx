import type { ReactElement } from 'react';
import type { CVLayoutId, CVTemplateId } from '../config/cv_templates';
import type { CVDesignCustomization } from '../config/cv_design';
import type { CVPersonalInfo, CVSection } from '../services/api/types';
import CVPreviewSheet from './CVPreviewSheet';
import '../styles/TemplateGallery.scss';

export interface TemplateMiniatureProps {
  template: CVTemplateId;
  layout: CVLayoutId;
  customization?: CVDesignCustomization;
  personalInfo: CVPersonalInfo;
  sections: CVSection[];
}

export default function TemplateMiniature({
  template,
  layout,
  customization,
  personalInfo,
  sections,
}: TemplateMiniatureProps): ReactElement {
  return (
    <div className="template-miniature-frame" aria-hidden="true">
      <div className="template-miniature-stage">
        <CVPreviewSheet
          template={template}
          layout={layout}
          customization={customization}
          personalInfo={personalInfo}
          sections={sections}
        />
      </div>
    </div>
  );
}
