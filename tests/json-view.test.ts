import { describe, expect, test } from 'bun:test';
import { effectScope } from 'vue';
import { buildTree, expandableIds, ROOT_ID } from '../src/advanced/ui/json/json-tree';
import { linesText, plainTextLines, prettyJson, tokenizeJson, tokenizeJsonSource } from '../src/advanced/ui/json/json-tokens';
import { useJsonCopy } from '../src/advanced/ui/json/use-json-copy';
import { createComponentRenderer } from './render-component';

describe('JSON output', () => {
  test('matches JSON.stringify across nested containers, skipped values and key-dependent serialization', () => {
    const keyed = { toJSON: (key: string) => ({ key }) };
    const value = { empty: {}, nested: [keyed, , undefined, Infinity, [], { sub: [0, false] }], keyed, absent: undefined };
    expect(linesText(tokenizeJson(value).lines)).toBe(JSON.stringify(value, null, 2));
    expect(prettyJson({ b: keyed, a: 0 }, { sortKeys: true })).toBe(JSON.stringify({ a: 0, b: keyed }, null, 2));
    expect(linesText(tokenizeJson({ get broken() { throw Error(); }, ok: true }).lines)).toBe('{\n  "ok": true\n}');
  });

  test('enforces budgets on every token, including the root, and counts real line breaks', () => {
    for (const source of ['"long text"', '{"long key":["abc",true]}', 'invalid\nraw text', '🚀🚀🚀']) {
      const full = tokenizeJsonSource(source);
      const expected = linesText(full.lines);
      expect(tokenizeJsonSource(source, { maxChars: expected.length, maxLines: full.lines.length })).toEqual(full);
      for (let maxChars = 0; maxChars < expected.length; maxChars += 1) {
        const clipped = tokenizeJsonSource(source, { maxChars });
        const text = linesText(clipped.lines);
        expect(text.length).toBeLessThanOrEqual(maxChars);
        expect(text).not.toMatch(/[\uD800-\uDBFF]…/);
        expect(clipped.truncated).toBe(true);
      }
      expect(tokenizeJsonSource(source, { maxLines: 0 }).lines).toEqual([]);
    }
    expect(linesText(plainTextLines('a\r\nb\n', { maxChars: 4 }).lines)).toBe('a\nb\n');
    expect(linesText(tokenizeJson('long', { maxLineChars: 3 }).lines)).toBe('"l…');
    expect(tokenizeJson(undefined, { maxChars: 0 }).truncated).toBe(false);
  });

  test('falls back to the original source when JSON.parse would lose an integer', () => {
    const source = '{"id":9007199254740993}';
    const output = tokenizeJsonSource(source);
    expect(output.plain).toBe(true);
    expect(linesText(output.lines)).toBe(source);
  });

  test('only reads the visible prefix of large arrays and objects', () => {
    let reads = 0;
    const items = new Proxy(new Array(1_000_000), {
      get(target, key, receiver) {
        if (/^\d+$/.test(String(key))) reads += 1;
        return Reflect.get(target, key, receiver);
      },
    });
    expect(linesText(tokenizeJson(items, { maxLines: 2 }).lines)).toBe('[\n  null,');
    expect(reads).toBeLessThanOrEqual(2);
    reads = 0;
    const summary = buildTree(items, { expanded: new Set() });
    expect(summary.rows[0].count).toBe(items.length);
    expect(reads).toBe(0);
    const heading = buildTree(items, { expanded: new Set([ROOT_ID]), maxRows: 1 });
    expect(heading.rows).toHaveLength(1);
    expect(heading.truncated).toBe(true);
    expect(reads).toBe(0);
    const visible = buildTree(items, { expanded: new Set([ROOT_ID]), maxChildren: 3 });
    expect(reads).toBe(3);
    expect(visible.rows.find(row => row.kind === 'more')?.count).toBe(items.length - 3);
    expect(visible.truncated).toBe(true);
    reads = 0;
    tokenizeJson({ a: 1, b: 2, get later() { reads += 1; return 3; } }, { maxLines: 2 });
    expect(reads).toBe(0);
  });
});

