import { createContext, useContext } from 'react';
import type { Locale, TranslationDictionary } from './types';

export interface I18nContextValue {
  locale: Locale;
  dir: 'rtl' | 'ltr';
  t: TranslationDictionary;
  setLocale: (next: Locale) => void;
  toggleLocale: () => void;
  formatBytes: (bytes: number) => string;
  formatDate: (isoDate: string) => string;
  formatNumber: (value: number) => string;
}

export const I18nContext = createContext<I18nContextValue | null>(null);

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used within an I18nProvider');
  }
  return ctx;
}
