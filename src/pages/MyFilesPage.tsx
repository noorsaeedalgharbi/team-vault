import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileText,
  HardDrive,
  Share2,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import type { VaultFile } from '../domain/types';
import {
  ALLOWED_UPLOAD_ACCEPT,
  DEFAULT_MAX_PDF_BYTES,
  validateUploadFile,
} from '../domain/validation';
import { useAuth } from '../context/useAuth';
import { useI18n } from '../i18n/useI18n';
import { AppShell } from '../components/layout/AppShell';
import { Alert } from '../components/ui/Alert';
import { Button } from '../components/ui/Button';
import { ProgressBar } from '../components/ui/ProgressBar';
import { ShareModal } from './ShareModal';

export function MyFilesPage() {
  const { service } = useAuth();
  const { t, formatBytes, formatDate, formatNumber } = useI18n();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [files, setFiles] = useState<VaultFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [shareTarget, setShareTarget] = useState<VaultFile | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const loadFiles = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const list = await service.listMyFiles();
      setFiles(list);
    } catch {
      setLoadError(t.myFiles.loadError);
    } finally {
      setLoading(false);
    }
  }, [service, t.myFiles.loadError]);

  useEffect(() => {
    void loadFiles();
  }, [loadFiles]);

  const totalBytes = files.reduce((sum, f) => sum + f.sizeBytes, 0);

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    e.target.value = '';
    if (!selected) return;

    setUploadError(null);
    setUploadSuccess(null);

    const maxMb = Number(import.meta.env.VITE_MAX_PDF_SIZE_MB ?? 10) || 10;
    const maxBytes = maxMb * 1024 * 1024 || DEFAULT_MAX_PDF_BYTES;
    const check = await validateUploadFile(selected, maxBytes);

    if (!check.valid && check.errorKey) {
      setUploadError(t.validation[check.errorKey]);
      return;
    }

    setUploading(true);
    setUploadProgress(5);
    try {
      const created = await service.uploadPdf(selected, (pct) => {
        setUploadProgress(pct);
      });
      setFiles((prev) => [created, ...prev]);
      setUploadSuccess(t.myFiles.uploadSuccess);
    } catch (err) {
      const detail = err instanceof Error && err.message ? ` (${err.message})` : '';
      setUploadError(`${t.validation.networkRetryHint}${detail}`);
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = async (file: VaultFile) => {
    setDownloadingId(file.id);
    setUploadError(null);
    try {
      await service.downloadFile(file.id, file.fileName);
    } catch {
      setUploadError(t.validation.downloadDenied);
    } finally {
      setDownloadingId(null);
    }
  };

  const handleDelete = async (file: VaultFile) => {
    if (!window.confirm(t.myFiles.confirmDelete)) {
      return;
    }
    setDeletingId(file.id);
    setUploadSuccess(null);
    setUploadError(null);
    try {
      await service.deleteFile(file.id);
      setFiles((prev) => prev.filter((item) => item.id !== file.id));
      setUploadSuccess(t.myFiles.deleteSuccess);
    } catch {
      setUploadError(t.validation.networkRetryHint);
    } finally {
      setDeletingId(null);
    }
  };

  const handleCopyFileLink = async (fileId: string) => {
    const url = `${window.location.origin}/files/${fileId}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(fileId);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Ignore if clipboard API unavailable
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Page Header + Upload Action */}
        <section className="flex flex-col gap-4 rounded-[var(--tv-radius-xl)] border border-[var(--tv-border-default)] bg-white p-5 sm:p-6 shadow-[var(--tv-shadow-sm)] sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <h1 className="text-2xl font-extrabold text-[var(--tv-text-primary)]">
              {t.myFiles.pageTitle}
            </h1>
            <p className="text-sm text-[var(--tv-text-secondary)]">
              {t.myFiles.pageSubtitle}
            </p>
            <p className="text-xs text-[var(--tv-text-muted)]">
              {t.myFiles.uploadHint}
            </p>
          </div>

          <div className="shrink-0">
            <input
              ref={fileInputRef}
              type="file"
              accept={ALLOWED_UPLOAD_ACCEPT}
              onChange={handleFileSelected}
              className="sr-only"
              aria-label={t.myFiles.uploadButton}
              data-testid="pdf-file-input"
            />
            <Button
              variant="primary"
              size="lg"
              loading={uploading}
              onClick={() => fileInputRef.current?.click()}
              data-testid="upload-file-btn"
              className="w-full sm:w-auto"
            >
              <UploadCloud className="h-5 w-5" aria-hidden="true" />
              <span>{t.myFiles.uploadButton}</span>
            </Button>
          </div>
        </section>

        {/* Storage Usage Summary Cards */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex items-center gap-4 rounded-[var(--tv-radius-lg)] border border-[var(--tv-border-brand)] bg-white p-4 shadow-[var(--tv-shadow-sm)]">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[var(--tv-radius-md)] bg-[var(--tv-brand-soft)] text-[var(--tv-brand-primary)]">
              <HardDrive className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-semibold text-[var(--tv-text-secondary)]">
                {t.myFiles.totalStorageLabel}
              </p>
              <p
                className="mt-0.5 text-xl font-extrabold text-[var(--tv-brand-primary)]"
                data-testid="my-files-storage-meter"
              >
                {formatBytes(totalBytes)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 rounded-[var(--tv-radius-lg)] border border-[var(--tv-border-default)] bg-white p-4 shadow-[var(--tv-shadow-sm)]">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[var(--tv-radius-md)] bg-[var(--tv-bg-muted)] text-[var(--tv-text-primary)]">
              <FileText className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-semibold text-[var(--tv-text-secondary)]">
                {t.myFiles.filesCountLabel}
              </p>
              <p
                className="mt-0.5 text-xl font-extrabold text-[var(--tv-text-primary)]"
                data-testid="my-files-count"
              >
                {formatNumber(files.length)}
              </p>
            </div>
          </div>
        </section>

        {/* Upload Progress & Status Alerts */}
        {uploading && (
          <div className="rounded-[var(--tv-radius-lg)] border border-[var(--tv-border-brand)] bg-white p-4 shadow-[var(--tv-shadow-sm)]">
            <ProgressBar value={uploadProgress} label={t.myFiles.uploadingLabel} />
          </div>
        )}

        {uploadSuccess && (
          <Alert variant="success">
            <p>{uploadSuccess}</p>
          </Alert>
        )}

        {uploadError && (
          <Alert variant="error" title={t.myFiles.uploadRetryTitle}>
            <p>{uploadError}</p>
            <p className="mt-1 text-xs opacity-90">{t.myFiles.uploadRetryAction}</p>
          </Alert>
        )}

        {loadError && (
          <Alert variant="error">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p>{loadError}</p>
              <Button variant="outline" size="sm" onClick={() => void loadFiles()}>
                {t.myFiles.retry}
              </Button>
            </div>
          </Alert>
        )}

        {/* File List / Empty State */}
        <section className="rounded-[var(--tv-radius-xl)] border border-[var(--tv-border-default)] bg-white shadow-[var(--tv-shadow-sm)] overflow-hidden">
          {loading ? (
            <div className="p-8 text-center text-sm text-[var(--tv-text-muted)]">
              ...
            </div>
          ) : files.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[var(--tv-bg-subtle)] text-[var(--tv-brand-primary)]">
                <FileText className="h-7 w-7" aria-hidden="true" />
              </div>
              <h2 className="text-lg font-bold text-[var(--tv-text-primary)]">
                {t.myFiles.emptyTitle}
              </h2>
              <p className="mx-auto max-w-md text-sm text-[var(--tv-text-secondary)]">
                {t.myFiles.emptyBody}
              </p>
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full border-collapse text-start">
                  <thead>
                    <tr className="border-b border-[var(--tv-border-default)] bg-[var(--tv-bg-subtle)] text-xs font-bold text-[var(--tv-brand-soft-text)]">
                      <th className="px-5 py-3.5 text-start">{t.myFiles.tableName}</th>
                      <th className="px-4 py-3.5 text-start">{t.myFiles.tableSize}</th>
                      <th className="px-4 py-3.5 text-start">{t.myFiles.tableDate}</th>
                      <th className="px-5 py-3.5 text-end">{t.myFiles.tableActions}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--tv-border-default)] text-sm">
                    {files.map((file) => (
                      <tr key={file.id} className="hover:bg-[var(--tv-bg-canvas)]/70">
                        <td className="px-5 py-4 font-bold text-[var(--tv-text-primary)]">
                          <div className="flex items-center gap-2.5">
                            <FileText
                              className="h-5 w-5 shrink-0 text-[var(--tv-brand-primary)]"
                              aria-hidden="true"
                            />
                            <span className="break-all">{file.fileName}</span>
                          </div>
                        </td>
                        <td className="px-4 py-4 whitespace-nowrap text-[var(--tv-text-secondary)]">
                          {formatBytes(file.sizeBytes)}
                        </td>
                        <td className="px-4 py-4 whitespace-nowrap text-[var(--tv-text-secondary)]">
                          {formatDate(file.createdAt)}
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex flex-wrap items-center justify-end gap-2">
                            <Button
                              variant="secondary"
                              size="sm"
                              loading={downloadingId === file.id}
                              onClick={() => void handleDownload(file)}
                              data-testid={`download-file-${file.id}`}
                            >
                              <Download className="h-4 w-4" aria-hidden="true" />
                              <span>{t.myFiles.download}</span>
                            </Button>

                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() => setShareTarget(file)}
                              data-testid={`share-file-${file.id}`}
                            >
                              <Share2 className="h-4 w-4" aria-hidden="true" />
                              <span>{t.myFiles.share}</span>
                            </Button>

                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => void handleCopyFileLink(file.id)}
                            >
                              {copiedId === file.id ? (
                                <Check className="h-4 w-4 text-[var(--tv-success-text)]" aria-hidden="true" />
                              ) : (
                                <Copy className="h-4 w-4" aria-hidden="true" />
                              )}
                              <span>
                                {copiedId === file.id ? t.myFiles.linkCopied : t.myFiles.copyLink}
                              </span>
                            </Button>

                            <Button
                              variant="danger"
                              size="sm"
                              loading={deletingId === file.id}
                              onClick={() => void handleDelete(file)}
                              aria-label={`${t.myFiles.deleteFile} ${file.fileName}`}
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Card Stack (Zero horizontal overflow down to 320px) */}
              <ul className="divide-y divide-[var(--tv-border-default)] md:hidden">
                {files.map((file) => (
                  <li key={file.id} className="p-4 space-y-3">
                    <div className="flex items-start gap-2.5">
                      <FileText
                        className="mt-0.5 h-5 w-5 shrink-0 text-[var(--tv-brand-primary)]"
                        aria-hidden="true"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="break-words text-sm font-bold text-[var(--tv-text-primary)]">
                          {file.fileName}
                        </p>
                        <p className="mt-1 text-xs text-[var(--tv-text-secondary)]">
                          {formatBytes(file.sizeBytes)} • {formatDate(file.createdAt)}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        loading={downloadingId === file.id}
                        onClick={() => void handleDownload(file)}
                      >
                        <Download className="h-4 w-4" aria-hidden="true" />
                        <span>{t.myFiles.download}</span>
                      </Button>

                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => setShareTarget(file)}
                      >
                        <Share2 className="h-4 w-4" aria-hidden="true" />
                        <span>{t.myFiles.share}</span>
                      </Button>

                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => void handleCopyFileLink(file.id)}
                      >
                        {copiedId === file.id ? (
                          <Check className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Copy className="h-4 w-4" aria-hidden="true" />
                        )}
                        <span>
                          {copiedId === file.id ? t.myFiles.linkCopied : t.myFiles.copyLink}
                        </span>
                      </Button>

                      <Button
                        variant="danger"
                        size="sm"
                        loading={deletingId === file.id}
                        onClick={() => void handleDelete(file)}
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                        <span>{t.myFiles.deleteFile}</span>
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </div>

      <ShareModal file={shareTarget} onClose={() => setShareTarget(null)} />
    </AppShell>
  );
}
