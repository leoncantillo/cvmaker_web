import type { Plan } from '../src/services/api/types';

export const LIFETIME: Plan = { isPremium: true, isLifetime: true, premiumUntil: null, cvLimit: null };
export const FREE: Plan = { isPremium: false, isLifetime: false, premiumUntil: null, cvLimit: 1 };
