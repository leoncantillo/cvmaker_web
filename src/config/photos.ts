import { env } from './env';

/** Uploaded photos are stored as paths of the API; the rest are already complete addresses. */
export function resolvePhotoUrl(photoUrl: string | null | undefined): string | null {
  if (!photoUrl) return null;
  return /^(https?:|data:|blob:|\/assets\/|\/src\/|\.\/)/.test(photoUrl) ? photoUrl : `${env.apiUrl}${photoUrl}`;
}