describe('JSON tree', () => {
  test('expands the same index paths that are rendered and does not follow cycles', () => {
    const shared = { n: false };
    const value: Record<string, unknown> = { z: [shared], ignored: undefined, a: shared };
    value.self = value;
    const expanded = expandableIds(value, { sortKeys: true });
    expect([...expanded]).toEqual(['$', '$/0', '$/2', '$/2/0']);
    const tree = buildTree(value, { expanded, sortKeys: true });
    expect(tree.rows.filter(row => row.open).map(row => row.id)).toEqual([...expanded]);
    expect(tree.rows.find(row => row.label === '"self"')?.tokens[0].text).toBe('"[Circular]"');
    expect(tree.truncated).toBe(false);
    expect([...expandableIds(value, { maxChildren: 1, maxDepth: 2 })]).toEqual(['$', '$/0']);
  });

  test('honors visible character and row limits even with deeply nested data', () => {
    const clipped = buildTree('long value', { expanded: new Set(), maxChars: 5 });
    expect(clipped.rows[0].tokens[0].text).toBe('"lon…');
    expect(clipped.truncated).toBe(true);
    let deep: unknown = 42;
    for (let i = 0; i < 10_000; i += 1) deep = [deep];
    const options = { maxRows: 10, maxDepth: Infinity };
    const expanded = expandableIds(deep, options);
    const tree = buildTree(deep, { ...options, expanded });
    expect(tree.rows).toHaveLength(10);
    expect(tree.rows.every(row => row.open)).toBe(true);
    expect(tree.truncated).toBe(true);
  });

  const renderComponent = createComponentRenderer();
  const view = '/src/advanced/ui/json/BaseJsonView.vue';
  test('labels tree controls and offers wrapping in tree mode', async () => {
    const html = await renderComponent(view, { mode: 'tree', value: { data: [1] }, label: 'My document' });
    expect(html).toContain('aria-label="My document"');
    expect(html).toContain('aria-label="Wrap lines"');
    expect(html).toContain('aria-label="JSON document"');
    expect(html).toContain('aria-expanded="true"');
    expect(html).toContain('aria-expanded="false"');
  });

  test('falls back to escaped plain text for malformed JSON, even in tree mode', async () => {
    const html = await renderComponent(view, { mode: 'tree', source: '<script>bad', switchable: true, maxChars: 4, copyable: false });
    expect(html).toContain('&lt;sc…');
    expect(html).toContain('Only part of the document is shown.');
    expect(html).not.toContain('aria-label="Copy JSON"');
    expect(html).not.toContain('aria-label="Tree view"');
  });
});

test('a failed clipboard write never reuses earlier success and a late result cannot outlive its scope', async () => {
  const original = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
  const scope = effectScope();
  let current = 'first';
  const copied: string[] = [];
  let finish!: () => void;
  const pending = new Promise<void>(resolve => { finish = resolve; });
  try {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
      writeText: async (text: string) => {
        if (text === 'failed') throw Error('Denied');
        if (text === 'pending') await pending;
      },
    } });
    const feedback = scope.run(() => useJsonCopy(() => current, text => copied.push(text)))!;
    await feedback.copy();
    expect(feedback.copied.value).toBe(true);
    current = 'failed';
    await feedback.copy();
    expect(feedback.failed.value).toBe(true);
    expect(feedback.copied.value).toBe(false);
    current = 'pending';
    const late = feedback.copy();
    scope.stop();
    finish();
    await late;
    expect(copied).toEqual(['first']);
  } finally {
    scope.stop();
    if (original) Object.defineProperty(navigator, 'clipboard', original);
    else Reflect.deleteProperty(navigator, 'clipboard');
  }
});
