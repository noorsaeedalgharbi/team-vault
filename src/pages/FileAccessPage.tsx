import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, Download, FileText, ShieldAlert, ShieldCheck } from 'lucide-react';
import type { FileAccessResult } from '../domain/types';
import { useAuth } from '../context/useAuth';
import { useI18n } from '../i18n/useI18n';
import { AppShell } from '../components/layout/AppShell';
import { Alert } from '../components/ui/Alert';
import { Button } from '../components/ui/Button';

export function FileAccessPage() {
  const { id } = useParams<{ id: string }>();
  const { user, service } = useAuth();
  const { t, formatBytes, formatDate } = useI18n();

  const [result, setResult] = useState<FileAccessResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const verify = async () => {
      if (!id) {
        if (active) {
          setResult({ status: 'denied' });
          setLoading(false);
        }
        return;
      }
      setLoading(true);
      try {
        const res = await service.checkFileAccess(id);
        if (active) setResult(res);
      } catch {
        if (active) setResult({ status: 'denied' });
      } finally {
        if (active) setLoading(false);
      }
    };
    void verify();
    return () => {
      active = false;
    };
  }, [id, service]);

  const handleDownload = async () => {
    if (!result?.file) return;
    setDownloading(true);
    setDownloadError(null);
    try {
      await service.downloadFile(result.file.id, result.file.fileName);
    } catch {
      setDownloadError(t.validation.downloadDenied);
      setResult({ status: 'denied' });
    } finally {
      setDownloading(false);
    }
  };

  const backTarget = user?.role === 'admin' ? '/admin' : '/my-files';

  return (
    <AppShell>
      <div className="mx-auto max-w-xl py-4">
        {loading ? (
          <div className="rounded-[var(--tv-radius-xl)] border border-[var(--tv-border-default)] bg-white p-8 text-center text-sm text-[var(--tv-text-secondary)] shadow-[var(--tv-shadow-sm)]">
            {t.fileAccess.loading}
          </div>
        ) : result?.status === 'authorized' && result.file ? (
          <div className="rounded-[var(--tv-radius-xl)] border border-[var(--tv-border-brand)] bg-white p-6 sm:p-8 shadow-[var(--tv-shadow-md)] space-y-5">
            <div className="flex items-start gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--tv-success-bg)] text-[var(--tv-success-text)]">
                <ShieldCheck className="h-6 w-6" aria-hidden="true" />
              </div>
              <div>
                <h1 className="text-xl font-extrabold text-[var(--tv-text-primary)]">
                  {t.fileAccess.authorizedTitle}
                </h1>
                <p className="mt-1 text-sm text-[var(--tv-text-secondary)]">
                  {t.fileAccess.authorizedSubtitle}
                </p>
              </div>
            </div>

            {downloadError && (
              <Alert variant="error">
                <p>{downloadError}</p>
              </Alert>
            )}

            <div className="rounded-[var(--tv-radius-lg)] border border-[var(--tv-border-default)] bg-[var(--tv-bg-canvas)] p-4 space-y-2.5">
              <div className="flex items-center gap-2.5">
                <FileText className="h-5 w-5 text-[var(--tv-brand-primary)]" aria-hidden="true" />
                <p className="break-all text-base font-bold text-[var(--tv-text-primary)]">
                  {result.file.fileName}
                </p>
              </div>
              <dl className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-3 pt-1">
                <div>
                  <dt className="text-[var(--tv-text-muted)]">{t.fileAccess.ownerLabel}</dt>
                  <dd className="font-bold text-[var(--tv-text-primary)]">
                    {result.file.ownerName}
                  </dd>
                </div>
                <div>
                  <dt className="text-[var(--tv-text-muted)]">{t.fileAccess.sizeLabel}</dt>
                  <dd className="font-bold text-[var(--tv-text-primary)]">
                    {formatBytes(result.file.sizeBytes)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[var(--tv-text-muted)]">{t.fileAccess.uploadedLabel}</dt>
                  <dd className="font-bold text-[var(--tv-text-primary)]">
                    {formatDate(result.file.uploadedAt)}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row">
              <Button
                variant="primary"
                size="lg"
                loading={downloading}
                onClick={() => void handleDownload()}
                data-testid="file-page-download-btn"
                className="flex-1"
              >
                <Download className="h-5 w-5" aria-hidden="true" />
                <span>{t.fileAccess.downloadButton}</span>
              </Button>

              <Link
                to={backTarget}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-[var(--tv-radius-md)] border border-[var(--tv-border-default)] bg-white px-5 py-2.5 text-sm font-semibold text-[var(--tv-text-primary)] hover:bg-[var(--tv-bg-muted)] no-underline"
              >
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
                <span>{t.fileAccess.backToFiles}</span>
              </Link>
            </div>
          </div>
        ) : (
          <div
            className="rounded-[var(--tv-radius-xl)] border border-[var(--tv-danger-border)] bg-white p-6 sm:p-8 shadow-[var(--tv-shadow-md)] space-y-5 text-center"
            data-testid="access-denied-card"
          >
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[var(--tv-danger-bg)] text-[var(--tv-danger-text)]">
              <ShieldAlert className="h-8 w-8" aria-hidden="true" />
            </div>
            <div className="space-y-1.5">
              <h1 className="text-2xl font-extrabold text-[var(--tv-danger-text)]">
                {t.fileAccess.deniedTitle}
              </h1>
              <p className="text-sm font-semibold text-[var(--tv-text-primary)]">
                {t.fileAccess.deniedSubtitle}
              </p>
              <p className="mx-auto max-w-md text-sm text-[var(--tv-text-secondary)]">
                {t.fileAccess.deniedDetail}
              </p>
            </div>
            <div className="pt-2">
              <Link
                to={backTarget}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[var(--tv-radius-md)] bg-[var(--tv-brand-primary)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--tv-brand-primary-hover)] no-underline"
              >
                <span>{t.fileAccess.backToFiles}</span>
              </Link>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
