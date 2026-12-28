const PERMISSION_CLASS = 'can-print';

let timer: ReturnType<typeof setTimeout> | undefined;

/** Without permission the print styles hide the page, so Ctrl+P does not skip the download steps. */
export function revokePrinting(): void {
  clearTimeout(timer);
  document.documentElement.classList.remove(PERMISSION_CLASS);
}

/** Lasts a while, not a single print, because some browsers do not say when printing ends. */
export function allowPrinting(seconds: number): void {
  clearTimeout(timer);
  document.documentElement.classList.add(PERMISSION_CLASS);
  timer = setTimeout(revokePrinting, seconds * 1000);
}
