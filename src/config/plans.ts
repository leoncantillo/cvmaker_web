import type { Plan } from '../services/api/types';

/** Days without signing in or receiving visits before the CV of a free account is deleted. */
export const FREE_ACCOUNT_DAYS = 60;

export function canCreateCV(plan: Plan | undefined, cvCount: number): boolean {
  const limit = plan ? plan.cvLimit : 1;
  return limit === null || cvCount < limit;
}

export function describePlan({ isPremium, isLifetime, premiumUntil }: Plan): string {
  if (isLifetime) return 'Premium de por vida';
  if (!isPremium || premiumUntil === null) return 'Cuenta gratis';
  const date = new Date(premiumUntil).toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' });
  return `Premium hasta el ${date}`;
}
