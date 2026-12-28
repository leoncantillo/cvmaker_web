import { apiClient } from '../services/api/client';
import { guestStore, type CVStore } from '../services/guestCv';
import { useAuth } from './useAuth';

/** CVs live in the account, or in this browser for those who do not have one. */
export function useCVStore(): { store: CVStore; isGuest: boolean } {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? { store: apiClient, isGuest: false } : { store: guestStore, isGuest: true };
}
