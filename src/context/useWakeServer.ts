import { useEffect } from 'react';
import { apiClient } from '../services/api/client';

/** Starts waking the server while the person types, on the pages that are about to need it. */
export function useWakeServer(): void {
  useEffect(() => {
    apiClient.checkHealth().catch(() => undefined);
  }, []);
}
