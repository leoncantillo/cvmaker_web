import { useSyncExternalStore, type ReactElement } from 'react';
import { hasSlowRequests, subscribeToSlowRequests } from '../services/slowRequests';

/** Explains the wait, whatever the page that is waiting. */
export default function SlowServerNotice(): ReactElement {
  const isSlow = useSyncExternalStore(subscribeToSlowRequests, hasSlowRequests);
  return (
    <div className="slow-server no-print" role="status">
      {isSlow && <p>El servidor se está activando. Puede tardar cerca de un minuto.</p>}
    </div>
  );
}
