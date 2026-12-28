import { ApiError } from './api/client';

/** Message for the person; the ones of the API are already in Spanish. */
export function readError(err: unknown): string {
  return err instanceof ApiError && err.status > 0
    ? err.message
    : 'No se pudo conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.';
}
