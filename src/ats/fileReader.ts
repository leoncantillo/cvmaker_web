import { fold } from './text';
import { DATE_RANGE, resumeFromText } from './resumeDocument';
import type { ResumeDocument } from './types';

export const MAX_FILE_BYTES = 5 * 1024 * 1024;
export const ACCEPTED_FILES = '.pdf,.docx,.txt';
const MAX_PAGES = 15;

/** Error whose message can be shown to the user as is. */
export class ResumeFileError extends Error {}

export interface PositionedText {
  str: string;
  x: number;
  y: number;
  width: number;
  size: number;
}

interface Segment {
  text: string;
  left: number;
  right: number;
  y: number;
}

function toSegments(items: PositionedText[]): Segment[] {
  const segments: Segment[] = [];
  const sorted = items
    .filter((item) => item.str.trim() !== '')
    .sort((a, b) => b.y - a.y || a.x - b.x);
  for (const item of sorted) {
    const last = segments[segments.length - 1];
    if (last && Math.abs(last.y - item.y) < 2 && item.x - last.right < item.size * 1.5) {
      last.text += item.str;
      last.right = Math.max(last.right, item.x + item.width);
    } else {
      segments.push({ text: item.str, left: item.x, right: item.x + item.width, y: item.y });
    }
  }
  return segments;
}

/**
 * Looks for a vertical gutter with real text on both sides. Right-aligned dates
 * leave a gutter as well, so segments that are only a date are ignored.
 */
export function hasColumns(items: PositionedText[], pageWidth: number): boolean {
  const segments = toSegments(items).filter((segment) => {
    const text = fold(segment.text).trim();
    return !DATE_RANGE.test(text) && !/^[\d\s/.\-–]+$/.test(text);
  });
  const total = segments.reduce((sum, segment) => sum + segment.text.length, 0);
  if (total < 200) return false;

  for (let percent = 20; percent <= 80; percent += 1) {
    const x = (pageWidth * percent) / 100;
    const left = segments.filter((segment) => segment.right <= x);
    const right = segments.filter((segment) => segment.left >= x);
    const size = (side: Segment[]): number =>
      side.reduce((sum, segment) => sum + segment.text.length, 0) / total;
    const leftShare = size(left);
    const rightShare = size(right);
    if (
      left.length >= 5 && right.length >= 5 &&
      leftShare >= 0.12 && rightShare >= 0.12 && leftShare + rightShare >= 0.8
    ) {
      return true;
    }
  }
  return false;
}

async function readPdf(file: File): Promise<ResumeDocument> {
  const [pdfjs, worker] = await Promise.all([
    import('pdfjs-dist'),
    import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
  ]);
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });

  try {
    const pdf = await task.promise;
    let text = '';
    let columns = false;
    for (let number = 1; number <= Math.min(pdf.numPages, MAX_PAGES); number += 1) {
      const page = await pdf.getPage(number);
      const content = await page.getTextContent();
      const items: PositionedText[] = [];
      let lastY: number | null = null;
      for (const item of content.items) {
        if (!('str' in item)) continue;
        const [, , , , x, y] = item.transform as number[];
        const top = y ?? 0;
        // Producers do not always flag line ends, so a change of height counts too.
        if (lastY !== null && Math.abs(lastY - top) > 2 && !text.endsWith('\n')) text += '\n';
        text += item.str + (item.hasEOL ? '\n' : '');
        if (item.str.trim() !== '') lastY = top;
        items.push({ str: item.str, x: x ?? 0, y: top, width: item.width, size: item.height || 10 });
      }
      text += '\n';
      columns ||= hasColumns(items, page.getViewport({ scale: 1 }).width);
    }
    return resumeFromText(file.name, text, {
      source: 'pdf', columns, tables: false, images: false, pages: pdf.numPages,
    });
  } catch (error) {
    if (error instanceof Error && error.name === 'PasswordException') {
      throw new ResumeFileError('El PDF está protegido con contraseña. Un ATS tampoco podría abrirlo.');
    }
    throw error;
  } finally {
    await task.destroy();
  }
}

async function readDocx(file: File): Promise<ResumeDocument> {
  const { default: mammoth } = await import('mammoth');
  const arrayBuffer = await file.arrayBuffer();
  const [raw, html] = await Promise.all([
    mammoth.extractRawText({ arrayBuffer }),
    mammoth.convertToHtml({ arrayBuffer }),
  ]);
  return resumeFromText(file.name, raw.value, {
    source: 'docx',
    columns: false,
    tables: html.value.includes('<table'),
    images: html.value.includes('<img'),
    pages: null,
  });
}

/** Reads the file inside the browser; its content is never uploaded. */
export async function readResumeFile(file: File): Promise<ResumeDocument> {
  if (file.size > MAX_FILE_BYTES) {
    throw new ResumeFileError('El archivo supera el máximo de 5 MB.');
  }
  const extension = file.name.split('.').pop()?.toLowerCase();
  if (extension !== 'pdf' && extension !== 'docx' && extension !== 'txt') {
    throw new ResumeFileError('Formato no compatible. Sube un archivo PDF, DOCX o TXT.');
  }
  try {
    if (extension === 'pdf') return await readPdf(file);
    if (extension === 'docx') return await readDocx(file);
    return resumeFromText(file.name, await file.text(), {
      source: 'txt', columns: false, tables: false, images: false, pages: null,
    });
  } catch (error) {
    if (error instanceof ResumeFileError) throw error;
    throw new ResumeFileError('No se pudo leer el archivo. Puede estar dañado o no ser del formato indicado.');
  }
}
