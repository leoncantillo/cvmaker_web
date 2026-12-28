import { readStorage, writeStorage } from './storage';

const STORAGE_KEY = 'cvmaker_guest_code';

let sessionCode: string | null = null;

/** Random code that lets someone without an account continue a download. It says nothing about them. */
export function getGuestCode(): string {
  sessionCode ??= readStorage(STORAGE_KEY);
  if (sessionCode === null) {
    sessionCode = crypto.randomUUID();
    writeStorage(STORAGE_KEY, sessionCode);
  }
  return sessionCode;
}
