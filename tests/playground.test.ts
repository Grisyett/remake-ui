import { describe, expect, test } from 'bun:test';
import { appearanceTokens, defaultAppearance, exportAppearanceCss, importAppearanceCss, parseAppearance } from '../packages/themes';
import { exampleCode } from '../demo/codegen';

describe('theme import and export', () => {
  test('merges missing defaults without sharing surfaces', () => {
    const a = parseAppearance({ accent: '#abcdef', surfaces: { panel: '#ffffff' } });
    const b = parseAppearance({});
    expect(a.mode).toBe('dark');
    expect(a.surfaces.panel).toBe('#ffffff');
    expect(b.surfaces).toEqual({});
    expect(b.surfaces).not.toBe(defaultAppearance().surfaces);
  });
  test('rejects malformed values and unknown fields', () => {
    for (const invalid of [null, [], { unknown: true }, { radius: 25 }, { height: 23 }, { borderWidth: -1 }, { borderOpacity: 101 }, { weight: 450 }, { fontSize: 18.1 }, { accent: 'red' }, { surfaces: { app: 'url(evil)' } }, { surfaces: { shadow: '#ffffff' } }, { motion: 'instant' }]) {
      expect(() => parseAppearance(invalid)).toThrow();
    }
  });
  test('CSS round trips only exact generated declarations', () => {
    const settings = parseAppearance({ mode: 'system', density: 'custom', height: 47, radius: 24, surfaces: { panel: '#ffffff' }, accent: '#7c3aed' });
    const css = exportAppearanceCss(settings, 'light');
    expect(importAppearanceCss(css)).toEqual(settings);
    expect(() => importAppearanceCss(`${css}\nbody { display: none; }`)).toThrow();
    expect(() => importAppearanceCss(css.replace('--radius-md: 24px;', '--radius-md: 0px;'))).toThrow();
    expect(() => importAppearanceCss('body { color: red; }')).toThrow();
    expect(appearanceTokens(settings, 'light')['--control-height-md']).toBe('47px');
    expect(appearanceTokens(settings, 'light')['--control-height-sm']).toBe('43px');
    expect(appearanceTokens(settings, 'light')['--radius-md']).toBe('24px');
  });
  test('keeps custom selections legible and accepts previous appearance exports', () => {
    for (const [accent, foreground] of [['#000000', '#ffffff'], ['#ffffff', '#000000']] as const) {
      const settings = parseAppearance({ accent });
      for (const theme of ['light', 'dark'] as const) {
        const tokens = appearanceTokens(settings, theme);
        expect(tokens['--color-bg-selected']).toBe(accent);
        expect(tokens['--color-text-on-selection']).toBe(foreground);
        const css = exportAppearanceCss(settings, theme);
        expect(importAppearanceCss(css)).toEqual(settings);
        const selection = `--color-text-on-selection: ${foreground};`;
        expect(importAppearanceCss(css.replace('\n' + selection, ''))).toEqual(settings);
        expect(() => importAppearanceCss(css.replace(selection, `--color-text-on-selection: ${accent};`))).toThrow();
      }
    }
  });
  test('chooses a readable foreground and accent against the configured panel', () => {
    for (const [panel, foreground] of [['#ffffff', '#000000'], ['#000000', '#ffffff'], ['#777777', '#000000']] as const) {
      const tokens = appearanceTokens(parseAppearance({ surfaces: { panel }, accent: '#777777' }), 'dark');
      expect(tokens['--color-text']).toBe(foreground);
      expect(tokens['--color-bg-panel']).toBe(panel);
      expect(tokens['--color-text-accent']).toBe(tokens['--color-border-focus']);
    }
  });
});

describe('portable example code', () => {
  test('maps exported components and keeps unavailable examples advisory', () => {
    for (const [id, name] of Object.entries({ BaseButton: 'Button', BaseAlert: 'Alert', BaseNotification: 'Notification', BaseEmptyState: 'EmptyState', BaseJsonEditor: 'JsonEditor', Card: 'Card', SearchInput: 'SearchInput', NavigationList: 'NavigationList' })) {
      const result = exampleCode(id, {});
      expect(result.portable).toBe(true);
      expect(result.vue).toContain(`import { ${name} } from '@remakelive/ui'`);
      expect(result.tag).toContain(`<${name}`);
    }
    const combo = exampleCode('BaseComboBox', { disabled: true });
    expect(combo.portable).toBe(true);
    expect(combo.tag).toContain('<ComboBox');
    expect(combo.tag).toContain(':disabled="true"');
    expect(exampleCode('constructor', {}).portable).toBe(false);
  });
  test('escapes hostile values and excludes unknown overrides', () => {
    const title = '</script><img src=x onerror="alert(1)">{{bad}}';
    const result = exampleCode('BaseEmptyState', { title, bogus: 'danger' });
    expect(result.tag).not.toContain('<img');
    expect(result.tag).not.toContain('{{bad}}');
    expect(result.tag).toContain('&lt;/script&gt;');
    expect(result.vue.match(/<\/script>/g)).toHaveLength(1);
    expect(result.props).not.toContain('bogus');
  });
});
