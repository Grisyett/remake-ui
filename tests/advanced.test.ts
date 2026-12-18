import { describe, expect, test } from 'bun:test';
import { createApp, h, ref } from 'vue';
import { uiLocaleKey, useUiLocale } from '../src/advanced/locale';
import { describeField } from '../src/advanced/ui/schema-form/lib/schema-fields';
import { filterSearchOptions } from '../src/advanced/ui/search-select/search-option';
import { nextSort } from '../src/advanced/ui/table/table-types';

describe('advanced contracts', () => {
  test('provides English translations and interpolates values without a host', () => {
    const app = createApp({ render: () => h('div') });
    const locale = app.runWithContext(() => useUiLocale());
    expect(locale.locale.value).toBe('en');
    expect(locale.t('jsonView.unchanged', { count: 3 })).toContain('3');
    expect(locale.localizedText({ default: 'Fallback' })).toBe('Fallback');
    expect(locale.t('missing.key')).toBe('missing.key');
  });

  test('uses the host locale and generic custom-search options', () => {
    const app = createApp({ render: () => h('div') });
    const language = ref('es');
    app.provide(uiLocaleKey, {
      locale: language,
      t: key => `es:${key}`,
      n: value => String(value),
      localizedText: value => typeof value === 'string' ? value : '',
    });
    const locale = app.runWithContext(() => useUiLocale());
    expect(locale.t('common.close')).toBe('es:common.close');
    language.value = 'fr';
    expect(locale.locale.value).toBe('fr');
    const options = [{ value: 'one', label: 'One', meta: { detail: 'Detail', iconUrl: '/icon.svg' } }];
    const field = describeField('choice', { type: 'string' }, { picker: 'custom-search' }, options, locale.localizedText);
    expect(field.kind).toBe('custom-search');
    expect(field.options).toEqual(options);
    expect(describeField('choice', { type: 'string' }, { picker: 'gift' }, options, locale.localizedText).kind).toBe('search');
  });

  test('keeps search filtering and table sorting independent of a host', () => {
    const options = [{ value: 'alpha', label: 'First' }, { value: 'beta', label: 'Second' }];
    expect(filterSearchOptions(options, 'second')).toEqual([options[1]]);
    expect(nextSort(null, 'name')).toEqual({ key: 'name', direction: 'asc' });
    expect(nextSort({ key: 'name', direction: 'asc' }, 'name')).toEqual({ key: 'name', direction: 'desc' });
  });
});
