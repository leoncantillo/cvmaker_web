import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import CVPreviewSheet from '../src/components/CVPreviewSheet';
import { CV_LAYOUTS, CV_TEMPLATES } from '../src/config/cv_templates';
import { SAMPLE_CV_DATA } from '../src/config/sample_cv';

describe('ATS compliance across all templates and layouts', () => {
  const combinations = CV_TEMPLATES.flatMap((tpl) =>
    CV_LAYOUTS.map((layout) => ({ template: tpl.id, layout: layout.id })),
  );

  it.each(combinations)(
    'renders $template ($layout) with semantic ATS-friendly structure',
    ({ template, layout }) => {
      const { container } = render(
        <CVPreviewSheet
          template={template}
          layout={layout}
          personalInfo={SAMPLE_CV_DATA.personalInfo}
          sections={SAMPLE_CV_DATA.sections}
        />,
      );

      const sheet = container.querySelector('article.a4-sheet');
      expect(sheet).not.toBeNull();
      expect(sheet).toHaveAttribute('data-ats-compliant', 'true');

      // Proper heading hierarchy: h1 (name) -> h2 (sections) -> h3 (roles/items)
      expect(sheet?.querySelectorAll('h1')).toHaveLength(1);
      expect(sheet?.querySelector('h1')).toHaveTextContent('Sofía Martínez');
      expect(sheet?.querySelectorAll('h2').length).toBeGreaterThanOrEqual(4);
      expect(sheet?.querySelectorAll('h3').length).toBeGreaterThanOrEqual(2);

      // Semantic sections and skills list
      expect(sheet?.querySelectorAll('section').length).toBe(
        SAMPLE_CV_DATA.sections.length,
      );
      expect(sheet?.querySelector('ul.a4-skills-list')).not.toBeNull();
      expect(
        sheet?.querySelectorAll('ul.a4-skills-list li.a4-skill-tag').length,
      ).toBeGreaterThan(0);

      // No tables or canvas elements that break ATS parsers
      expect(sheet?.querySelector('table')).toBeNull();
      expect(sheet?.querySelector('canvas')).toBeNull();

      // Selectable text links for contact details
      expect(sheet?.querySelector('a[href^="mailto:"]')).not.toBeNull();
      expect(sheet?.querySelector('a[href^="tel:"]')).not.toBeNull();
      expect(sheet?.querySelector('a[href^="https://"]')).not.toBeNull();

      // Decorative icons hidden from text extractors / screen readers
      const icons = sheet?.querySelectorAll('svg') ?? [];
      icons.forEach((svg) => {
        expect(svg).toHaveAttribute('aria-hidden', 'true');
      });

      // Strict ATS layout variant rules
      if (layout === 'ats') {
        expect(sheet).toHaveAttribute('data-ats-mode', 'strict');
        expect(sheet?.querySelector('.a4-sidebar')).toBeNull();
        expect(sheet?.querySelector('img')).toBeNull();
        expect(sheet?.querySelectorAll('svg')).toHaveLength(0);
      } else {
        expect(sheet).toHaveAttribute('data-ats-mode', 'standard');
      }

      // Linear DOM reading order in two-column layouts: main precedes sidebar
      if (layout === 'two-column') {
        const main = sheet?.querySelector('.a4-sections');
        const sidebar = sheet?.querySelector('.a4-sidebar');
        expect(main).not.toBeNull();
        expect(sidebar).not.toBeNull();
        if (main && sidebar) {
          const position = main.compareDocumentPosition(sidebar);
          expect(position & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
        }
      }
    },
  );
});
