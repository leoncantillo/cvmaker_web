interface EnvironmentConfig {
  readonly apiUrl: string;
  /** null when donations through PayPal are not available */
  readonly paypalUrl: string | null;
}

const apiUrl = import.meta.env.VITE_API_URL?.trim();

if (apiUrl === undefined || apiUrl.length === 0) {
  throw new Error('VITE_API_URL must be configured.');
}

export const env: EnvironmentConfig = {
  apiUrl: apiUrl.replace(/\/$/, ''),
  paypalUrl: import.meta.env.VITE_PAYPAL_DONATE_URL?.trim() || null,
};
