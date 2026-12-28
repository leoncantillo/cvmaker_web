import { adsConfig } from '../config/ads';

/** `unavailable`: Google had no ad to show. `blocked`: the browser did not let its script load. */
export type AdResult = 'viewed' | 'dismissed' | 'unavailable' | 'blocked';

interface RewardedAd {
  show: (callback: (result: { status: 'viewed' | 'dismissed' | 'error' }) => void) => void;
}

declare global {
  interface Window {
    adsbygoogle?: { push: (options: object) => unknown };
  }
}

const SCRIPT_URL = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js';
const AD_LOAD_TIMEOUT_MS = 15_000;

let script: Promise<boolean> | null = null;

/** Resolves to false when the script cannot load, which usually means an ad blocker. */
export function loadAdScript(): Promise<boolean> {
  const { client, isTest } = adsConfig;
  if (client === null) return Promise.resolve(false);

  script ??= new Promise((resolve) => {
    const element = document.createElement('script');
    element.async = true;
    element.crossOrigin = 'anonymous';
    element.src = `${SCRIPT_URL}?client=${encodeURIComponent(client)}`;
    if (isTest) element.setAttribute('data-adtest', 'on');
    element.onload = () => resolve(true);
    element.onerror = () => {
      element.remove();
      // The person may turn the blocker off and try again
      script = null;
      resolve(false);
    };
    document.head.append(element);
  });
  return script;
}

export function pushAd(options: object): void {
  // Google replaces the array with its own object once it has loaded
  const queue = (window.adsbygoogle ??= [] as object[]);
  queue.push(options);
}

async function showGoogleAd(): Promise<AdResult> {
  if (adsConfig.rewardedSlot === null) return 'unavailable';
  if (!(await loadAdScript())) return 'blocked';

  return new Promise((resolve) => {
    let isWaiting = true;
    const timeout = setTimeout(() => {
      isWaiting = false;
      resolve('unavailable');
    }, AD_LOAD_TIMEOUT_MS);

    pushAd({
      params: {
        google_ad_slot: adsConfig.rewardedSlot,
        google_ad_format: 'rewarded',
        google_ad_loaded_callback: (ad: RewardedAd | null) => {
          // An ad that arrives after giving up must not appear on its own
          if (!isWaiting) return;
          clearTimeout(timeout);
          if (!ad) {
            resolve('unavailable');
            return;
          }
          ad.show(({ status }) => resolve(status === 'error' ? 'unavailable' : status));
        },
      },
    });
  });
}

export async function showRewardedAd(): Promise<AdResult> {
  // Vite removes this branch, and the simulated ad with it, from builds without the variable
  if (import.meta.env.VITE_SIMULATED_ADS === 'true') {
    const { showSimulatedAd } = await import('./simulatedAd');
    return showSimulatedAd();
  }
  return showGoogleAd();
}
