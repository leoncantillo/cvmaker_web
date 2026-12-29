import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    // The slowest pages take several seconds on a busy computer
    testTimeout: 15_000,
    setupFiles: ['./tests/setup.ts'],
    // Fixed, so the result does not depend on the .env.local of each computer
    env: { VITE_API_URL: 'http://localhost:3000', VITE_PAYPAL_DONATE_URL: '' },
  },
});
