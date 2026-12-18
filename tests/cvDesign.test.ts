import { describe, expect, it } from 'vitest';
import {
  DEFAULT_CV_CUSTOMIZATION,
  SIDEBAR_WIDTH_MAX,
  SIDEBAR_WIDTH_MIN,
  buildAccentVariables,
  buildCustomizationStyle,
  clampSidebarWidth,
  getDefaultAccent,
  getDefaultSectionSide,
  getEffectiveSidebarBackground,
  mixHexColors,
  normalizeCustomization,
  normalizePersonalInfoPlacement,
  normalizeSectionSide,
} from '../src/config/cv_design';

describe('cv_design', () => {
  it('assigns default section sides for two-column layout', () => {
    expect(getDefaultSectionSide('skills')).toBe('sidebar');
    expect(getDefaultSectionSide('languages')).toBe('sidebar');
    expect(getDefaultSectionSide('experience')).toBe('main');
    expect(getDefaultSectionSide('education')).toBe('main');
    expect(getDefaultSectionSide('certifications')).toBe('main');
    expect(getDefaultSectionSide('custom')).toBe('main');
  });

  it('normalizes explicit section sides and falls back to type defaults', () => {
    expect(normalizeSectionSide('sidebar', 'experience')).toBe('sidebar');
    expect(normalizeSectionSide('main', 'skills')).toBe('main');
    expect(normalizeSectionSide(undefined, 'skills')).toBe('sidebar');
    expect(normalizeSectionSide('invalid', 'languages')).toBe('sidebar');
    expect(normalizeSectionSide(null, 'certifications')).toBe('main');
  });

  it('clamps sidebar width between the allowed range', () => {
    expect(clampSidebarWidth(42)).toBe(42);
    expect(clampSidebarWidth('38')).toBe(38);
    expect(clampSidebarWidth(5)).toBe(SIDEBAR_WIDTH_MIN);
    expect(clampSidebarWidth(90)).toBe(SIDEBAR_WIDTH_MAX);
    expect(clampSidebarWidth('abc')).toBe(DEFAULT_CV_CUSTOMIZATION.sidebarWidth);
    expect(clampSidebarWidth(undefined)).toBe(
      DEFAULT_CV_CUSTOMIZATION.sidebarWidth,
    );
  });

  it('normalizes personal info placement', () => {
    expect(normalizePersonalInfoPlacement('sidebar')).toBe('sidebar');
    expect(normalizePersonalInfoPlacement('main')).toBe('main');
    expect(normalizePersonalInfoPlacement('header')).toBe('header');
    expect(normalizePersonalInfoPlacement('aside')).toBe('sidebar');
    expect(normalizePersonalInfoPlacement(undefined)).toBe('sidebar');
  });

  it('normalizes full customization objects and rejects invalid colors', () => {
    expect(normalizeCustomization(undefined)).toEqual(DEFAULT_CV_CUSTOMIZATION);
    expect(normalizeCustomization('invalid')).toEqual(DEFAULT_CV_CUSTOMIZATION);
    expect(normalizeCustomization({ sidebarWidth: 200 })).toEqual({
      ...DEFAULT_CV_CUSTOMIZATION,
      sidebarWidth: SIDEBAR_WIDTH_MAX,
    });

    expect(
      normalizeCustomization({
        sidebarWidth: 40,
        sidebarBackground: '#ABC123',
        accentColor: '#0F766E',
        personalInfoPlacement: 'header',
      }),
    ).toEqual({
      sidebarWidth: 40,
      sidebarBackground: '#abc123',
      accentColor: '#0f766e',
      personalInfoPlacement: 'header',
    });

    expect(
      normalizeCustomization({
        sidebarBackground: 'red',
        accentColor: '#fff',
        personalInfoPlacement: 'unknown',
      }),
    ).toEqual(DEFAULT_CV_CUSTOMIZATION);
  });

  it('builds accent and custom style CSS variables', () => {
    expect(mixHexColors('#000000', '#ffffff', 0.5)).toBe('#808080');
    expect(getDefaultAccent('classic')).toBe('#2563eb');
    expect(getDefaultAccent('minimal')).toBe('#111827');
    expect(getEffectiveSidebarBackground('classic', null)).toBe('#eff6ff');
    expect(getEffectiveSidebarBackground('minimal', '#0f766e')).toBe('#f9fafb');
    expect(getEffectiveSidebarBackground('classic', '#000000')).toBe('#e6e6e6');

    expect(
      buildAccentVariables('#2563eb')['--cv-accent'],
    ).toBe('#2563eb');

    expect(
      buildCustomizationStyle({
        sidebarWidth: 40,
        sidebarBackground: null,
        accentColor: null,
        personalInfoPlacement: 'sidebar',
      }),
    ).toEqual({ '--cv-sidebar-width': '40%' });

    const style = buildCustomizationStyle({
      sidebarWidth: 45,
      sidebarBackground: '#fef3c7',
      accentColor: '#0f766e',
      personalInfoPlacement: 'sidebar',
    });
    expect(style['--cv-sidebar-width']).toBe('45%');
    expect(style['--cv-accent']).toBe('#0f766e');
    expect(style['--cv-sidebar-bg']).toBe('#fef3c7');
    expect(style['--cv-sidebar-border']).toBeDefined();
    expect(style['--cv-sidebar-title']).toBe(style['--cv-accent-strong']);
  });
});
