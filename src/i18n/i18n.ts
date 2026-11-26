import en from './locales/en.json';
import es from './locales/es.json';
import type { LanguagePreference, ValidationIssue } from '../config/schema';
import type { HassLocale } from '../types/hass';

export type SupportedLocale = 'en' | 'es';
export type LocaleDictionary = typeof en;

export const LOCALES: Record<SupportedLocale, LocaleDictionary> = {
  en,
  es,
};

/**
 * Resolves display locale from explicit card override -> Home Assistant locale -> English fallback.
 */
export function resolveLocale(
  preference: LanguagePreference | undefined,
  hassLocale: HassLocale | undefined,
): SupportedLocale {
  const candidate = (
    preference && preference !== 'auto'
      ? preference
      : (hassLocale?.language ?? 'en')
  )
    .trim()
    .toLowerCase();

  if (candidate.startsWith('es')) {
    return 'es';
  }
  return 'en';
}

function lookupKey(dict: Record<string, unknown>, keyPath: string): string | undefined {
  const parts = keyPath.split('.');
  let current: unknown = dict;
  for (const part of parts) {
    if (!current || typeof current !== 'object' || !(part in current)) {
      return undefined;
    }
    current = (current as Record<string, unknown>)[part];
  }
  return typeof current === 'string' ? current : undefined;
}

/**
 * Translates a dot-separated key with English fallback.
 */
export function t(key: string, locale: SupportedLocale = 'en'): string {
  const primary = lookupKey(LOCALES[locale] as unknown as Record<string, unknown>, key);
  if (primary !== undefined) {
    return primary;
  }
  const fallback = lookupKey(LOCALES.en as unknown as Record<string, unknown>, key);
  return fallback ?? key;
}

/**
 * Resolves a human-friendly localized description for a ConfigValidationResult issue.
 * Falls back gracefully to `issue.message` when no dedicated translation exists.
 */
export function formatValidationIssue(
  issue: ValidationIssue,
  locale: SupportedLocale = 'en',
): string {
  const key = `validation.codes.${issue.code}`;
  const localized = t(key, locale);
  return localized !== key ? localized : issue.message;
}

/**
 * Collects all flattened dot-separated keys in a locale dictionary (used for parity testing).
 */
export function collectLocaleKeys(
  node: Record<string, unknown>,
  prefix = '',
): string[] {
  const keys: string[] = [];
  for (const [k, v] of Object.entries(node)) {
    const full = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      keys.push(...collectLocaleKeys(v as Record<string, unknown>, full));
    } else {
      keys.push(full);
    }
  }
  return keys.sort();
}
