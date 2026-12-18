import { describe, expect, test } from 'bun:test';
import { appearanceTokens, defaultAppearance } from '../demo/appearance';
import { packRows } from '../demo/packRows';
import { highlightJson } from '../src/jsonTokens';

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
    expect(settings).toEqual({ density: 'normal', radius: 6, accent: '#6d8cf0', dots: false, source: false });
    expect(settings).not.toBe(defaultAppearance());
    const normal = appearanceTokens(settings);
    expect(normal['--control-height-sm']).toBe('28px');
    expect(normal['--control-height-md']).toBe('32px');
    expect(normal['--radius-sm']).toBe('3px');
    expect(normal['--radius-md']).toBe('6px');
    const compact = appearanceTokens({ ...settings, density: 'compact', radius: 15, accent: '#f03040' });
    expect(compact['--control-height-sm']).toBe('22px');
    expect(compact['--control-height-md']).toBe('26px');
    expect(compact['--radius-sm']).toBe('8px');
    expect(compact['--radius-md']).toBe('15px');
    expect(compact['--color-accent']).toBe('#f03040');
    expect(compact['--color-border-focus']).toBe('#f03040');
    expect(compact['--color-accent-hover']).toBe('color-mix(in srgb, #f03040 80%, white)');
    expect(appearanceTokens({ ...settings, density: 'spacious' })['--control-height-md']).toBe('40px');
  });
});
