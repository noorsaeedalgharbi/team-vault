import { useCallback, useEffect, useState } from 'react';
import { Files, HardDrive, ShieldCheck, Users } from 'lucide-react';
import type { AdminDashboardSummary } from '../domain/types';
import { useAuth } from '../context/useAuth';
import { useI18n } from '../i18n/useI18n';
import { AppShell } from '../components/layout/AppShell';
import { Alert } from '../components/ui/Alert';
import { Button } from '../components/ui/Button';

export function AdminDashboardPage() {
  const { user, service } = useAuth();
  const { t, formatBytes, formatNumber } = useI18n();

  const [summary, setSummary] = useState<AdminDashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadSummary = useCallback(async () => {
    if (user?.role !== 'admin') {
      setLoading(false);
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await service.getAdminDashboardSummary();
      setSummary(data);
    } catch {
      setErrorMsg(t.admin.loadError);
    } finally {
      setLoading(false);
    }
  }, [service, t.admin.loadError, user?.role]);

  useEffect(() => {
    void loadSummary();
  }, [loadSummary]);

  if (user?.role !== 'admin') {
    return (
      <AppShell>
        <div
          className="mx-auto max-w-lg rounded-[var(--tv-radius-xl)] border border-[var(--tv-danger-border)] bg-white p-8 text-center shadow-[var(--tv-shadow-md)] space-y-2"
          data-testid="admin-unauthorized"
        >
          <h1 className="text-xl font-extrabold text-[var(--tv-danger-text)]">
            {t.admin.unauthorizedTitle}
          </h1>
          <p className="text-sm text-[var(--tv-text-secondary)]">
            {t.admin.unauthorizedBody}
          </p>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <section className="rounded-[var(--tv-radius-xl)] border border-[var(--tv-border-default)] bg-white p-5 sm:p-6 shadow-[var(--tv-shadow-sm)]">
          <h1 className="text-2xl font-extrabold text-[var(--tv-text-primary)]">
            {t.admin.pageTitle}
          </h1>
          <p className="mt-1 text-sm text-[var(--tv-text-secondary)]">
            {t.admin.pageSubtitle}
          </p>
        </section>

        <Alert variant="info" title={t.admin.privacyNoticeTitle}>
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
            <p className="text-xs sm:text-sm">{t.admin.privacyNoticeBody}</p>
          </div>
        </Alert>

        {errorMsg && (
          <Alert variant="error">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p>{errorMsg}</p>
              <Button variant="outline" size="sm" onClick={() => void loadSummary()}>
                {t.admin.retry}
              </Button>
            </div>
          </Alert>
        )}

        {/* KPI Cards */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="flex items-center gap-4 rounded-[var(--tv-radius-lg)] border border-[var(--tv-border-brand)] bg-white p-5 shadow-[var(--tv-shadow-sm)]">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[var(--tv-radius-md)] bg-[var(--tv-brand-soft)] text-[var(--tv-brand-primary)]">
              <Users className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-semibold text-[var(--tv-text-secondary)]">
                {t.admin.studentAccountsCard}
              </p>
              <p
                className="mt-1 text-2xl font-extrabold text-[var(--tv-text-primary)]"
                data-testid="admin-student-count"
              >
                {loading ? '—' : formatNumber(summary?.studentCount ?? 0)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 rounded-[var(--tv-radius-lg)] border border-[var(--tv-border-brand)] bg-white p-5 shadow-[var(--tv-shadow-sm)]">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[var(--tv-radius-md)] bg-[var(--tv-brand-soft)] text-[var(--tv-brand-primary)]">
              <HardDrive className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-semibold text-[var(--tv-text-secondary)]">
                {t.admin.totalStorageCard}
              </p>
              <p
                className="mt-1 text-2xl font-extrabold text-[var(--tv-brand-primary)]"
                data-testid="admin-total-storage"
              >
                {loading ? '—' : formatBytes(summary?.totalBytesUsed ?? 0)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 rounded-[var(--tv-radius-lg)] border border-[var(--tv-border-default)] bg-white p-5 shadow-[var(--tv-shadow-sm)]">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[var(--tv-radius-md)] bg-[var(--tv-bg-muted)] text-[var(--tv-text-primary)]">
              <Files className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-semibold text-[var(--tv-text-secondary)]">
                {t.admin.totalFilesCard}
              </p>
              <p className="mt-1 text-2xl font-extrabold text-[var(--tv-text-primary)]">
                {loading ? '—' : formatNumber(summary?.totalFilesCount ?? 0)}
              </p>
            </div>
          </div>
        </section>

        {/* Per-Account Summary Table (Zero File Names or Contents) */}
        <section className="rounded-[var(--tv-radius-xl)] border border-[var(--tv-border-default)] bg-white shadow-[var(--tv-shadow-sm)] overflow-hidden">
          <div className="border-b border-[var(--tv-border-default)] px-5 py-4">
            <h2 className="text-base font-bold text-[var(--tv-text-primary)]">
              {t.admin.tableTitle}
            </h2>
          </div>

          {loading ? (
            <div className="p-8 text-center text-sm text-[var(--tv-text-muted)]">
              ...
            </div>
          ) : !summary || summary.accounts.length === 0 ? (
            <div className="p-8 text-center text-sm text-[var(--tv-text-muted)]">
              {t.admin.emptyTable}
            </div>
          ) : (
            <>
              <div className="hidden sm:block overflow-x-auto">
                <table className="w-full border-collapse text-start">
                  <thead>
                    <tr className="border-b border-[var(--tv-border-default)] bg-[var(--tv-bg-subtle)] text-xs font-bold text-[var(--tv-brand-soft-text)]">
                      <th className="px-5 py-3.5 text-start">{t.admin.colAccountName}</th>
                      <th className="px-4 py-3.5 text-start">{t.admin.colEmail}</th>
                      <th className="px-4 py-3.5 text-start">{t.admin.colFileCount}</th>
                      <th className="px-5 py-3.5 text-end">{t.admin.colTotalStorage}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--tv-border-default)] text-sm">
                    {summary.accounts.map((acc) => (
                      <tr key={acc.accountId}>
                        <td className="px-5 py-4 font-bold text-[var(--tv-text-primary)]">
                          {acc.fullName}
                        </td>
                        <td className="px-4 py-4 text-[var(--tv-text-secondary)]" dir="ltr">
                          {acc.email}
                        </td>
                        <td className="px-4 py-4 font-semibold text-[var(--tv-text-primary)]">
                          {formatNumber(acc.fileCount)}
                        </td>
                        <td className="px-5 py-4 text-end font-bold text-[var(--tv-brand-primary)]">
                          {formatBytes(acc.totalBytes)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <ul className="divide-y divide-[var(--tv-border-default)] sm:hidden">
                {summary.accounts.map((acc) => (
                  <li key={acc.accountId} className="p-4 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[var(--tv-text-primary)]">
                        {acc.fullName}
                      </span>
                      <span className="text-sm font-extrabold text-[var(--tv-brand-primary)]">
                        {formatBytes(acc.totalBytes)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-xs text-[var(--tv-text-secondary)]">
                      <span dir="ltr">{acc.email}</span>
                      <span>
                        {t.admin.colFileCount}: {formatNumber(acc.fileCount)}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </div>
    </AppShell>
  );
}
