import { Globe } from 'lucide-react';
import { useI18n } from '../../i18n/useI18n';

export function LanguageSwitcher({ compact = false }: { compact?: boolean }) {
  const { locale, t, setLocale } = useI18n();
  const nextLocale = locale === 'ar' ? 'en' : 'ar';
  const nextLabel = locale === 'ar' ? t.app.switchToEnglish : t.app.switchToArabic;

  return (
    <button
      type="button"
      onClick={() => setLocale(nextLocale)}
      aria-label={`${t.app.languageLabel}: ${nextLabel}`}
      data-testid="language-switcher"
      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[var(--tv-radius-md)] border border-[var(--tv-border-default)] bg-white px-3 py-1.5 text-sm font-semibold text-[var(--tv-text-primary)] shadow-xs transition-colors hover:bg-[var(--tv-bg-subtle)] hover:border-[var(--tv-border-brand)] cursor-pointer"
    >
      <Globe className="h-4 w-4 text-[var(--tv-brand-primary)]" aria-hidden="true" />
      <span>{compact ? nextLocale.toUpperCase() : nextLabel}</span>
    </button>
  );
}
