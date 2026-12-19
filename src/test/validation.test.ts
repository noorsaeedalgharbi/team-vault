import { describe, expect, it } from 'vitest';
import { isValidEmail, sanitizeFileName, validatePdfFile } from '../domain/validation';

function makePdfFile(name = 'presentation.pdf', content = '%PDF-1.4\n%test\n%%EOF', type = 'application/pdf') {
  return new File([content], name, { type });
}

describe('Domain Validation', () => {
  it('accepts valid PDF files with %PDF- signature', async () => {
    const file = makePdfFile();
    const res = await validatePdfFile(file);
    expect(res.valid).toBe(true);
    expect(res.sanitizedFileName).toBe('presentation.pdf');
  });

  it('rejects empty files', async () => {
    const file = new File([], 'empty.pdf', { type: 'application/pdf' });
    const res = await validatePdfFile(file);
    expect(res.valid).toBe(false);
    expect(res.errorKey).toBe('pdfEmpty');
  });

  it('rejects files exceeding size limit', async () => {
    const file = makePdfFile('large.pdf', '%PDF-1.4\n' + 'a'.repeat(500));
    const res = await validatePdfFile(file, 100);
    expect(res.valid).toBe(false);
    expect(res.errorKey).toBe('pdfTooLarge');
  });

  it('rejects non-pdf extensions', async () => {
    const file = makePdfFile('malware.exe', '%PDF-1.4\n', 'application/pdf');
    const res = await validatePdfFile(file);
    expect(res.valid).toBe(false);
    expect(res.errorKey).toBe('pdfOnlyExtension');
  });

  it('rejects non-pdf MIME types', async () => {
    const file = makePdfFile('fake.pdf', '%PDF-1.4\n', 'text/plain');
    const res = await validatePdfFile(file);
    expect(res.valid).toBe(false);
    expect(res.errorKey).toBe('pdfOnlyMime');
  });

  it('accepts valid image and document files', async () => {
    const img = new File([new Uint8Array([137, 80, 78, 71])], 'photo.png', { type: 'image/png' });
    const resImg = await validatePdfFile(img);
    expect(resImg.valid).toBe(true);
    expect(resImg.resolvedMimeType).toBe('image/png');

    const docx = new File(['PK\x03\x04'], 'report.docx', {
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    });
    const resDocx = await validatePdfFile(docx);
    expect(resDocx.valid).toBe(true);
  });

  it('rejects renamed non-PDF files without %PDF- magic bytes', async () => {
    const file = makePdfFile('renamed.pdf', 'MZ\x90\x00not-a-pdf', 'application/pdf');
    const res = await validatePdfFile(file);
    expect(res.valid).toBe(false);
    expect(res.errorKey).toBe('pdfInvalidSignature');
  });

  it('sanitizes dangerous characters in filenames', () => {
    expect(sanitizeFileName('../../evil<script>.pdf')).toBe('.._.._evil_script_.pdf');
  });

  it('validates email formats accurately', () => {
    expect(isValidEmail('shahad@teamvault.edu')).toBe(true);
    expect(isValidEmail('invalid-email')).toBe(false);
    expect(isValidEmail('a@b')).toBe(false);
  });
});
