import { DEFAULT_CV_LAYOUT, DEFAULT_CV_TEMPLATE } from '../config/cv_templates';
import { normalizeCustomization } from '../config/cv_design';
import { ApiError, type ApiClient } from './api/client';
import type { CV, CVPersonalInfo, CVSection, GenericSectionItem, ProfileLink } from './api/types';
import { readStorage, removeStorage, writeStorage } from './storage';

/** What the pages need to work with CVs, wherever they are kept. */
export type CVStore = Pick<
  ApiClient,
  'listCVs' | 'createCV' | 'getCV' | 'updateCV' | 'duplicateCV' | 'deleteCV'
>;

export type CVContent = Pick<CV, 'title' | 'template' | 'layout' | 'personalInfo' | 'sections'> & {
  design?: CV['design'] | undefined;
};

interface StoredGuestCV {
  lastUsed: string;
  cv: CV;
}

export const GUEST_CV_ID = 'local';
export const GUEST_CV_DAYS = 60;

const STORAGE_KEY = 'cvmaker_guest_cv';
const DAY_MS = 24 * 60 * 60 * 1000;
const EMBEDDED_PHOTO = /^data:image\/(?:jpeg|png);base64,[A-Za-z0-9+/]+={0,2}$/;

const GUEST_SECTIONS: [type: string, title: string, visible: boolean][] = [
  ['summary', 'Perfil Profesional', true],
  ['experience', 'Experiencia Laboral', true],
  ['education', 'Formación Académica', true],
  ['skills', 'Habilidades', true],
  ['languages', 'Idiomas', true],
  ['certifications', 'Certificaciones', false],
  ['projects', 'Proyectos', false],
  ['achievements', 'Logros', false],
  ['references', 'Referencias', false],
];

/** Stored data and opened files are not trusted: every field is checked when it is read. */
type RawData = Partial<Record<
  | 'lastUsed' | 'cv' | 'createdAt' | 'updatedAt'
  | 'title' | 'template' | 'layout' | 'design' | 'personalInfo' | 'sections'
  | 'fullName' | 'headline' | 'email' | 'phone' | 'location' | 'photoUrl' | 'links' | 'label' | 'url'
  | 'id' | 'type' | 'visible' | 'paginationRule' | 'column' | 'content' | 'items',
  unknown
>>;

