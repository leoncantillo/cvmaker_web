import type { CVTemplateId } from './cv_templates';

export type CVPersonalInfoPlacement = 'sidebar' | 'main' | 'header';
export type CVSectionSide = 'sidebar' | 'main';

export interface CVDesignCustomization {
  sidebarWidth: number;
  sidebarBackground: string | null;
  accentColor: string | null;
  personalInfoPlacement: CVPersonalInfoPlacement;
}

export interface CVPersonalInfoPlacementOption {
  id: CVPersonalInfoPlacement;
  label: string;
  description: string;
}

export const SIDEBAR_WIDTH_MIN = 22;
export const SIDEBAR_WIDTH_MAX = 50;
export const DEFAULT_SIDEBAR_WIDTH = 35;

export const DEFAULT_CV_CUSTOMIZATION: CVDesignCustomization = {
  sidebarWidth: DEFAULT_SIDEBAR_WIDTH,
  sidebarBackground: null,
  accentColor: null,
  personalInfoPlacement: 'sidebar',
};

export const PERSONAL_INFO_PLACEMENTS: readonly CVPersonalInfoPlacementOption[] = [
  {
    id: 'sidebar',
    label: 'Columna lateral',
    description: 'Junto a las secciones laterales.',
  },
  {
    id: 'main',
    label: 'Columna principal',
    description: 'Al inicio de la columna principal.',
  },
  {
    id: 'header',
    label: 'Cabecera superior',
    description: 'Ancho completo sobre las dos columnas.',
  },
];

const DEFAULT_TEMPLATE_ACCENTS: Record<CVTemplateId, string> = {
  classic: '#2563eb',
  minimal: '#111827',
};

const DEFAULT_TEMPLATE_SIDEBAR_BG: Record<CVTemplateId, string> = {
  classic: '#eff6ff',
  minimal: '#f9fafb',
};

// Sections that start on the sidebar when the CV uses two columns.
// Personal info is handled separately through personalInfoPlacement.
const DEFAULT_SIDEBAR_SECTION_TYPES = new Set(['skills', 'languages']);

export function getDefaultSectionSide(type: string): CVSectionSide {
  return DEFAULT_SIDEBAR_SECTION_TYPES.has(type) ? 'sidebar' : 'main';
}

export function normalizeSectionSide(
  value: unknown,
  type: string,
): CVSectionSide {
  return value === 'sidebar' || value === 'main'
    ? value
    : getDefaultSectionSide(type);
}

export function normalizeHexColor(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return /^#[0-9a-fA-F]{6}$/.test(trimmed) ? trimmed.toLowerCase() : null;
}

export function clampSidebarWidth(value: unknown): number {
  const numeric =
    typeof value === 'number'
      ? value
      : typeof value === 'string' && value.trim() !== ''
        ? Number(value)
        : Number.NaN;

  if (!Number.isFinite(numeric)) return DEFAULT_SIDEBAR_WIDTH;
  return Math.round(
    Math.min(SIDEBAR_WIDTH_MAX, Math.max(SIDEBAR_WIDTH_MIN, numeric)),
  );
}

export function normalizePersonalInfoPlacement(
  value: unknown,
): CVPersonalInfoPlacement {
  return PERSONAL_INFO_PLACEMENTS.some((option) => option.id === value)
    ? (value as CVPersonalInfoPlacement)
    : DEFAULT_CV_CUSTOMIZATION.personalInfoPlacement;
}

export function normalizeCustomization(value: unknown): CVDesignCustomization {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return { ...DEFAULT_CV_CUSTOMIZATION };
  }

  const raw = value as Record<string, unknown>;
  return {
    sidebarWidth: clampSidebarWidth(raw['sidebarWidth']),
    sidebarBackground: normalizeHexColor(raw['sidebarBackground']),
    accentColor: normalizeHexColor(raw['accentColor']),
    personalInfoPlacement: normalizePersonalInfoPlacement(
      raw['personalInfoPlacement'],
    ),
  };
}

function hexToRgb(hex: string): [number, number, number] {
  return [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16),
  ];
}

function channelToHex(channel: number): string {
  return Math.round(Math.min(255, Math.max(0, channel)))
    .toString(16)
    .padStart(2, '0');
}

/** Mixes a base color with a target color. targetWeight is between 0 and 1. */
export function mixHexColors(
  base: string,
  target: string,
  targetWeight: number,
): string {
  const [br, bg, bb] = hexToRgb(base);
  const [tr, tg, tb] = hexToRgb(target);
  const weight = Math.min(1, Math.max(0, targetWeight));
  const r = br * (1 - weight) + tr * weight;
  const g = bg * (1 - weight) + tg * weight;
  const b = bb * (1 - weight) + tb * weight;
  return `#${channelToHex(r)}${channelToHex(g)}${channelToHex(b)}`;
}

export function getDefaultAccent(template: CVTemplateId): string {
  return DEFAULT_TEMPLATE_ACCENTS[template];
}

export function getEffectiveSidebarBackground(
  template: CVTemplateId,
  accentColor: string | null,
): string {
  if (template === 'classic' && accentColor) {
    return mixHexColors(accentColor, '#ffffff', 0.9);
  }
  return DEFAULT_TEMPLATE_SIDEBAR_BG[template];
}

export function buildAccentVariables(accent: string): Record<string, string> {
  return {
    '--cv-accent': accent,
    '--cv-accent-strong': mixHexColors(accent, '#000000', 0.3),
    '--cv-accent-soft': mixHexColors(accent, '#ffffff', 0.9),
    '--cv-accent-border': mixHexColors(accent, '#ffffff', 0.7),
  };
}

export function buildCustomizationStyle(
  customization: CVDesignCustomization,
): Record<string, string> {
  const variables: Record<string, string> = {
    '--cv-sidebar-width': `${customization.sidebarWidth}%`,
  };

  if (customization.accentColor) {
    Object.assign(variables, buildAccentVariables(customization.accentColor));
    variables['--cv-sidebar-title'] = variables['--cv-accent-strong'] ?? customization.accentColor;
  }

  if (customization.sidebarBackground) {
    variables['--cv-sidebar-bg'] = customization.sidebarBackground;
    variables['--cv-sidebar-border'] = mixHexColors(
      customization.sidebarBackground,
      '#000000',
      0.12,
    );
  }

  return variables;
}
