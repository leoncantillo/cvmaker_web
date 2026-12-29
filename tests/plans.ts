import type { Plan } from '../src/services/api/types';

export const LIFETIME: Plan = { isPremium: true, isLifetime: true, premiumUntil: null };
export const NO_PREMIUM: Plan = { isPremium: false, isLifetime: false, premiumUntil: null };
