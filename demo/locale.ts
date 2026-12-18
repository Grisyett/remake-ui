import { i18n } from './catalog-kit/shared/i18n/i18n.ts';
import { normalizeLocale } from './catalog-kit/shared/i18n/supported-locales.ts';

/** Locales with shipped message files for the gallery and design devtools. */
export const shippedLocales = ['en', 'es'] as const;
export type ShellLocale = (typeof shippedLocales)[number];
export const localeStorageKey = 'remake-ui:locale:v1';
export const defaultLocale: ShellLocale = 'es';

export function shippedLocale(value: unknown): ShellLocale | undefined {
  const normalized = normalizeLocale(value);
  return normalized && (shippedLocales as readonly string[]).includes(normalized)
    ? normalized as ShellLocale
    : undefined;
}

export interface LocaleSources {
  search?: string | null;
  stored?: unknown;
  languages?: readonly (string | null | undefined)[];
}

/**
 * Resolution order: explicit `?lang=` link parameter, then the persisted
 * choice, then the browser language list, then the gallery default.
 */
export function resolveLocale(sources: LocaleSources): ShellLocale {
  const fromSearch = shippedLocale(new URLSearchParams(sources.search ?? '').get('lang'));
  if (fromSearch) return fromSearch;
  const stored = shippedLocale(sources.stored);
  if (stored) return stored;
  for (const language of sources.languages ?? []) {
    const candidate = shippedLocale(language);
    if (candidate) return candidate;
  }
  return defaultLocale;
}

export function initialLocale(): ShellLocale {
  let stored: string | null = null;
  try { stored = localStorage.getItem(localeStorageKey); } catch { /* Storage may be unavailable. */ }
  return resolveLocale({
    search: location.search,
    stored,
    languages: navigator.languages?.length ? [...navigator.languages] : [navigator.language],
  });
}

export function currentLocale(): ShellLocale {
  return shippedLocale(i18n.global.locale.value) ?? defaultLocale;
}

export function activateLocale(locale: ShellLocale): void {
  i18n.global.locale.value = locale;
  document.documentElement.lang = locale;
  try { localStorage.setItem(localeStorageKey, locale); } catch { /* Storage may be unavailable. */ }
}
