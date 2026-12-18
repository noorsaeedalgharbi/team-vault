import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, ExternalLink, FileText, Users } from 'lucide-react';
import type { SharedFileItem } from '../domain/types';
import { useAuth } from '../context/useAuth';
import { useI18n } from '../i18n/useI18n';
import { AppShell } from '../components/layout/AppShell';
import { Alert } from '../components/ui/Alert';
import { Button } from '../components/ui/Button';

export function SharedWithMePage() {
  const { service } = useAuth();
  const { t, formatBytes, formatDate } = useI18n();

  const [items, setItems] = useState<SharedFileItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const loadShared = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const list = await service.listSharedWithMe();
      setItems(list);
    } catch {
      setErrorMsg(t.sharedWithMe.loadError);
    } finally {
      setLoading(false);
    }
  }, [service, t.sharedWithMe.loadError]);

  useEffect(() => {
    void loadShared();
  }, [loadShared]);

  const handleDownload = async (item: SharedFileItem) => {
    setDownloadingId(item.fileId);
    setErrorMsg(null);
    try {
      await service.downloadFile(item.fileId, item.fileName);
    } catch {
      setErrorMsg(t.validation.downloadDenied);
      await loadShared();
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <section className="rounded-[var(--tv-radius-xl)] border border-[var(--tv-border-default)] bg-white p-5 sm:p-6 shadow-[var(--tv-shadow-sm)]">
          <h1 className="text-2xl font-extrabold text-[var(--tv-text-primary)]">
            {t.sharedWithMe.pageTitle}
          </h1>
          <p className="mt-1 text-sm text-[var(--tv-text-secondary)]">
            {t.sharedWithMe.pageSubtitle}
          </p>
        </section>

        {errorMsg && (
          <Alert variant="error">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p>{errorMsg}</p>
              <Button variant="outline" size="sm" onClick={() => void loadShared()}>
                {t.sharedWithMe.retry}
              </Button>
            </div>
          </Alert>
        )}

        <section className="rounded-[var(--tv-radius-xl)] border border-[var(--tv-border-default)] bg-white shadow-[var(--tv-shadow-sm)] overflow-hidden">
          {loading ? (
            <div className="p-8 text-center text-sm text-[var(--tv-text-muted)]">
              ...
            </div>
          ) : items.length === 0 ? (
            <div className="p-10 text-center space-y-2" data-testid="shared-empty-state">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[var(--tv-bg-subtle)] text-[var(--tv-brand-primary)]">
                <Users className="h-7 w-7" aria-hidden="true" />
              </div>
              <h2 className="text-lg font-bold text-[var(--tv-text-primary)]">
                {t.sharedWithMe.emptyTitle}
              </h2>
              <p className="mx-auto max-w-md text-sm text-[var(--tv-text-secondary)]">
                {t.sharedWithMe.emptyBody}
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[var(--tv-border-default)]">
              {items.map((item) => (
                <li
                  key={item.shareId}
                  className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--tv-radius-md)] bg-[var(--tv-brand-soft)] text-[var(--tv-brand-primary)]">
                      <FileText className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0 space-y-1">
                      <p className="break-words text-sm font-bold text-[var(--tv-text-primary)] sm:text-base">
                        {item.fileName}
                      </p>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--tv-text-secondary)]">
                        <span>
                          {t.sharedWithMe.ownerLabel}:{' '}
                          <strong className="text-[var(--tv-text-primary)]">
                            {item.ownerName}
                          </strong>
                        </span>
                        <span>
                          {t.sharedWithMe.sizeLabel}: {formatBytes(item.sizeBytes)}
                        </span>
                        <span>
                          {t.sharedWithMe.sharedDateLabel}: {formatDate(item.sharedAt)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Button
                      variant="primary"
                      size="sm"
                      loading={downloadingId === item.fileId}
                      onClick={() => void handleDownload(item)}
                      data-testid={`shared-download-${item.fileId}`}
                    >
                      <Download className="h-4 w-4" aria-hidden="true" />
                      <span>{t.sharedWithMe.download}</span>
                    </Button>

                    <Link
                      to={`/files/${item.fileId}`}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[var(--tv-radius-md)] border border-[var(--tv-border-default)] bg-white px-3 py-1.5 text-sm font-semibold text-[var(--tv-text-primary)] hover:bg-[var(--tv-bg-muted)] no-underline"
                    >
                      <ExternalLink className="h-4 w-4" aria-hidden="true" />
                      <span>{t.sharedWithMe.openPage}</span>
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </AppShell>
  );
}
