/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL: string;
  readonly VITE_PAYPAL_DONATE_URL?: string;
  readonly VITE_SIMULATED_ADS?: string;
  readonly VITE_ADSENSE_CLIENT?: string;
  readonly VITE_ADSENSE_REWARDED_SLOT?: string;
  readonly VITE_ADSENSE_PAGE_SLOT?: string;
  readonly VITE_ADSENSE_TEST?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
