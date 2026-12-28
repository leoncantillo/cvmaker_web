import type { ReactElement } from 'react';
import { useMediaQuery } from '../context/useMediaQuery';
import PageAd from './PageAd';

/** Wide enough for the CV and a 160 px ad on each side. Must match PublicCV.scss. */
const SIDE_ADS_QUERY = '(min-width: 1340px)';

export default function PublicAds(): ReactElement {
  const hasSides = useMediaQuery(SIDE_ADS_QUERY);
  // Only the visible ones are created: Google does not allow requesting hidden ads
  return hasSides ? <><PageAd key="left" position="left" /><PageAd key="right" position="right" /></> : <PageAd key="end" position="end" />;
}
