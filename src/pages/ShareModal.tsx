import React, { useCallback, useEffect, useState } from 'react';
import { Check, Copy, Link2, Share2, Trash2, UserPlus } from 'lucide-react';
import { AppServiceError, type FileRecipient, type VaultFile } from '../domain/types';
import { isValidEmail } from '../domain/validation';
import { useAuth } from '../context/useAuth';
import { useI18n } from '../i18n/useI18n';
import { Alert } from '../components/ui/Alert';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';

interface ShareModalProps {
  file: VaultFile | null;
  onClose: () => void;
}

export function ShareModal({ file, onClose }: ShareModalProps) {
  const { service } = useAuth();
  const { t } = useI18n();

  const [email, setEmail] = useState('');
  const [recipients, setRecipients] = useState<FileRecipient[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const loadRecipients = useCallback(async () => {
    if (!file) return;
    setLoadingList(true);
    try {
      const list = await service.listFileRecipients(file.id);
      setRecipients(list);
    } catch {
      setErrorMsg(t.shareModal.errorGeneric);
    } finally {
      setLoadingList(false);
    }
  }, [file, service, t.shareModal.errorGeneric]);

  useEffect(() => {
    if (file) {
      setEmail('');
      setErrorMsg(null);
      setSuccessMsg(null);
      setCopiedLink(false);
      void loadRecipients();
    }
  }, [file, loadRecipients]);

  if (!file) return null;

  const protectedLink = `${window.location.origin}/files/${file.id}`;

  const handleShare = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const trimmed = email.trim();
    if (!trimmed) {
      setErrorMsg(t.login.emailRequired);
      return;
    }
    if (!isValidEmail(trimmed)) {
      setErrorMsg(t.login.emailInvalid);
      return;
    }

    setSubmitting(true);
    try {
      const created = await service.shareFileByEmail(file.id, trimmed);
      setRecipients((prev) => [created, ...prev]);
      setEmail('');
      setSuccessMsg(t.shareModal.shareSuccess);
    } catch (err) {
      if (err instanceof AppServiceError) {
        switch (err.code) {
          case 'SELF_SHARE_NOT_ALLOWED':
            setErrorMsg(t.shareModal.errorSelfShare);
            break;
          case 'USER_NOT_FOUND':
            setErrorMsg(t.shareModal.errorUserNotFound);
            break;
          case 'ALREADY_SHARED':
            setErrorMsg(t.shareModal.errorAlreadyShared);
            break;
          case 'ADMIN_SHARE_NOT_ALLOWED':
            setErrorMsg(t.shareModal.errorAdminRecipient);
            break;
          default:
            setErrorMsg(t.shareModal.errorGeneric);
        }
      } else {
        setErrorMsg(t.shareModal.errorGeneric);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleRevoke = async (shareId: string) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setRevokingId(shareId);
    try {
      await service.revokeShare(shareId);
      setRecipients((prev) => prev.filter((item) => item.shareId !== shareId));
      setSuccessMsg(t.shareModal.revokeSuccess);
    } catch {
      setErrorMsg(t.shareModal.errorGeneric);
    } finally {
      setRevokingId(null);
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(protectedLink);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Clipboard API may be restricted in non-HTTPS contexts
    }
  };

  return (
    <Modal
      open={Boolean(file)}
      onClose={onClose}
      title={t.shareModal.title}
      closeLabel={t.shareModal.closeButton}
    >
      <div className="space-y-5">
        <div className="rounded-[var(--tv-radius-md)] bg-[var(--tv-bg-subtle)] p-3">
          <p className="text-xs font-medium text-[var(--tv-text-secondary)]">
            {t.shareModal.subtitlePrefix}
          </p>
          <p className="mt-0.5 truncate text-sm font-bold text-[var(--tv-brand-soft-text)]">
            {file.fileName}
          </p>
        </div>

        {errorMsg && (
          <Alert variant="error">
            <p>{errorMsg}</p>
          </Alert>
        )}

        {successMsg && (
          <Alert variant="success">
            <p>{successMsg}</p>
          </Alert>
        )}

        <form onSubmit={handleShare} noValidate className="space-y-2.5">
          <label
            htmlFor="share-recipient-email"
            className="block text-sm font-semibold text-[var(--tv-text-primary)]"
          >
            {t.shareModal.emailLabel}
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              id="share-recipient-email"
              type="email"
              dir="ltr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t.shareModal.emailPlaceholder}
              className="min-h-[44px] flex-1 rounded-[var(--tv-radius-md)] border border-[var(--tv-border-default)] bg-white px-3.5 py-2 text-sm text-[var(--tv-text-primary)]"
            />
            <Button
              type="submit"
              variant="primary"
              loading={submitting}
              data-testid="share-submit-btn"
              className="shrink-0"
            >
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              <span>
                {submitting ? t.shareModal.addingButton : t.shareModal.addButton}
              </span>
            </Button>
          </div>
        </form>

        {/* Active Recipients */}
        <div className="space-y-2.5">
          <h3 className="flex items-center gap-2 text-sm font-bold text-[var(--tv-text-primary)]">
            <Share2 className="h-4 w-4 text-[var(--tv-brand-primary)]" aria-hidden="true" />
            <span>{t.shareModal.accessListTitle}</span>
          </h3>

          {loadingList ? (
            <p className="text-sm text-[var(--tv-text-muted)]">...</p>
          ) : recipients.length === 0 ? (
            <p className="rounded-[var(--tv-radius-md)] border border-dashed border-[var(--tv-border-default)] p-3.5 text-center text-sm text-[var(--tv-text-muted)]">
              {t.shareModal.noRecipients}
            </p>
          ) : (
            <ul className="divide-y divide-[var(--tv-border-default)] rounded-[var(--tv-radius-md)] border border-[var(--tv-border-default)]">
              {recipients.map((rec) => (
                <li
                  key={rec.shareId}
                  className="flex flex-wrap items-center justify-between gap-2 p-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[var(--tv-text-primary)]">
                      {rec.recipientName}
                    </p>
                    <p className="truncate text-xs text-[var(--tv-text-secondary)]" dir="ltr">
                      {rec.recipientEmail}
                    </p>
                  </div>
                  <Button
                    variant="danger"
                    size="sm"
                    loading={revokingId === rec.shareId}
                    onClick={() => handleRevoke(rec.shareId)}
                    data-testid={`revoke-share-${rec.recipientEmail}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {revokingId === rec.shareId
                        ? t.shareModal.revokingButton
                        : t.shareModal.revokeButton}
                    </span>
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Protected File Link */}
        <div className="rounded-[var(--tv-radius-md)] border border-[var(--tv-border-default)] bg-[var(--tv-bg-muted)] p-3.5 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--tv-text-primary)]">
            <Link2 className="h-3.5 w-3.5 text-[var(--tv-brand-primary)]" aria-hidden="true" />
            <span>{t.shareModal.fileLinkTitle}</span>
          </div>
          <p className="text-xs text-[var(--tv-text-secondary)]">
            {t.shareModal.fileLinkHint}
          </p>
          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              dir="ltr"
              aria-label={t.shareModal.fileLinkTitle}
              value={protectedLink}
              className="min-h-[40px] flex-1 rounded-[var(--tv-radius-sm)] border border-[var(--tv-border-default)] bg-white px-2.5 text-xs text-[var(--tv-text-secondary)]"
            />
            <Button variant="secondary" size="sm" onClick={handleCopyLink}>
              {copiedLink ? (
                <Check className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Copy className="h-4 w-4" aria-hidden="true" />
              )}
              <span>
                {copiedLink ? t.shareModal.copied : t.shareModal.copyFileLink}
              </span>
            </Button>
          </div>
        </div>

        <div className="flex justify-end pt-1">
          <Button variant="outline" onClick={onClose}>
            {t.shareModal.closeButton}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
