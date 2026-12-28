/** Google AdSense identifiers. Without them the site shows no ads. */
export const adsConfig = {
  client: import.meta.env.VITE_ADSENSE_CLIENT?.trim() || null,
  rewardedSlot: import.meta.env.VITE_ADSENSE_REWARDED_SLOT?.trim() || null,
  pageSlot: import.meta.env.VITE_ADSENSE_PAGE_SLOT?.trim() || null,
  /** Google records no impressions while this is on. */
  isTest: import.meta.env.VITE_ADSENSE_TEST === 'true',
};

export const hasPageAds =
  import.meta.env.VITE_SIMULATED_ADS === 'true' || (adsConfig.client !== null && adsConfig.pageSlot !== null);
