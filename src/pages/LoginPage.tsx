import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { AppServiceError } from '../domain/types';
import { isValidEmail } from '../domain/validation';
import { useAuth } from '../context/useAuth';
import { useI18n } from '../i18n/useI18n';
import { SANDBOX_TRIAL_ACCOUNTS } from '../services/sandbox/localSandboxVaultService';
import { Alert } from '../components/ui/Alert';
import { Button } from '../components/ui/Button';
import { LanguageSwitcher } from '../components/ui/LanguageSwitcher';
import { BrandWordmark, Logo } from '../components/ui/Logo';

export function LoginPage() {
  const { signIn, service } = useAuth();
  const { locale, t } = useI18n();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const returnTo =
    (location.state as { from?: string } | null)?.from ?? null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setErrorMsg(t.login.emailRequired);
      return;
    }
    if (!isValidEmail(trimmedEmail)) {
      setErrorMsg(t.login.emailInvalid);
      return;
    }
    if (!password) {
      setErrorMsg(t.login.passwordRequired);
      return;
    }

    setSubmitting(true);
    try {
      const profile = await signIn(trimmedEmail, password);
      if (returnTo && returnTo !== '/login') {
        navigate(returnTo, { replace: true });
      } else if (profile.role === 'admin') {
        navigate('/admin', { replace: true });
      } else {
        navigate('/my-files', { replace: true });
      }
    } catch (err) {
      if (err instanceof AppServiceError && err.code === 'INVALID_CREDENTIALS') {
        setErrorMsg(t.login.invalidCredentials);
      } else {
        setErrorMsg(t.login.genericError);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-between bg-[var(--tv-bg-canvas)] px-4 py-6 sm:px-6">
      <div className="mx-auto flex w-full max-w-md items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Logo size={42} />
          <BrandWordmark locale={locale} size="sm" />
        </div>
        <LanguageSwitcher />
      </div>

      <main className="mx-auto my-8 w-full max-w-md">
        {service.mode === 'sandbox' && (
          <Alert variant="warning" title={t.app.sandboxBannerTitle} className="mb-4">
            <p className="text-xs">{t.app.sandboxBannerBody}</p>
          </Alert>
        )}

        <div className="rounded-[var(--tv-radius-xl)] border border-[var(--tv-border-default)] bg-white p-6 sm:p-8 shadow-[var(--tv-shadow-md)]">
          <div className="mb-6 text-center">
            <div className="mx-auto mb-2.5 flex justify-center">
              <Logo size={84} />
            </div>
            <div className="mb-3 flex flex-col items-center gap-0.5">
              <BrandWordmark locale={locale} size="lg" />
              <span
                className="text-xs font-bold tracking-wide text-[var(--tv-text-muted)]"
                dir="ltr"
              >
                {locale === 'ar' ? 'TeamVault' : 'خزنة الفريق'}
              </span>
            </div>
            <h1 className="text-xl font-extrabold text-[var(--tv-text-primary)]">
              {t.login.title}
            </h1>
            <p className="mt-1.5 text-sm text-[var(--tv-text-secondary)]">
              {t.login.subtitle}
            </p>
          </div>

          {errorMsg && (
            <Alert variant="error" className="mb-5">
              <p>{errorMsg}</p>
            </Alert>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div>
              <label
                htmlFor="login-email"
                className="mb-1.5 block text-sm font-semibold text-[var(--tv-text-primary)]"
              >
                {t.login.emailLabel}
              </label>
              <div className="relative">
                <Mail
                  className="pointer-events-none absolute top-1/2 -translate-y-1/2 start-3.5 h-4 w-4 text-[var(--tv-text-muted)]"
                  aria-hidden="true"
                />
                <input
                  id="login-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  dir="ltr"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t.login.emailPlaceholder}
                  className="min-h-[44px] w-full rounded-[var(--tv-radius-md)] border border-[var(--tv-border-default)] bg-white ps-10 pe-3.5 py-2 text-sm text-[var(--tv-text-primary)] placeholder:text-[var(--tv-text-muted)] focus:border-[var(--tv-brand-primary)]"
                  required
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="mb-1.5 block text-sm font-semibold text-[var(--tv-text-primary)]"
              >
                {t.login.passwordLabel}
              </label>
              <div className="relative">
                <Lock
                  className="pointer-events-none absolute top-1/2 -translate-y-1/2 start-3.5 h-4 w-4 text-[var(--tv-text-muted)]"
                  aria-hidden="true"
                />
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  dir="ltr"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t.login.passwordPlaceholder}
                  className="min-h-[44px] w-full rounded-[var(--tv-radius-md)] border border-[var(--tv-border-default)] bg-white ps-10 pe-11 py-2 text-sm text-[var(--tv-text-primary)] placeholder:text-[var(--tv-text-muted)] focus:border-[var(--tv-brand-primary)]"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword ? t.login.hidePassword : t.login.showPassword
                  }
                  className="absolute top-1/2 -translate-y-1/2 end-1.5 inline-flex h-9 w-9 items-center justify-center rounded-[var(--tv-radius-sm)] text-[var(--tv-text-muted)] hover:bg-[var(--tv-bg-muted)] hover:text-[var(--tv-text-primary)] cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              loading={submitting}
              data-testid="login-submit"
              className="w-full"
            >
              {submitting ? t.login.submitting : t.login.submit}
            </Button>
          </form>

          {service.mode === 'sandbox' && (
            <div className="mt-6 rounded-[var(--tv-radius-md)] border border-[var(--tv-border-brand)] bg-[var(--tv-bg-subtle)] p-3.5">
              <p className="text-xs font-bold text-[var(--tv-brand-soft-text)]">
                {t.login.sandboxQuickFillTitle}
              </p>
              <p className="mt-0.5 text-xs text-[var(--tv-text-secondary)]">
                {t.login.sandboxQuickFillHint}
              </p>
              <div className="mt-2.5 grid grid-cols-2 gap-2">
                {SANDBOX_TRIAL_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => {
                      setEmail(acc.email);
                      setPassword(acc.password);
                      setErrorMsg(null);
                    }}
                    className="min-h-[40px] rounded-[var(--tv-radius-sm)] border border-[var(--tv-border-brand)] bg-white px-2.5 py-1.5 text-start text-xs font-semibold text-[var(--tv-text-primary)] hover:bg-[var(--tv-brand-soft)] cursor-pointer"
                  >
                    <span className="block font-bold text-[var(--tv-brand-primary)]">
                      {acc.fullName}
                    </span>
                    <span className="block truncate text-[11px] text-[var(--tv-text-muted)]" dir="ltr">
                      {acc.email}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>

      <footer className="text-center text-xs text-[var(--tv-text-muted)]">
        {t.app.footerNote}
      </footer>
    </div>
  );
}
