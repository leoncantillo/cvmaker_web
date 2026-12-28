import type { CVPublication } from '../services/api/types';

export const DEFAULT_PUBLICATION: CVPublication = {
  isPublic: false,
  slug: null,
  showEmail: true,
  showPhone: false,
  showReferences: false,
};

export function readPublication(cv: Partial<CVPublication>): CVPublication {
  return {
    isPublic: cv.isPublic ?? DEFAULT_PUBLICATION.isPublic,
    slug: cv.slug ?? DEFAULT_PUBLICATION.slug,
    showEmail: cv.showEmail ?? DEFAULT_PUBLICATION.showEmail,
    showPhone: cv.showPhone ?? DEFAULT_PUBLICATION.showPhone,
    showReferences: cv.showReferences ?? DEFAULT_PUBLICATION.showReferences,
  };
}

export function publicPageUrl(slug: string): string {
  const { origin, pathname } = window.location;
  return `${origin}${pathname}#/p/${slug}`;
}
