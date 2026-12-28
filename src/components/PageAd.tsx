import { useEffect, useRef, useState, type ReactElement } from 'react';
import { adsConfig } from '../config/ads';
import { loadAdScript, pushAd } from '../services/ads';

const isSimulated = import.meta.env.VITE_SIMULATED_ADS === 'true';

/** Ad beside or below a shared CV. It takes no space when there is no ad to show. */
export default function PageAd({ position }: { position: 'left' | 'right' | 'end' }): ReactElement | null {
  const [isBlocked, setIsBlocked] = useState(false);
  const isRequested = useRef(false);

  useEffect(() => {
    if (isSimulated || isRequested.current) return;
    isRequested.current = true;
    loadAdScript()
      .then((isLoaded) => {
        if (isLoaded) pushAd({});
        else setIsBlocked(true);
      })
      .catch(() => setIsBlocked(true));
  }, []);

  if (isBlocked) return null;

  return (
    <aside className={`public-ad public-ad--${position}`} aria-label="Publicidad">
      <span className="public-ad-label">Publicidad</span>
      {isSimulated ? (
        <div className="public-ad-unit public-ad-unit--simulated">Anuncio simulado</div>
      ) : (
        <ins
          className="adsbygoogle public-ad-unit"
          data-ad-client={adsConfig.client ?? undefined}
          data-ad-slot={adsConfig.pageSlot ?? undefined}
        />
      )}
    </aside>
  );
}
