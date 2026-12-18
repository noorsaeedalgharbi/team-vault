import React, { useEffect, useMemo, useState } from 'react';
import { ar } from './ar';
import { en } from './en';
import type { Locale } from './types';
import { I18nContext, type I18nContextValue } from './useI18n';

const LOCALE_STORAGE_KEY = 'team_vault_locale';

function resolveInitialLocale(): Locale {
  try {
    const saved = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (saved === 'ar' || saved === 'en') {
      return saved;
    }
  } catch {
    // Ignore storage access errors in restricted environments
  }
  if (typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('en')) {
    return 'en';
  }
  return 'ar';
}

export function I18nProvider({
  children,
  initialLocale,
}: {
  children: React.ReactNode;
  initialLocale?: Locale;
}) {
  const [locale, setLocaleState] = useState<Locale>(() => initialLocale ?? resolveInitialLocale());

  const dir: 'rtl' | 'ltr' = locale === 'ar' ? 'rtl' : 'ltr';
  const t = locale === 'ar' ? ar : en;

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = dir;
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
    } catch {
      // Ignore storage persistence errors
    }
  }, [locale, dir]);

  const value = useMemo<I18nContextValue>(() => {
    const numberLocale = locale === 'ar' ? 'ar-SA-u-nu-latn' : 'en-US';
    const numberFormatter = new Intl.NumberFormat(numberLocale);
    const decimalFormatter = new Intl.NumberFormat(numberLocale, {
      minimumFractionDigits: 1,
      maximumFractionDigits: 2,
    });
    const dateFormatter = new Intl.DateTimeFormat(numberLocale, {
      dateStyle: 'medium',
      timeStyle: 'short',
    });

    const formatBytes = (bytes: number): string => {
      if (!Number.isFinite(bytes) || bytes <= 0) {
        return `0 ${t.units.bytes}`;
      }
      if (bytes < 1024) {
        return `${numberFormatter.format(bytes)} ${t.units.bytes}`;
      }
      const kb = bytes / 1024;
      if (kb < 1024) {
        return `${decimalFormatter.format(kb)} ${t.units.kb}`;
      }
      const mb = kb / 1024;
      if (mb < 1024) {
        return `${decimalFormatter.format(mb)} ${t.units.mb}`;
      }
      const gb = mb / 1024;
      return `${decimalFormatter.format(gb)} ${t.units.gb}`;
    };

    const formatDate = (isoDate: string): string => {
      const parsed = new Date(isoDate);
      if (Number.isNaN(parsed.getTime())) {
        return isoDate;
      }
      return dateFormatter.format(parsed);
    };

    const formatNumber = (num: number): string => numberFormatter.format(num);

    return {
      locale,
      dir,
      t,
      setLocale: (next: Locale) => setLocaleState(next),
      toggleLocale: () => setLocaleState((prev) => (prev === 'ar' ? 'en' : 'ar')),
      formatBytes,
      formatDate,
      formatNumber,
    };
  }, [locale, dir, t]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}
