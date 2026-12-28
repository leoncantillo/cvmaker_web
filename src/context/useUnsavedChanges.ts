import { useEffect } from 'react';
import { useBlocker } from 'react-router-dom';
import { confirmLeave, hasUnsavedChanges, setUnsavedMessage } from '../services/unsavedChanges';

/** Warns before a link, the back button, a reload or closing the tab discards typed data. */
export function useUnsavedChanges(isDirty: boolean, message: string): void {
  useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent): void => {
      event.preventDefault();
    };
    setUnsavedMessage(message);
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      setUnsavedMessage(null);
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [isDirty, message]);

  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      hasUnsavedChanges() && currentLocation.pathname !== nextLocation.pathname,
  );

  useEffect(() => {
    if (blocker.state !== 'blocked') return;
    if (confirmLeave()) blocker.proceed();
    else blocker.reset();
  }, [blocker]);
}
