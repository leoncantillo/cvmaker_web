/** Message to confirm before leaving the page that currently has unsaved work, if any. */
let pendingMessage: string | null = null;

export function setUnsavedMessage(message: string | null): void {
  pendingMessage = message;
}

export function hasUnsavedChanges(): boolean {
  return pendingMessage !== null;
}

/** Asks only when something would be lost. Accepting discards it, so it is not asked twice. */
export function confirmLeave(): boolean {
  if (pendingMessage !== null && !window.confirm(pendingMessage)) return false;
  pendingMessage = null;
  return true;
}
