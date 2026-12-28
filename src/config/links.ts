/** Readable form of an address, without the protocol or a trailing slash. */
export function displayUrl(url: string): string {
  return url.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '');
}

/** Returns a safe web address, or null when the text is not one yet. */
export function toWebUrl(raw: string | null | undefined): string | null {
  const text = raw?.trim();
  if (!text) return null;
  try {
    const url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
    return /^[^.\s]+(?:\.[^.\s]+)+$/.test(url.hostname) && !url.username ? url.href : null;
  } catch {
    return null;
  }
}
