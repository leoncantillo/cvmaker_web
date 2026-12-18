import { describe, expect, it } from 'vitest';
import {
  CV_TEMPLATES,
  DEFAULT_CV_TEMPLATE,
  getTemplateLabel,
  normalizeTemplate,
} from '../src/config/cv_templates';

describe('cv_templates', () => {
  it('exposes the supported templates', () => {
    expect(CV_TEMPLATES.map((template) => template.id)).toEqual(['classic', 'minimal', 'twocolumn']);
    expect(DEFAULT_CV_TEMPLATE).toBe('classic');
  });

  it('normalizes known and unknown template values', () => {
    expect(normalizeTemplate('minimal')).toBe('minimal');
    expect(normalizeTemplate('twocolumn')).toBe('twocolumn');
    expect(normalizeTemplate('legacy')).toBe('classic');
    expect(normalizeTemplate('')).toBe('classic');
    expect(normalizeTemplate(null)).toBe('classic');
    expect(normalizeTemplate(undefined)).toBe('classic');
  });

  it('returns human readable labels with fallback to the raw value', () => {
    expect(getTemplateLabel('classic')).toBe('Clásico');
    expect(getTemplateLabel('minimal')).toBe('Minimalista');
    expect(getTemplateLabel('twocolumn')).toBe('Dos columnas');
    expect(getTemplateLabel('unknown')).toBe('unknown');
  });
});
