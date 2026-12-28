import { useEffect } from 'react';

const BLOCKED_EVENTS = ['copy', 'cut', 'contextmenu', 'dragstart', 'selectstart'] as const;
/** Copy, cut, select all, save, print and view source. */
const BLOCKED_KEYS = new Set(['c', 'x', 'a', 's', 'p', 'u']);

/** Makes copying the page harder. It cannot prevent screenshots. */
export function useCopyProtection(): void {
  useEffect(() => {
    const block = (event: Event): void => {
      event.preventDefault();
    };
    const blockShortcut = (event: KeyboardEvent): void => {
      if ((event.ctrlKey || event.metaKey) && BLOCKED_KEYS.has(event.key.toLowerCase())) {
        event.preventDefault();
      }
    };

    for (const name of BLOCKED_EVENTS) document.addEventListener(name, block);
    document.addEventListener('keydown', blockShortcut);
    return () => {
      for (const name of BLOCKED_EVENTS) document.removeEventListener(name, block);
      document.removeEventListener('keydown', blockShortcut);
    };
  }, []);
}
