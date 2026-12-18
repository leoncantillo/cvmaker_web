export type CVTemplateId = 'classic' | 'minimal' | 'twocolumn';

export interface CVTemplateDefinition {
  id: CVTemplateId;
  label: string;
  description: string;
}

export const CV_TEMPLATES: readonly CVTemplateDefinition[] = [
  {
    id: 'classic',
    label: 'Clásico',
    description: 'Una columna, azul corporativo y foto circular.',
  },
  {
    id: 'minimal',
    label: 'Minimalista',
    description: 'Una columna, paleta neutra y tipografía serif.',
  },
  {
    id: 'twocolumn',
    label: 'Dos columnas',
    description: 'Columna lateral para habilidades, idiomas y certificaciones.',
  },
];

export const DEFAULT_CV_TEMPLATE: CVTemplateId = 'classic';

const TEMPLATE_IDS = new Set<string>(CV_TEMPLATES.map((template) => template.id));

export function normalizeTemplate(value: string | null | undefined): CVTemplateId {
  return value && TEMPLATE_IDS.has(value) ? (value as CVTemplateId) : DEFAULT_CV_TEMPLATE;
}

export function getTemplateLabel(value: string): string {
  return CV_TEMPLATES.find((template) => template.id === value)?.label ?? value;
}
