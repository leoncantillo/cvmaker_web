/** The free server sleeps when nobody uses it, and takes about half a minute to answer again. */
const SLOW_MS = 4000;

let slowCount = 0;
const listeners = new Set<() => void>();

function change(amount: number): void {
  slowCount += amount;
  listeners.forEach((listener) => listener());
}

/** Call it when a request starts, and the returned function when it ends. */
export function trackRequest(): () => void {
  let isSlow = false;
  const timer = setTimeout(() => {
    isSlow = true;
    change(1);
  }, SLOW_MS);
  return () => {
    clearTimeout(timer);
    if (isSlow) change(-1);
  };
}

export function hasSlowRequests(): boolean {
  return slowCount > 0;
}

export function subscribeToSlowRequests(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
