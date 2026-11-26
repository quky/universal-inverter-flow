import { describe, expect, it } from 'vitest';
import { LOCALES, collectLocaleKeys, resolveLocale, t } from '../../src/i18n/i18n';

describe('Localization Parity & Locale Resolution', () => {
  it('enforces 100% key parity between en.json and es.json', () => {
    const enKeys = collectLocaleKeys(LOCALES.en as unknown as Record<string, unknown>);
    const esKeys = collectLocaleKeys(LOCALES.es as unknown as Record<string, unknown>);

    expect(enKeys.length).toBeGreaterThan(25);
    expect(esKeys).toEqual(enKeys);
  });

  it('resolves language from card override or hass.locale with English fallback', () => {
    expect(resolveLocale('es', { language: 'en-US' })).toBe('es');
    expect(resolveLocale('auto', { language: 'es-MX' })).toBe('es');
    expect(resolveLocale('auto', { language: 'fr' })).toBe('en');
    expect(resolveLocale(undefined, undefined)).toBe('en');
  });

  it('keeps localized UI text separate from canonical machine enums', () => {
    expect(t('flow.battery_charging', 'en')).toBe('Chg');
    expect(t('flow.battery_charging', 'es')).toBe('Carg');
    expect(t('supply_mode.ats_bypass', 'en')).toBe('ATS');
    expect(t('editor.appearance', 'es')).toBe('Apariencia');
  });
});
