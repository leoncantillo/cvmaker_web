import type { Plan } from '../services/api/types';

const DAY_MS = 24 * 60 * 60 * 1000;

/** CVs a premium account can have. The API decides it. */
export const MAX_CVS = 6;

/** An account without premium is deleted after these days. The API decides it. */
export const DAYS_WITHOUT_PREMIUM = 60;

/** When the account will be deleted, or null if it never had premium. */
export function getDeletionDate({ premiumUntil }: Plan): Date | null {
  return premiumUntil === null ? null : new Date(new Date(premiumUntil).getTime() + DAYS_WITHOUT_PREMIUM * DAY_MS);
}

const EXPIRY_NOTICE_MS = 5 * DAY_MS;

export function isAboutToExpire({ isPremium, isLifetime, premiumUntil }: Plan): boolean {
  if (!isPremium || isLifetime || premiumUntil === null) return false;
  return new Date(premiumUntil).getTime() - Date.now() < EXPIRY_NOTICE_MS;
}

const pesos = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 });

export function formatPrice(amount: number): string {
  return pesos.format(amount);
}

export function formatDate(date: Date): string {
  return date.toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' });
}

export function describePlan({ isPremium, isLifetime, premiumUntil }: Plan): string {
  if (isLifetime) return 'Premium de por vida';
  if (!isPremium || premiumUntil === null) return 'Sin premium';
  return `Premium hasta el ${formatDate(new Date(premiumUntil))}`;
}
