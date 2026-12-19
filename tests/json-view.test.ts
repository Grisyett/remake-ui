import { describe, expect, test } from 'bun:test';
import { computed, effectScope, reactive } from 'vue';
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

  test('budgets separators for both disclosures and leaves, including exact fits', () => {
    const value = { list: ['🚀'], enabled: true };
    for (const expanded of [new Set([ROOT_ID]), expandableIds(value)]) {
      const visibleText = (maxChars: number) => {
        const tree = buildTree(value, { expanded, maxChars });
        const text = tree.rows.map(row => (row.label === null ? '' : row.label + ': ') +
          row.tokens.map(token => token.text).join('')).join('');
        return { text, truncated: tree.truncated };
      };
      const whole = visibleText(Infinity);
      expect(visibleText(whole.text.length)).toEqual({ ...whole, truncated: false });
      for (let limit = 0; limit < whole.text.length; limit++) {
        const preview = visibleText(limit);
        expect(preview.truncated).toBe(true);
        expect(preview.text.length).toBeLessThanOrEqual(limit);
        expect(preview.text).not.toMatch(/[\uD800-\uDBFF]…/);
      }
    }
  });

  test('skipped keys do not consume a closing bracket or create a phantom more row', () => {
    const expanded = new Set([ROOT_ID]);
    const value = { skip: undefined, a: 1, fn: () => {} };
    const whole = buildTree(value, { expanded });
    expect(whole.rows[0].count).toBe(1);
    expect(buildTree(value, { expanded, maxChars: 8 })).toEqual(whole);
    expect(buildTree(value, { expanded, maxChildren: 1 })).toEqual(whole);
  });

  test('does not evaluate a hidden row before checking either traversal budget', () => {
    let reads = 0;
    const hidden = { get later() { reads++; return ['extra']; } };
    const value = { first: [1], get second() { reads++; return hidden; } };
    const nested = [1, hidden];
    const expanded = new Set([ROOT_ID, '$/0']);
    for (const options of [{ maxRows: 3 }, { maxChars: 15 }]) {
      expect(buildTree(value, { ...options, expanded }).truncated).toBe(true);
      expect([...expandableIds(value, options)]).toEqual(['$', '$/0']);
    }
    expect(buildTree(nested, { maxRows: 2, expanded }).rows).toHaveLength(2);
    expect([...expandableIds(nested, { maxRows: 2 })]).toEqual(['$']);
    expect(buildTree(hidden, { maxRows: 1, expanded }).rows).toHaveLength(1);
    expect([...expandableIds(hidden, { maxNodes: 1 })]).toEqual(['$']);
    expect(buildTree(hidden, { maxRows: 0, expanded }).rows).toEqual([]);
    expect(reads).toBe(0);
  });

  test('summarizes missing properties without mistaking them for omitted visible data', () => {
    const expanded = new Set([ROOT_ID]);
    const value = { optional: undefined, fn: () => {}, symbol: Symbol() };
    const empty = buildTree(value, { expanded, maxRows: 1 });
    expect(empty.rows[0]).toMatchObject({ count: 0, expandable: false, tokens: [{ kind: 'punct', text: '{}' }] });
    expect(empty.truncated).toBe(false);
    expect(expandableIds(value, { maxRows: 1 }).size).toBe(0);
    const summary = buildTree({ ...value, data: { toJSON: 'text' }, enabled: false }, { expanded: new Set() });
    expect(summary.rows[0].tokens[0].text).toBe('{2}');
    const known = { ...value, valid: false };
    expect(buildTree(known, { expanded, maxRows: 1 }).truncated).toBe(true);
    const hidden = buildTree(known, { expanded, maxChildren: 0 });
    expect(hidden.rows.find(row => row.kind === 'more')?.count).toBe(1);
    expect(hidden.truncated).toBe(true);
    const sorted = buildTree({ z: 1, b: null, a: undefined }, { expanded, maxChildren: 1, sortKeys: true });
    expect(sorted.rows[1].label).toBe('"b"');
    expect(sorted.rows[0].count).toBe(2);
    expect(sorted.rows[2]).toMatchObject({ kind: 'more', count: 1 });
  });

  test('hidden accessors and serializers stay unevaluated, including the 501st child', () => {
    let reads = 0;
    const entries = {};
    for (let i = 0; i < 501; i++) {
      Object.defineProperty(entries, i, { enumerable: true, get: () => { reads++; return i; } });
    }
    const expanded = new Set([ROOT_ID]);
    const collapsed = buildTree(entries, { expanded: new Set() });
    expect(collapsed.rows[0]).toMatchObject({ countUnknown: true, expandable: true, open: false });
    expect(collapsed.rows[0].tokens[0].text).toBe('{…}');
    const hidden = buildTree(entries, { expanded, maxChildren: 0 });
    expect(hidden.rows[1]).toMatchObject({ kind: 'more', countUnknown: true });
    expect(hidden.truncated).toBe(true);
    const custom = { data: { toJSON() { reads++; return undefined; } } };
    expect(buildTree(custom, { expanded, maxDepth: 0 }).rows[0].countUnknown).toBe(true);
    expect(reads).toBe(0);
    const visible = buildTree(entries, { expanded });
    expect(reads).toBe(500);
    expect(visible.rows[0]).toMatchObject({ countUnknown: true, count: 500 });
    expect(visible.rows[501]).toMatchObject({ kind: 'more', countUnknown: true });
    expect(visible.truncated).toBe(true);
    reads = 0;
    expect([...expandableIds(entries)]).toEqual([ROOT_ID]);
    expect(reads).toBe(500);
  });

  test('shares a scan budget across nested properties even when getters are omitted', () => {
    let reads = 0;
    const skipped = {};
    for (let i = 0; i < 100; i++) {
      Object.defineProperty(skipped, i, { enumerable: true, get: () => { reads++; return undefined; } });
    }
    const expanded = new Set([ROOT_ID, '$/0']);
    const output = buildTree({ skipped }, { expanded, maxRows: 4 });
    expect(reads).toBe(7); // Eight total inspections, including the parent key.
    expect(output.truncated).toBe(true);
    expect(output.rows[1].countUnknown).toBe(true);
    reads = 0;
    const local = buildTree(skipped, { expanded, maxChildren: 1 });
    expect(reads).toBe(8);
    expect(local.truncated).toBe(true);
    expect(local.rows[1]).toMatchObject({ kind: 'more', countUnknown: true });
  });

  test('refreshes descriptor-only summaries when a reactive property becomes serializable', () => {
    const value = reactive<{ optional?: boolean }>({ optional: undefined });
    const tree = computed(() => buildTree(value, { expanded: new Set() }));
    expect(tree.value.rows[0].count).toBe(0);
    value.optional = false;
    expect(tree.value.rows[0].count).toBe(1);
  });

  test('expand all follows the configured row limit beyond 5000 nodes', () => {
    const value = Array.from({ length: 100 }, () => Array.from({ length: 52 }, () => [0]));
    const options = { maxDepth: Infinity, maxRows: 20_000 };
    const expanded = expandableIds(value, options);
    expect(expanded.size).toBe(5301);
    expect(expandableIds(value, { ...options, maxNodes: 5 }).size).toBe(5);
    const tree = buildTree(value, { ...options, expanded });
    expect(tree.truncated).toBe(false);
    expect(tree.rows.every(row => !row.expandable || row.open)).toBe(true);
  });

  test('container identity can distinguish replaced branches while editing other leaves', () => {
    const one = [1], two = [2];
    const value = [one, two];
    const ids = new Map([[one, 'one'], [two, 'two']]);
    const containerId = (path: string, source: object) => path + '@' + ids.get(source as number[]);
    const expanded = expandableIds(value, { containerId });
    one[0] = 3;
    const rows = () => buildTree(value, { expanded, containerId }).rows.filter(row => row.depth === 1 && row.expandable);
    expect(rows().map(row => row.open)).toEqual([true, true]);
    value[0] = [4];
    expect(rows().map(row => row.open)).toEqual([false, true]);
  });

  test('identifies children by the original parent and key even if the label is clipped', () => {
    const key = 'a"long key';
    const value = { [key]: [[1]] };
    const seen: string[] = [];
    const containerId = (path: string, source: object, parent: object, name: string) => {
      expect(Reflect.get(parent, name)).toBe(source);
      seen.push(name);
      return path;
    };
    const expanded = expandableIds(value, { containerId });
    expect(seen).toEqual([key, '0']);
    seen.length = 0;
    const tree = buildTree(value, { expanded, containerId, maxChars: 6 });
    expect(tree.truncated).toBe(true);
    expect(seen).toEqual([key]);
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
    expect(html).toContain('aria-label="&quot;data&quot; [1]"');
    const collapsed = await renderComponent('/src/advanced/ui/json/JsonTreeView.vue', {
      rows: buildTree({ one: true, two: true }, { expanded: new Set() }).rows,
      wrap: false,
    });
    expect(collapsed).toContain('aria-label="JSON document {2}"');
  });

  test('uses an accessible description instead of publishing an invented hidden count', async () => {
    let reads = 0;
    const value = { get extra() { reads++; return 1; } };
    const path = '/src/advanced/ui/json/JsonTreeView.vue';
    const closed = buildTree({ records: value }, { expanded: new Set([ROOT_ID]) });
    const html = await renderComponent(path, { rows: closed.rows, wrap: true });
    expect(html).toContain('aria-label="&quot;records&quot; Further entries not inspected"');
    const partial = buildTree(value, { expanded: new Set([ROOT_ID]), maxChildren: 0 });
    const marker = await renderComponent(path, { rows: partial.rows, wrap: true });
    expect(marker).toContain('Further entries not inspected');
    expect(marker).not.toContain('0 more entries');
    expect(reads).toBe(0);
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
