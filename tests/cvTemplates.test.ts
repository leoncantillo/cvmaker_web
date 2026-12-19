import { describe, expect, it } from 'vitest';
import {
  CV_LAYOUTS,
  CV_TEMPLATES,
  DEFAULT_CV_LAYOUT,
  DEFAULT_CV_TEMPLATE,
  getLayoutLabel,
  getTemplateLabel,
  normalizeCVDesign,
  normalizeLayout,
  normalizeTemplate,
} from '../src/config/cv_templates';

describe('cv_templates', () => {
  it('exposes visual styles and layouts independently', () => {
    expect(CV_TEMPLATES.map((template) => template.id)).toEqual([
      'classic',
      'minimal',
      'modern',
      'leon',
    ]);
    expect(CV_LAYOUTS.map((layout) => layout.id)).toEqual([
      'single',
      'two-column',
      'ats',
    ]);
    expect(DEFAULT_CV_TEMPLATE).toBe('classic');
    expect(DEFAULT_CV_LAYOUT).toBe('single');
  });

  it('normalizes known and unknown template and layout values', () => {
    expect(normalizeTemplate('minimal')).toBe('minimal');
    expect(normalizeTemplate('legacy')).toBe('classic');
    expect(normalizeTemplate('')).toBe('classic');
    expect(normalizeTemplate(null)).toBe('classic');
    expect(normalizeTemplate(undefined)).toBe('classic');
    expect(normalizeLayout('two-column')).toBe('two-column');
    expect(normalizeLayout('ats')).toBe('ats');
    expect(normalizeLayout('grid')).toBe('single');
    expect(normalizeLayout(null)).toBe('single');
    expect(normalizeLayout(undefined)).toBe('single');
  });

  it('keeps style and layout combinations independent', () => {
    expect(normalizeCVDesign('classic', 'two-column')).toEqual({
      template: 'classic',
      layout: 'two-column',
    });
    expect(normalizeCVDesign('minimal', 'two-column')).toEqual({
      template: 'minimal',
      layout: 'two-column',
    });
    expect(normalizeCVDesign('minimal', 'single')).toEqual({
      template: 'minimal',
      layout: 'single',
    });
  });

  it('migrates the legacy twocolumn template value to classic style plus two-column layout', () => {
    expect(normalizeTemplate('twocolumn')).toBe('classic');
    expect(normalizeCVDesign('twocolumn', undefined)).toEqual({
      template: 'classic',
      layout: 'two-column',
    });
    expect(getTemplateLabel('twocolumn')).toBe('Clásico');
  });

  it('returns human readable labels with fallback to the raw value', () => {
    expect(getTemplateLabel('classic')).toBe('Clásico');
    expect(getTemplateLabel('minimal')).toBe('Minimalista');
    expect(getTemplateLabel('unknown')).toBe('unknown');
    expect(getLayoutLabel('single')).toBe('Una columna');
    expect(getLayoutLabel('two-column')).toBe('Dos columnas');
    expect(getLayoutLabel('ats')).toBe('ATS (Optimizado)');
    expect(getLayoutLabel(undefined)).toBe('Una columna');
    expect(getLayoutLabel('unknown')).toBe('unknown');
  });
});
