export const DEFAULT_MAX_PDF_BYTES = 10 * 1024 * 1024; // 10 MB

export const ALLOWED_UPLOAD_EXTENSIONS = [
  '.pdf',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.gif',
  '.doc',
  '.docx',
  '.ppt',
  '.pptx',
  '.xls',
  '.xlsx',
  '.txt',
  '.csv',
  '.zip',
] as const;

export const ALLOWED_UPLOAD_ACCEPT = ALLOWED_UPLOAD_EXTENSIONS.join(',');

const EXTENSION_MIME_MAP: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.ppt': 'application/vnd.ms-powerpoint',
  '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  '.xls': 'application/vnd.ms-excel',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.txt': 'text/plain',
  '.csv': 'text/csv',
  '.zip': 'application/zip',
};

export const ALLOWED_UPLOAD_MIME_TYPES = new Set<string>([
  ...Object.values(EXTENSION_MIME_MAP),
  'application/x-zip-compressed',
]);

export type FileValidationErrorKey =
  | 'pdfOnlyExtension'
  | 'pdfOnlyMime'
  | 'pdfInvalidSignature'
  | 'pdfTooLarge'
  | 'pdfEmpty';

export interface FileValidationResult {
  valid: boolean;
  errorKey?: FileValidationErrorKey;
  sanitizedFileName: string;
  extension: string;
  resolvedMimeType: string;
}

export function getFileExtension(fileName: string): string {
  const lower = fileName.toLowerCase().trim();
  const idx = lower.lastIndexOf('.');
  return idx >= 0 ? lower.slice(idx) : '';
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

export async function validateUploadFile(
  file: File,
  maxBytes: number = DEFAULT_MAX_PDF_BYTES
): Promise<FileValidationResult> {
  const sanitizedFileName = sanitizeFileName(file.name);
  const extension = getFileExtension(file.name);
  const mappedMime = EXTENSION_MIME_MAP[extension] ?? '';
  const resolvedMimeType = file.type || mappedMime || 'application/octet-stream';

  if (file.size <= 0) {
    return { valid: false, errorKey: 'pdfEmpty', sanitizedFileName, extension, resolvedMimeType };
  }

  if (file.size > maxBytes) {
    return { valid: false, errorKey: 'pdfTooLarge', sanitizedFileName, extension, resolvedMimeType };
  }

  if (!mappedMime) {
    return {
      valid: false,
      errorKey: 'pdfOnlyExtension',
      sanitizedFileName,
      extension,
      resolvedMimeType,
    };
  }

  const isZipAlias = extension === '.zip' && file.type === 'application/x-zip-compressed';
  if (file.type && file.type !== mappedMime && !isZipAlias) {
    return { valid: false, errorKey: 'pdfOnlyMime', sanitizedFileName, extension, resolvedMimeType };
  }

  // Strict magic-header verification for PDFs
  if (extension === '.pdf') {
    const bytes = await readHeaderBytes(file, 5);
    const header = String.fromCharCode(...bytes);
    if (header !== '%PDF-') {
      return {
        valid: false,
        errorKey: 'pdfInvalidSignature',
        sanitizedFileName,
        extension,
        resolvedMimeType,
      };
    }
  }

  return { valid: true, sanitizedFileName, extension, resolvedMimeType: mappedMime };
}

export const validatePdfFile = validateUploadFile;
