import { createI18n } from 'vue-i18n';
import en from './en.json';
import es from './es.json';

export const i18n = createI18n({ legacy: false, locale: 'en', fallbackLocale: 'en', messages: { en, es } });

export function localizedText(value: unknown): string {
  if (typeof value === 'string') return value;
  if (!value || typeof value !== 'object' || Array.isArray(value)) return '';
  const { i18key, default: fallback } = value as { i18key?: unknown; default?: unknown };
  if (typeof i18key === 'string' && i18key && (i18n.global.te(i18key) || i18n.global.te(i18key, 'en'))) {
    try {
      return i18n.global.t(i18key);
    } catch {
      const read = (locale: 'en' | 'es') => i18key.split('.').reduce<unknown>(
        (item, key) => item && typeof item === 'object' ? Reflect.get(item, key) : undefined,
        i18n.global.getLocaleMessage(locale),
      );
      const locale = i18n.global.locale.value === 'es' ? 'es' : 'en';
      const raw = read(locale) ?? read('en');
      if (typeof raw === 'string') return raw;
      return typeof fallback === 'string' ? fallback : i18key;
    }
  }
  return typeof fallback === 'string' ? fallback : '';
}
