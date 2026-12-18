export type CVTemplateId = 'classic' | 'minimal';
export type CVLayoutId = 'single' | 'two-column';

export interface CVTemplateDefinition {
  id: CVTemplateId;
  label: string;
  description: string;
}

export interface CVLayoutDefinition {
  id: CVLayoutId;
  label: string;
  description: string;
}

export interface CVDesign {
  template: CVTemplateId;
  layout: CVLayoutId;
}

export const CV_TEMPLATES: readonly CVTemplateDefinition[] = [
  {
    id: 'classic',
    label: 'Clásico',
    description: 'Azul corporativo y foto circular.',
  },
  {
    id: 'minimal',
    label: 'Minimalista',
    description: 'Paleta neutra y tipografía serif.',
  },
];

export const CV_LAYOUTS: readonly CVLayoutDefinition[] = [
  {
    id: 'single',
    label: 'Una columna',
    description: 'Todas las secciones a ancho completo.',
  },
  {
    id: 'two-column',
    label: 'Dos columnas',
    description: 'Columna lateral para habilidades, idiomas y certificaciones.',
  },
];

export const DEFAULT_CV_TEMPLATE: CVTemplateId = 'classic';
export const DEFAULT_CV_LAYOUT: CVLayoutId = 'single';

// Legacy combined template value used before style and layout were split.
const LEGACY_TWO_COLUMN_TEMPLATE = 'twocolumn';

export function normalizeTemplate(value: string | null | undefined): CVTemplateId {
  if (value === LEGACY_TWO_COLUMN_TEMPLATE) {
    return DEFAULT_CV_TEMPLATE;
  }
  return CV_TEMPLATES.some((template) => template.id === value)
    ? (value as CVTemplateId)
    : DEFAULT_CV_TEMPLATE;
}

export function normalizeLayout(value: string | null | undefined): CVLayoutId {
  return CV_LAYOUTS.some((layout) => layout.id === value)
    ? (value as CVLayoutId)
    : DEFAULT_CV_LAYOUT;
}

export function normalizeCVDesign(
  template: string | null | undefined,
  layout: string | null | undefined,
): CVDesign {
  const isLegacyTwoColumn = template === LEGACY_TWO_COLUMN_TEMPLATE;
  return {
    template: normalizeTemplate(template),
    layout: isLegacyTwoColumn ? 'two-column' : normalizeLayout(layout),
  };
}

export function getTemplateLabel(value: string): string {
  if (value === LEGACY_TWO_COLUMN_TEMPLATE) {
    return getTemplateLabel(DEFAULT_CV_TEMPLATE);
  }
  return CV_TEMPLATES.find((template) => template.id === value)?.label ?? value;
}

export function getLayoutLabel(value: string | null | undefined): string {
  const resolved = value || DEFAULT_CV_LAYOUT;
  return CV_LAYOUTS.find((layout) => layout.id === resolved)?.label ?? resolved;
}
