import type { GenericSectionItem } from '../services/api/types';

/** Suggestions only: any other language can be typed. */
export const LANGUAGE_NAMES = [
  'Español', 'Inglés', 'Portugués', 'Francés', 'Alemán', 'Italiano', 'Mandarín', 'Japonés',
  'Coreano', 'Ruso', 'Árabe', 'Hindi', 'Neerlandés', 'Polaco', 'Sueco', 'Noruego', 'Danés',
  'Finés', 'Griego', 'Turco', 'Hebreo', 'Rumano', 'Checo', 'Húngaro', 'Ucraniano', 'Catalán',
  'Gallego', 'Euskera', 'Quechua', 'Aimara', 'Guaraní', 'Wayuunaiki', 'Náhuatl',
  'Lengua de Señas Colombiana', 'Latín',
];

export const LANGUAGE_LEVEL_OPTIONS = [
  { value: 'Nativo', label: 'Nativo' },
  { value: 'C2 Dominio', label: 'C2 · Dominio' },
  { value: 'C1 Avanzado', label: 'C1 · Avanzado' },
  { value: 'B2 Intermedio alto', label: 'B2 · Intermedio alto' },
  { value: 'B1 Intermedio', label: 'B1 · Intermedio' },
  { value: 'A2 Básico', label: 'A2 · Básico' },
  { value: 'A1 Principiante', label: 'A1 · Principiante' },
];

/** Matches earlier free text such as "nativo" or "C1"; undefined when it is something else. */
export function matchLanguageLevel(value: string): string | undefined {
  const text = value.trim().toLowerCase();
  return LANGUAGE_LEVEL_OPTIONS.find(({ value: option }) => {
    const known = option.toLowerCase();
    return text === known || (/^[abc][12]$/.test(text) && known.startsWith(text));
  })?.value;
}

/** The CV editor used to store edited languages in the generic name and detail fields. */
export function readLanguage(item: GenericSectionItem): { language: string; proficiency: string } {
  return {
    language: item.name || item.title || item.language || '',
    proficiency: item.issuer || item.proficiency || '',
  };
}
