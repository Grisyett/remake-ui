import { inject, ref, type InjectionKey, type Ref } from 'vue';
import { englishMessages } from './english';

export interface UiLocale {
  locale: Readonly<Ref<string>>;
  t: (key: string, params?: Record<string, unknown>) => string;
  n: (value: number) => string;
  localizedText: (value: unknown) => string;
}

export const uiLocaleKey: InjectionKey<UiLocale> = Symbol('remake-ui-locale');

function message(key: string): string | undefined {
  const value = key.split('.').reduce<unknown>(
    (current, part) => current && typeof current === 'object' ? Reflect.get(current, part) : undefined,
    englishMessages,
  );
  return typeof value === 'string' ? value : undefined;
}

const english: UiLocale = {
  locale: ref('en'),
  t: (key, params) => (message(key) ?? key).replace(/\{([^{}]+)\}/g, (token, name: string) =>
    params && Object.hasOwn(params, name) ? String(params[name]) : token),
  n: value => new Intl.NumberFormat('en').format(value),
  localizedText: value => {
    if (typeof value === 'string') return value;
    if (!value || typeof value !== 'object' || Array.isArray(value)) return '';
    const key: unknown = Reflect.get(value, 'i18key');
    const fallback: unknown = Reflect.get(value, 'default');
    return (typeof key === 'string' && message(key)) || (typeof fallback === 'string' ? fallback : '');
  },
};

export function useUiLocale(): UiLocale {
  return inject(uiLocaleKey, english);
}
