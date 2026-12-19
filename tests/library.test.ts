import { describe, expect, test } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { compileScript, compileTemplate, parse } from 'vue/compiler-sfc';
import { exampleCode } from '../demo/codegen';
import { libraryExamples } from '../demo/libraryExamples';
import { normalizeNumber } from '../src/components/numberValue';
import { virtualRange } from '../src/components/virtualRange';

function compileExample(id: string, overrides: Record<string, string | number | boolean> = {}, source?: string) {
  const example = exampleCode(id, overrides, source);
  expect(example.portable).toBe(true);
  expect(example.vue).toContain('<div class="rm-theme">');
  const parsed = parse(example.vue, { filename: `${id}.vue` });
  expect(parsed.errors).toEqual([]);
  expect(parsed.descriptor.scriptSetup).not.toBeNull();
  expect(parsed.descriptor.template).not.toBeNull();
  compileScript(parsed.descriptor, { id });
  const template = compileTemplate({ source: parsed.descriptor.template?.content ?? '', filename: `${id}.vue`, id });
  expect(template.errors).toEqual([]);
  return example;
}

describe('portable component examples', () => {
  test('advanced and chart previews also compile with their public package imports', () => {
    const status = compileExample('BaseStatusAction', { disabled: true, tone: 'success' });
    expect(status.tag).toContain('action-label="Ver detalles"');
    expect(status.tag).toContain(':disabled="true"');
    for (const filename of readdirSync('demo/portable').filter(name => name.endsWith('.vue'))) {
      const source = readFileSync('demo/portable/' + filename, 'utf8');
      const { vue, tag } = compileExample(filename.slice(0, -4), {}, source);
      expect(tag.length).toBeGreaterThan(0);
      expect(vue).toContain("import '@remakelive/ui/styles.css'");
      expect(vue).toContain(source.includes("from '@remakelive/ui/charts'")
        ? "import '@remakelive/ui/charts.css'" : "import '@remakelive/ui/advanced.css'");
    }
  });

  test('every exported example parses and compiles as a Vue SFC', () => {
    const legacy = ['BaseButton', 'BaseAlert', 'BaseNotification', 'BaseEmptyState', 'BaseJsonEditor', 'Card', 'SearchInput', 'NavigationList'];
    for (const id of [...legacy, ...Object.keys(libraryExamples)]) compileExample(id);
  });

  test('advanced form and JSON examples use the advanced package and contain safe, compilable overrides', () => {
    for (const id of ['BaseJsonView', 'BaseJsonDiff', 'BaseSchemaForm']) {
      const { vue } = compileExample(id);
      expect(vue).toContain("from '@remakelive/ui/advanced'");
      expect(vue).toContain("import '@remakelive/ui/advanced.css'");
    }
    const example = compileExample('BaseSchemaForm', { fieldLabel: '</script><img src=x>', switches: true });
    expect(example.vue.match(/<\/script>/g)).toHaveLength(1);
    expect(example.vue).not.toContain('<img');
    expect(example.tag).not.toContain('field-label');
    expect(example.tag).toContain(':switches="true"');
  });

  test('overrides replace defaults, escape hostile content, and retain the notification tone', () => {
    const text = '</script><img onerror="evil()"> {{ injected }}';
    const password = compileExample('PasswordInput', { label: text, disabled: true });
    expect(password.tag).not.toContain('<img');
    expect(password.tag).toContain('&lt;/script&gt;');
    expect(password.tag.match(/(?:^|\s):?label=/g)).toHaveLength(1);
    const progress = compileExample('Progress', { value: 90, max: 200 });
    expect(progress.tag.match(/(?:^|\s):value=/g)).toHaveLength(1);
    expect(progress.tag.match(/(?:^|\s):max=/g)).toHaveLength(1);
    expect(compileExample('BaseNotification').tag).toContain('tone="ok"');
  });
});

describe('virtual window', () => {
  test('uses bounded overscan and handles ends and empty data', () => {
    expect(virtualRange(1000, 0, 160, 32)).toEqual({ start: 0, end: 8, totalHeight: 32000 });
    expect(virtualRange(1000, 320, 160, 32)).toEqual({ start: 7, end: 18, totalHeight: 32000 });
    expect(virtualRange(1000, 50000, 160, 32)).toEqual({ start: 997, end: 1000, totalHeight: 32000 });
    expect(virtualRange(0, 0, 160, 32)).toEqual({ start: 0, end: 0, totalHeight: 0 });
  });
});

describe('numeric input normalization', () => {
  test('clamps and snaps to the configured step relative to the minimum', () => {
    expect(normalizeNumber(6, 1, 10, 2)).toBe(7);
    expect(normalizeNumber(99, 1, 10, 2)).toBe(9);
    expect(normalizeNumber(-1, 1, 10, 2)).toBe(1);
    expect(normalizeNumber(0.3, 0, 1, 0.1)).toBe(0.3);
  });
});
