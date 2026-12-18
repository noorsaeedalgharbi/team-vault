import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Cloud,
  FolderLock,
  LayoutDashboard,
  LogOut,
  Menu,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/useAuth';
import { useI18n } from '../../i18n/useI18n';
import { Alert } from '../ui/Alert';
import { Button } from '../ui/Button';
import { LanguageSwitcher } from '../ui/LanguageSwitcher';
import { BrandWordmark, Logo } from '../ui/Logo';

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, service, signOut } = useAuth();
  const { locale, t } = useI18n();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleSignOut = async () => {
    await signOut();
    setMobileMenuOpen(false);
    navigate('/login');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex min-h-[42px] items-center gap-2 rounded-[var(--tv-radius-md)] px-3.5 py-2 text-sm font-semibold transition-colors ${
      isActive
        ? 'bg-[var(--tv-brand-primary)] text-white shadow-xs'
        : 'text-[var(--tv-text-secondary)] hover:bg-[var(--tv-bg-subtle)] hover:text-[var(--tv-brand-soft-text)]'
    }`;

  return (
    <div className="flex min-h-screen flex-col bg-[var(--tv-bg-canvas)]">
      <a href="#main-content" className="skip-link">
        {t.app.skipToContent}
      </a>

      <header className="sticky top-0 z-30 border-b border-[var(--tv-border-default)] bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to={user?.role === 'admin' ? '/admin' : '/my-files'}
              aria-label={t.app.name}
              className="flex items-center gap-2.5 text-[var(--tv-text-primary)] no-underline min-w-0"
            >
              <Logo size={42} />
              <div className="min-w-0">
                <BrandWordmark locale={locale} size="md" />
                <p className="hidden truncate text-[11px] font-medium text-[var(--tv-text-muted)] sm:block">
                  {t.app.tagline}
                </p>
              </div>
            </Link>
          </div>

          {/* Desktop Navigation */}
          <nav
            aria-label={t.app.name}
            className="hidden md:flex items-center gap-2"
          >
            {user && user.role === 'student' && (
              <>
                <NavLink to="/my-files" className={navLinkClass}>
                  <FolderLock className="h-4 w-4" aria-hidden="true" />
                  <span>{t.nav.myFiles}</span>
                </NavLink>
                <NavLink to="/shared-with-me" className={navLinkClass}>
                  <Users className="h-4 w-4" aria-hidden="true" />
                  <span>{t.nav.sharedWithMe}</span>
                </NavLink>
              </>
            )}

            {user && user.role === 'admin' && (
              <NavLink to="/admin" className={navLinkClass}>
                <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                <span>{t.nav.companyDashboard}</span>
              </NavLink>
            )}
          </nav>

          {/* Desktop Actions */}
          <div className="hidden md:flex items-center gap-2.5">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
                service.mode === 'supabase'
                  ? 'bg-[var(--tv-success-bg)] text-[var(--tv-success-text)]'
                  : 'bg-[var(--tv-warning-bg)] text-[var(--tv-warning-text)]'
              }`}
            >
              <Cloud className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {service.mode === 'supabase'
                  ? t.app.cloudConnectedBadge
                  : t.app.sandboxBadge}
              </span>
            </span>

            <LanguageSwitcher />

            {user && (
              <div className="flex items-center gap-2 border-s border-[var(--tv-border-default)] ps-2.5">
                <div className="text-start leading-tight">
                  <p className="text-sm font-bold text-[var(--tv-text-primary)]">
                    {user.fullName}
                  </p>
                  <p className="text-xs text-[var(--tv-text-muted)]">
                    {user.role === 'admin' ? t.nav.roleAdmin : t.nav.roleStudent}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleSignOut}
                  data-testid="sign-out-btn"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  <span>{t.nav.signOut}</span>
                </Button>
              </div>
            )}
          </div>

          {/* Mobile Controls */}
          <div className="flex items-center gap-2 md:hidden">
            <LanguageSwitcher compact />
            {user && (
              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-expanded={mobileMenuOpen}
                aria-label={mobileMenuOpen ? t.nav.menuClose : t.nav.menuOpen}
                className="inline-flex h-11 w-11 items-center justify-center rounded-[var(--tv-radius-md)] border border-[var(--tv-border-default)] bg-white text-[var(--tv-text-primary)] cursor-pointer"
              >
                {mobileMenuOpen ? (
                  <X className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <Menu className="h-5 w-5" aria-hidden="true" />
                )}
              </button>
            )}
          </div>
        </div>

        {/* Mobile Drawer */}
        {user && mobileMenuOpen && (
          <div className="border-t border-[var(--tv-border-default)] bg-white px-4 py-3 md:hidden space-y-2">
            <div className="flex items-center justify-between rounded-[var(--tv-radius-md)] bg-[var(--tv-bg-subtle)] px-3 py-2">
              <div>
                <p className="text-sm font-bold text-[var(--tv-text-primary)]">
                  {user.fullName}
                </p>
                <p className="text-xs text-[var(--tv-text-secondary)]" dir="ltr">
                  {user.email}
                </p>
              </div>
              <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-[var(--tv-brand-soft-text)]">
                {user.role === 'admin' ? t.nav.roleAdmin : t.nav.roleStudent}
              </span>
            </div>

            <nav className="flex flex-col gap-1.5">
              {user.role === 'student' && (
                <>
                  <NavLink
                    to="/my-files"
                    onClick={() => setMobileMenuOpen(false)}
                    className={navLinkClass}
                  >
                    <FolderLock className="h-4 w-4" aria-hidden="true" />
                    <span>{t.nav.myFiles}</span>
                  </NavLink>
                  <NavLink
                    to="/shared-with-me"
                    onClick={() => setMobileMenuOpen(false)}
                    className={navLinkClass}
                  >
                    <Users className="h-4 w-4" aria-hidden="true" />
                    <span>{t.nav.sharedWithMe}</span>
                  </NavLink>
                </>
              )}

              {user.role === 'admin' && (
                <NavLink
                  to="/admin"
                  onClick={() => setMobileMenuOpen(false)}
                  className={navLinkClass}
                >
                  <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                  <span>{t.nav.companyDashboard}</span>
                </NavLink>
              )}

              <Button
                variant="danger"
                onClick={handleSignOut}
                className="w-full justify-center mt-1"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>{t.nav.signOut}</span>
              </Button>
            </nav>
          </div>
        )}
      </header>

      <main id="main-content" className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">
        {service.mode === 'sandbox' && (
          <Alert
            variant="warning"
            title={t.app.sandboxBannerTitle}
            className="mb-5"
          >
            <p className="text-xs sm:text-sm">{t.app.sandboxBannerBody}</p>
          </Alert>
        )}
        {children}
      </main>

      <footer className="border-t border-[var(--tv-border-default)] bg-white py-4">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 text-center text-xs text-[var(--tv-text-muted)] sm:flex-row sm:px-6">
          <p>{t.app.footerNote}</p>
          <p dir="ltr">v{import.meta.env.VITE_APP_VERSION ?? '1.0.0'}</p>
        </div>
      </footer>
    </div>
  );
}
