import { apiClient } from '../services/api/client';
import { guestStore, type CVStore } from '../services/guestCv';
import { useAuth } from './useAuth';

/** CVs live in the account with premium, and in this browser for everyone else. */
export function useCVStore(): { store: CVStore; isGuest: boolean } {
  const { user } = useAuth();
  return user?.plan.isPremium ? { store: apiClient, isGuest: false } : { store: guestStore, isGuest: true };
}
