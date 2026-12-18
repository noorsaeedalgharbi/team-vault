export const DEFAULT_MAX_PDF_BYTES = 10 * 1024 * 1024; // 10 MB

export type PdfValidationErrorKey =
  | 'pdfOnlyExtension'
  | 'pdfOnlyMime'
  | 'pdfInvalidSignature'
  | 'pdfTooLarge'
  | 'pdfEmpty';

export interface PdfValidationResult {
  valid: boolean;
  errorKey?: PdfValidationErrorKey;
  sanitizedFileName: string;
}

export function sanitizeFileName(rawName: string): string {
  const withoutControls = Array.from(rawName)
    .map((ch) => {
      const code = ch.charCodeAt(0);
      return code < 32 || code === 127 ? '_' : ch;
    })
    .join('');
  const cleaned = withoutControls.replace(/[<>:"/\\|?*]+/g, '_').trim();
  if (!cleaned) {
    return 'document.pdf';
  }
  return cleaned.slice(0, 200);
}

export function isValidEmail(email: string): boolean {
  const trimmed = email.trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
}

async function readHeaderBytes(file: File, length: number): Promise<Uint8Array> {
  const slice = file.slice(0, length);
  if (typeof slice.arrayBuffer === 'function') {
    const buffer = await slice.arrayBuffer();
    return new Uint8Array(buffer);
  }
  if (typeof file.arrayBuffer === 'function') {
    const buffer = await file.arrayBuffer();
    return new Uint8Array(buffer).slice(0, length);
  }
  const buffer = await new Promise<ArrayBuffer>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as ArrayBuffer);
    reader.onerror = () => reject(reader.error ?? new Error('Unable to read file header'));
    reader.readAsArrayBuffer(slice);
  });
  return new Uint8Array(buffer);
}

export async function validatePdfFile(
  file: File,
  maxBytes: number = DEFAULT_MAX_PDF_BYTES
): Promise<PdfValidationResult> {
  const sanitizedFileName = sanitizeFileName(file.name);

  if (file.size <= 0) {
    return { valid: false, errorKey: 'pdfEmpty', sanitizedFileName };
  }

  if (file.size > maxBytes) {
    return { valid: false, errorKey: 'pdfTooLarge', sanitizedFileName };
  }

  if (!file.name.toLowerCase().endsWith('.pdf')) {
    return { valid: false, errorKey: 'pdfOnlyExtension', sanitizedFileName };
  }

  if (file.type && file.type !== 'application/pdf') {
    return { valid: false, errorKey: 'pdfOnlyMime', sanitizedFileName };
  }

  // Verify PDF magic header (%PDF-)
  const bytes = await readHeaderBytes(file, 5);
  const header = String.fromCharCode(...bytes);
  if (header !== '%PDF-') {
    return { valid: false, errorKey: 'pdfInvalidSignature', sanitizedFileName };
  }

  return { valid: true, sanitizedFileName };
}