function isRecord(value: unknown): value is RawData {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function text(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function readLinks(value: unknown): ProfileLink[] {
  if (!Array.isArray(value)) return [];
  return value.filter(isRecord).map((link) => ({ label: text(link.label), url: text(link.url) }));
}

function readPersonalInfo(value: RawData): CVPersonalInfo {
  const photoUrl = text(value.photoUrl);
  return {
    fullName: text(value.fullName),
    headline: text(value.headline),
    email: text(value.email),
    phone: text(value.phone),
    location: text(value.location),
    photoUrl: EMBEDDED_PHOTO.test(photoUrl) ? photoUrl : null,
    links: readLinks(value.links),
  };
}

function readSection(section: RawData, index: number): CVSection {
  const items: unknown[] = Array.isArray(section.items) ? section.items : [];
  return {
    id: text(section.id) || `sec-${index}`,
    type: text(section.type) || 'custom',
    title: text(section.title),
    visible: section.visible !== false,
    paginationRule: section.paginationRule === 'avoid-break' ? 'avoid-break' : 'break',
    ...(section.column === 'sidebar' || section.column === 'main' ? { column: section.column } : {}),
    ...(typeof section.content === 'string' ? { content: section.content } : {}),
    items: items.filter(isRecord).map(
      (item): GenericSectionItem =>
        Object.fromEntries(
          Object.entries(item).filter(([, field]) => ['string', 'boolean'].includes(typeof field)),
        ),
    ),
  };
}

/** Keeps only the known fields: a copy opened from a file may have been altered. */
export function readContent(value: unknown): CVContent | null {
  if (!isRecord(value) || !isRecord(value.personalInfo) || !Array.isArray(value.sections)) return null;
  return {
    title: text(value.title) || 'Mi Currículum',
    template: text(value.template) || DEFAULT_CV_TEMPLATE,
    layout: text(value.layout) || DEFAULT_CV_LAYOUT,
    design: normalizeCustomization(value.design),
    personalInfo: readPersonalInfo(value.personalInfo),
    sections: value.sections.filter(isRecord).map(readSection),
  };
}

function parse(json: string | null): unknown {
  if (json === null) return null;
  try {
    return JSON.parse(json) as unknown;
  } catch {
    return null;
  }
}

export function readGuestCV(): CV | null {
  const stored = parse(readStorage(STORAGE_KEY));
  if (!isRecord(stored) || !isRecord(stored.cv)) return null;
  const content = readContent(stored.cv);
  if (!content) return null;
  return {
    ...content,
    design: content.design ?? null,
    id: GUEST_CV_ID,
    userId: '',
    createdAt: text(stored.cv.createdAt),
    updatedAt: text(stored.cv.updatedAt),
  };
}

function write(content: CVContent, createdAt?: string): CV {
  const now = new Date().toISOString();
  const cv: CV = { ...content, design: content.design ?? null, id: GUEST_CV_ID, userId: '', createdAt: createdAt ?? now, updatedAt: now };
  const stored: StoredGuestCV = { lastUsed: now, cv };
  if (!writeStorage(STORAGE_KEY, JSON.stringify(stored))) {
    throw new ApiError(
      'STORAGE_UNAVAILABLE',
      'Este navegador no permite guardar tu CV. Desactiva el modo privado, libera espacio o crea una cuenta gratis.',
      0,
    );
  }
  return cv;
}

export function deleteGuestCV(): void {
  removeStorage(STORAGE_KEY);
}

/** Runs when the app opens: deletes a CV unused for too long, or notes that it is still in use. */
export function refreshGuestCV(now = Date.now()): void {
  const stored = parse(readStorage(STORAGE_KEY));
  if (!isRecord(stored)) return;
  const lastUsed = Date.parse(text(stored.lastUsed));
  if (now - lastUsed > GUEST_CV_DAYS * DAY_MS) {
    deleteGuestCV();
    return;
  }
  writeStorage(STORAGE_KEY, JSON.stringify({ ...stored, lastUsed: new Date(now).toISOString() }));
}

export function replaceGuestCV(content: CVContent): CV {
  return write(content);
}

function requireGuestCV(): CV {
  const cv = readGuestCV();
  // Also stops another open tab from bringing back a CV that was deleted or moved to an account
  if (!cv) throw new ApiError('NOT_FOUND', 'Este CV ya no está guardado en este navegador.', 404);
  return cv;
}

/** Works at once, so a pending change can still be saved while the page closes. */
function run<T>(action: () => T): Promise<T> {
  return new Promise((resolve) => { resolve(action()); });
}

function limitReached(): never {
  throw new ApiError('CV_LIMIT', 'Sin cuenta puedes tener un solo CV.', 403);
}

/** Keeps the only CV of someone without an account in the browser. Nothing is sent to the API. */
export const guestStore: CVStore = {
  listCVs: () => run(() => {
    const cv = readGuestCV();
    return { cvs: cv ? [cv] : [] };
  }),
  createCV: (title = 'Mi Currículum') => run(() => {
    if (readGuestCV()) limitReached();
    const sections = GUEST_SECTIONS.map(([type, sectionTitle, visible]) => ({
      id: `sec-${type}`, type, title: sectionTitle, visible, paginationRule: 'break', items: [],
    }));
    const content = readContent({ title, personalInfo: {}, sections });
    if (!content) throw new Error('The default CV is not valid');
    return { cv: write(content) };
  }),
  getCV: () => run(() => ({ cv: requireGuestCV() })),
  updateCV: (_id, data) => run(() => {
    const current = requireGuestCV();
    const content = readContent({ ...current, ...data });
    if (!content) throw new ApiError('VALIDATION_ERROR', 'El contenido del CV no es válido.', 400);
    return { cv: write(content, current.createdAt) };
  }),
  duplicateCV: () => run(limitReached),
  deleteCV: (id) => run(() => {
    deleteGuestCV();
    return { success: true, id };
  }),
};
