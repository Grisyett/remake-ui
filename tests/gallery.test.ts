import { describe, expect, test } from 'bun:test';
import { appearanceTokens, defaultAppearance } from '../demo/appearance';
import { packRows } from '../demo/packRows';
import { highlightJson } from '../src/jsonTokens';
import { allowedOverrides, controlsFor } from '../demo/previewProps';

const entries = [
  { id: 'a', size: 'normal' },
  { id: 'b', size: 'wide' },
  { id: 'c', size: 'normal' },
  { id: 'd', size: 'full' },
  { id: 'e', size: 'wide' },
  { id: 'f', size: 'normal' },
] as const;

describe('gallery row packing', () => {
  test('uses fitting entries in stable order and leaves full cards alone', () => {
    expect(packRows(entries, 3).map(({ entry, span }) => [entry.id, span])).toEqual([
      ['a', 1], ['b', 2], ['c', 1], ['e', 2], ['d', 3], ['f', 3],
    ]);
    expect(packRows(entries, 2).map(({ entry, span }) => [entry.id, span])).toEqual([
      ['a', 1], ['c', 1], ['b', 2], ['d', 2], ['e', 2], ['f', 2],
    ]);
    expect(packRows([], 3)).toEqual([]);
  });

  for (const columns of [1, 2, 3, 4, 5]) {
    test(`fills every row without loss or duplicate entries in ${columns} columns`, () => {
      const packed = packRows(entries, columns);
      expect(packed.map(({ entry }) => entry.id).sort()).toEqual(entries.map(entry => entry.id).sort());
      let used = 0;
      for (const { entry, span } of packed) {
        expect(span).toBeGreaterThan(0);
        expect(span).toBeLessThanOrEqual(columns);
        if (entry.size === 'full') {
          expect(used).toBe(0);
          expect(span).toBe(columns);
        }
        used += span;
        expect(used).toBeLessThanOrEqual(columns);
        if (used === columns) used = 0;
      }
      expect(used).toBe(0);
      expect(entries.map(entry => entry.id)).toEqual(['a', 'b', 'c', 'd', 'e', 'f']);
    });
  }
});

describe('JSON editor highlighting', () => {
  test('preserves incomplete, escaped, multiline and HTML-like text', () => {
    const samples = [
      '{"broken": "unfinished\\',
      String.raw`{"message":"a \"quote\" and \\ slash","html":"<img src=x onerror=alert(1)>"}`,
      '{\n  "key": "value",\n  "count": -42,\n  "active": true,\n  "empty": null\n}\n<!-- text -->',
    ];
    for (const sample of samples) {
      const tokens = highlightJson(sample);
      expect(tokens).not.toBeNull();
      expect(tokens?.map(token => token.text).join('')).toBe(sample);
    }
    const escaped = highlightJson(samples[1]) ?? [];
    expect(escaped.filter(token => token.kind === 'key').map(token => token.text)).toEqual(['"message"', '"html"']);
    expect(escaped.filter(token => token.kind === 'string').map(token => token.text)).toEqual([
      String.raw`"a \"quote\" and \\ slash"`, '"<img src=x onerror=alert(1)>"',
    ]);
  });

  test('falls back to plain text above the length and token limits', () => {
    expect(highlightJson('x'.repeat(32_000))?.map(token => token.text).join('')).toBe('x'.repeat(32_000));
    expect(highlightJson('x'.repeat(32_001))).toBeNull();
    expect(highlightJson('1,'.repeat(2000))?.length).toBe(4000);
    expect(highlightJson('1,'.repeat(2001))).toBeNull();
  });
});

