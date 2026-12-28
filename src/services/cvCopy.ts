import { readContent, type CVContent } from './guestCv';

const COPY_FORMAT = 'cvmaker';
const MAX_COPY_BYTES = 3 * 1024 * 1024;

function toFileName(title: string): string {
  const name = title.normalize('NFD').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase();
  return `${name || 'mi-curriculum'}.json`;
}

export function downloadCopy({ title, template, layout, design, personalInfo, sections }: CVContent): void {
  const copy = { format: COPY_FORMAT, version: 1, cv: { title, template, layout, design, personalInfo, sections } };
  const url = URL.createObjectURL(new Blob([JSON.stringify(copy)], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = toFileName(title);
  link.click();
  // Some browsers start the download after this function ends
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** Returns null when the file is not a copy made with downloadCopy. */
export async function readCopy(file: File): Promise<CVContent | null> {
  if (file.size > MAX_COPY_BYTES) return null;
  try {
    const copy = JSON.parse(await file.text()) as { format?: unknown; cv?: unknown } | null;
    return copy?.format === COPY_FORMAT ? readContent(copy.cv) : null;
  } catch {
    return null;
  }
}
