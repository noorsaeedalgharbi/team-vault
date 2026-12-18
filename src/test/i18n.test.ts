import { describe, expect, it } from 'vitest';
import { ar } from '../i18n/ar';
import { en } from '../i18n/en';

function collectKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  const keys: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      keys.push(...collectKeys(v as Record<string, unknown>, path));
    } else {
      keys.push(path);
      expect(typeof v).toBe('string');
      expect(String(v).trim().length).toBeGreaterThan(0);
    }
  }
  return keys.sort();
}

describe('Bilingual Localization (AR & EN)', () => {
  it('has 100% key parity between Arabic and English dictionaries', () => {
    const arKeys = collectKeys(ar as unknown as Record<string, unknown>);
    const enKeys = collectKeys(en as unknown as Record<string, unknown>);
    expect(arKeys).toEqual(enKeys);
  });

  it('includes all mandatory Arabic domain labels from the project specification', () => {
    expect(ar.app.name).toBe('خزنة الفريق');
    expect(ar.nav.myFiles).toBe('ملفاتي');
    expect(ar.nav.sharedWithMe).toBe('مشاركة معي');
    expect(ar.nav.companyDashboard).toBe('لوحة الشركة');
    expect(ar.fileAccess.deniedTitle).toBe('ما عندك صلاحية');
    expect(ar.sharedWithMe.emptyTitle).toBe('ما في ملفات مشتركة');
    expect(ar.shareModal.revokeButton).toBe('إلغاء المشاركة');
  });
});
