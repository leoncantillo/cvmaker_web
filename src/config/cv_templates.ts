export type CVLayoutId = 'single' | 'two-column';

export type CVTemplateCategory =
  | 'profesional'
  | 'minimalista'
  | 'moderno'
  | 'ejecutivo'
  | 'creativo';

export interface CVTemplateCategoryOption {
  id: CVTemplateCategory;
  label: string;
}

export const TEMPLATE_CATEGORIES: readonly CVTemplateCategoryOption[] = [
  { id: 'profesional', label: 'Profesional' },
  { id: 'minimalista', label: 'Minimalista' },
  { id: 'moderno', label: 'Moderno' },
  { id: 'ejecutivo', label: 'Ejecutivo' },
  { id: 'creativo', label: 'Creativo' },
];

export interface CVTemplateDefinition {
  id: string;
  label: string;
  category: CVTemplateCategory;
  description: string;
  defaultAccent: string;
  defaultSidebarBg: string;
  recommendedLayout: CVLayoutId;
  tintSidebarFromAccent?: boolean;
}

export const CV_TEMPLATES = [
  {
    id: 'classic',
    label: 'Clásico',
    category: 'profesional',
    description: 'Azul corporativo, jerarquía clara y foto circular.',
    defaultAccent: '#2563eb',
    defaultSidebarBg: '#eff6ff',
    recommendedLayout: 'single',
    tintSidebarFromAccent: true,
  },
  {
    id: 'minimal',
    label: 'Minimalista',
    category: 'minimalista',
    description: 'Paleta neutra, líneas finas y tipografía serif.',
    defaultAccent: '#111827',
    defaultSidebarBg: '#f9fafb',
    recommendedLayout: 'single',
  },
  {
    id: 'modern',
    label: 'Moderno',
    category: 'moderno',
    description: 'Acento turquesa, cabecera limpia y bloques definidos.',
    defaultAccent: '#0f766e',
    defaultSidebarBg: '#f0fdfa',
    recommendedLayout: 'two-column',
    tintSidebarFromAccent: true,
  },
  {
    id: 'executive',
    label: 'Ejecutivo',
    category: 'ejecutivo',
    description: 'Tono pizarra sobrio con títulos editoriales de alto contraste.',
    defaultAccent: '#1e293b',
    defaultSidebarBg: '#f1f5f9',
    recommendedLayout: 'single',
  },
  {
    id: 'creative',
    label: 'Creativo',
    category: 'creativo',
    description: 'Acento terracota expresivo y badges redondeados.',
    defaultAccent: '#c2410c',
    defaultSidebarBg: '#fff7ed',
    recommendedLayout: 'two-column',
    tintSidebarFromAccent: true,
  },
  {
    id: 'tech',
    label: 'Tech',
    category: 'moderno',
    description: 'Índigo técnico, diseño compacto y etiquetas de habilidades.',
    defaultAccent: '#4f46e5',
    defaultSidebarBg: '#eef2ff',
    recommendedLayout: 'two-column',
    tintSidebarFromAccent: true,
  },
  {
    id: 'leon',
    label: 'Ámbar Editorial',
    category: 'profesional',
    description:
      'Barra superior dorada, títulos con resaltado desplazado y columna lateral derecha.',
    defaultAccent: '#d99b16',
    defaultSidebarBg: '#ffffff',
    recommendedLayout: 'two-column',
  },
] as const satisfies readonly CVTemplateDefinition[];

export type CVTemplateId = (typeof CV_TEMPLATES)[number]['id'];

export interface CVLayoutDefinition {
  id: CVLayoutId;
  label: string;
  description: string;
}

export interface CVDesign {
  template: CVTemplateId;
  layout: CVLayoutId;
}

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

export function getTemplateDefinition(
  value: string | null | undefined,
): (typeof CV_TEMPLATES)[number] {
  const normalized = normalizeTemplate(value);
  return (
    CV_TEMPLATES.find((template) => template.id === normalized) ??
    CV_TEMPLATES[0]
  );
}

export function getCategoryLabel(category: CVTemplateCategory): string {
  return (
    TEMPLATE_CATEGORIES.find((item) => item.id === category)?.label ?? category
  );
}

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