describe('appearance tokens', () => {
  test('defaults are independent and tokens reflect density, radius and accent', () => {
    const settings = defaultAppearance();
    expect(settings).toMatchObject({ density: 'normal', radius: 6, accent: '#6d8cf0', dots: false, source: false });
    expect(settings).not.toBe(defaultAppearance());
    const normal = appearanceTokens(settings);
    expect(normal['--control-height-sm']).toBe('28px');
    expect(normal['--control-height-md']).toBe('32px');
    expect(normal['--control-height-lg']).toBe('38px');
    expect(normal['--control-padding-x']).toBe('10px');
    expect([1, 2, 3, 4, 5, 6, 7].map(index => normal[`--space-${index}`])).toEqual(['2px', '4px', '6px', '8px', '12px', '16px', '24px']);
    expect(normal['--radius-sm']).toBe('3px');
    expect(normal['--radius-md']).toBe('6px');
    expect(normal['--radius-lg']).toBe('6px');
    const compact = appearanceTokens({ ...settings, density: 'compact', radius: 15, accent: '#f03040' });
    expect(compact['--control-height-sm']).toBe('22px');
    expect(compact['--control-height-md']).toBe('26px');
    expect(compact['--control-height-lg']).toBe('30px');
    expect(compact['--control-padding-x']).toBe('6px');
    expect([1, 2, 3, 4, 5, 6, 7].map(index => compact[`--space-${index}`])).toEqual(['2px', '3px', '4px', '6px', '9px', '12px', '16px']);
    expect(compact['--radius-sm']).toBe('7.5px');
    expect(compact['--radius-md']).toBe('15px');
    expect(compact['--color-accent']).toBe('#f03040');
    expect(compact['--color-bg-selected']).toBe('#f03040');
    expect(compact['--focus-ring']).toContain('var(--color-border-focus)');
    const spacious = appearanceTokens({ ...settings, density: 'spacious', radius: 0 });
    expect(spacious['--control-height-sm']).toBe('34px');
    expect(spacious['--control-height-md']).toBe('40px');
    expect(spacious['--control-height-lg']).toBe('46px');
    expect(spacious['--control-padding-x']).toBe('14px');
    expect([1, 2, 3, 4, 5, 6, 7].map(index => spacious[`--space-${index}`])).toEqual(['3px', '6px', '8px', '12px', '16px', '20px', '32px']);
    expect(spacious['--radius-sm']).toBe('0px');
    expect(spacious['--radius-md']).toBe('0px');
  });

  test('keeps accents legible in both themes and on hover', () => {
    function luminance(color: string) {
      const channels = [1, 3, 5].map(index => {
        const value = Number.parseInt(color.slice(index, index + 2), 16) / 255;
        return value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4;
      });
      return .2126 * channels[0] + .7152 * channels[1] + .0722 * channels[2];
    }
    function contrast(a: string, b: string) {
      const values = [luminance(a), luminance(b)].sort((x, y) => y - x);
      return (values[0] + .05) / (values[1] + .05);
    }
    for (const theme of ['dark', 'light'] as const) {
      for (const accent of ['#000000', '#ffffff', '#eab308', '#7c3aed', '#777777']) {
        const tokens = appearanceTokens({ ...defaultAppearance(), accent }, theme);
        const foreground = tokens['--color-text-on-accent'];
        const baseContrast = contrast(accent, foreground);
        expect(tokens['--color-accent']).toBe(accent);
        expect(baseContrast).toBeGreaterThanOrEqual(4.5);
        expect(contrast(tokens['--color-accent-hover'], foreground)).toBeGreaterThanOrEqual(baseContrast);
        expect(contrast(tokens['--color-accent-active'], foreground)).toBeGreaterThanOrEqual(baseContrast);
        expect(contrast(tokens['--color-text-accent'], theme === 'dark' ? '#24272e' : '#ffffff')).toBeGreaterThanOrEqual(4.5);
        expect(tokens['--color-border-focus']).toBe(tokens['--color-text-accent']);
      }
    }
  });
});

describe('preview property controls', () => {
  test('supplies independent defaults and only supported controls', () => {
    const first = controlsFor('BaseButton');
    const second = controlsFor('BaseButton');
    expect(first.map(control => control.key)).toEqual(['variant', 'size', 'disabled', 'block']);
    expect(first).not.toBe(second);
    expect(first[0]).not.toBe(second[0]);
    expect(first[0].options).not.toBe(second[0].options);
    expect(controlsFor('BaseSlider').map(control => control.key)).toEqual(['disabled', 'step']);
    expect(controlsFor('Unknown')).toEqual([]);
    expect(controlsFor('constructor')).toEqual([]);
    expect(controlsFor('toString')).toEqual([]);
    expect(controlsFor('__proto__')).toEqual([]);
    expect(controlsFor('IconZap')[0]).toMatchObject({ key: 'size', defaultValue: 52, min: 12, max: 96 });
  });

  test('accepts only changed, correctly typed and bounded allowlisted values', () => {
    expect(allowedOverrides('BaseButton', { variant: 'danger', size: 'md', disabled: true, label: 'unexpected' })).toEqual({ variant: 'danger', disabled: true });
    expect(allowedOverrides('BaseButton', { variant: 'invalid', disabled: 'true', block: false })).toEqual({});
    expect(allowedOverrides('BaseSlider', { step: 10, disabled: true })).toEqual({ step: 10, disabled: true });
    expect(allowedOverrides('BaseSlider', { step: 11 })).toEqual({});
    expect(allowedOverrides('BaseSlider', { step: NaN })).toEqual({});
    expect(allowedOverrides('BaseJsonEditor', { rows: 2 })).toEqual({ rows: 2 });
    expect(allowedOverrides('BaseJsonEditor', { rows: 13 })).toEqual({});
    expect(allowedOverrides('SchemaTextControl', { fieldLabel: 'Mensaje nuevo', placeholder: 'Escribe', compact: true })).toEqual({ fieldLabel: 'Mensaje nuevo', placeholder: 'Escribe' });
  });
});
