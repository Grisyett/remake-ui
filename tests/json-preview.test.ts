import { describe, expect, test } from 'bun:test';
import { computed, reactive, shallowReactive } from 'vue';
import { createJsonScanBudget } from '../src/advanced/ui/json/json-children';
import { diffJson, jsonEqual } from '../src/advanced/ui/json/json-diff';
import { editableJsonText, linesText, prettyJson, tokenizeJson } from '../src/advanced/ui/json/json-tokens';
import { buildTree, ROOT_ID } from '../src/advanced/ui/json/json-tree';

function addSkippedKeys(record: object, count: number, get: () => undefined): void {
  for (let i = 0; i < count; i++) {
    Object.defineProperty(record, 'skip' + i, { enumerable: true, get });
  }
}

describe('JSON preview scan limits', () => {
  test('stops looking for a comma after a bounded number of skipped keys', () => {
    let reads = 0;
    const doc = { first: 1 };
    addSkippedKeys(doc, 100_000, () => { reads++; return undefined; });
    const preview = tokenizeJson(doc, { maxLines: 2 });
    expect(linesText(preview.lines)).toBe('{\n  "first": 1');
    expect(preview.truncated).toBe(true);
    expect(reads).toBeLessThanOrEqual(8);
    expect(diffJson(doc, { first: 1 }, { maxLines: 3 })).toMatchObject({ truncated: true, identical: false });
    expect(reads).toBeLessThanOrEqual(16);
  });

  test('charges every level to one budget and only reports exhaustion if more keys exist', () => {
    let reads = 0;
    const omitted = () => { reads++; return undefined; };
    const options = { maxLines: 4, maxChars: 50 };
    const limit = createJsonScanBudget(options.maxLines, options.maxChars).remaining;
    const doc = { nested: {} };
    addSkippedKeys(doc.nested, limit - 2, omitted);
    addSkippedKeys(doc, 1, omitted);
    expect(tokenizeJson(doc, options).truncated).toBe(false);
    expect(reads).toBe(limit - 1);
    // One more sibling, whose value cannot be known within the scan budget.
    const extra = Object.defineProperty(doc, 'extra', { enumerable: true, get: omitted });
    reads = 0;
    expect(tokenizeJson(extra, options).truncated).toBe(true);
    expect(reads).toBe(limit - 1);
  });

  test('the character budget limits skipped properties too, without cutting full exports', () => {
    let reads = 0;
    const doc: Record<string, unknown> = {};
    addSkippedKeys(doc, 12_000, () => { reads++; return undefined; });
    doc.last = false;
    const partial = tokenizeJson(doc, { maxLines: Infinity, maxChars: 2 });
    expect(partial.truncated).toBe(true);
    expect(linesText(partial.lines)).toBe('{');
    expect(reads).toBeLessThanOrEqual(8);
    expect(JSON.parse(prettyJson(doc))).toEqual({ last: false });
    expect(JSON.parse(prettyJson(doc, { sortKeys: true }))).toEqual({ last: false });
    expect(JSON.parse(editableJsonText(doc))).toEqual({ last: false });
  });
});

describe('Vue receivers in JSON previews and exports', () => {
  test('uses private fields with the original receiver, once per invocation', () => {
    let calls = 0;
    class Secret {
      #id = 42;
      toJSON(key: string) {
        calls++;
        return { id: this.#id, key };
      }
    }
    const value = reactive(new Secret());
    const expected = JSON.stringify({ id: 42, key: '' }, null, 2);
    expect(linesText(tokenizeJson(value).lines)).toBe(expected);
    expect(prettyJson(value)).toBe(expected);
    expect(prettyJson(value, { sortKeys: true })).toBe(expected);
    expect(editableJsonText(value)).toBe(expected);
    expect(calls).toBe(4);
    const tree = buildTree(value, { expanded: new Set([ROOT_ID]) });
    expect(tree.rows.find(row => row.label === '"id"')?.tokens[0].text).toBe('42');
    expect(jsonEqual(value, { id: 42, key: '' })).toBe(true);
  });

  test('a nested WeakMap lookup cannot silently drop a reactive class instance', () => {
    const labels = new WeakMap<object, string>();
    class Label {
      constructor(value: string) { labels.set(this, value); }
      toJSON() { return labels.get(this); }
    }
    const item = reactive(new Label('ok'));
    for (const doc of [{ item }, shallowReactive({ item }), reactive({ item: new Label('ok') })]) {
      expect(JSON.parse(prettyJson(doc))).toEqual({ item: 'ok' });
      expect(JSON.parse(linesText(tokenizeJson(doc).lines))).toEqual({ item: 'ok' });
      expect(diffJson(doc, {}).identical).toBe(false);
    }
    const full = JSON.parse(editableJsonText({ items: Array(5100).fill(null), item }));
    expect(full.items).toHaveLength(5100);
    expect(full.item).toBe('ok');
  });

  test('plain nested fields and ordinary object toJSON calls still track reactive reads', () => {
    const doc = reactive({
      settings: { enabled: true },
      entry: { count: 1, toJSON() { return this.count; } },
    });
    const preview = computed(() => linesText(tokenizeJson(doc).lines));
    const copy = computed(() => prettyJson(doc));
    expect(JSON.parse(preview.value)).toEqual({ settings: { enabled: true }, entry: 1 });
    expect(copy.value).toBe(preview.value);
    doc.settings.enabled = false;
    doc.entry.count = 2;
    expect(JSON.parse(preview.value)).toEqual({ settings: { enabled: false }, entry: 2 });
    expect(copy.value).toBe(preview.value);
  });

  test('full serialization unboxes primitive wrappers and never retries a throwing method', () => {
    let calls = 0;
    const broken = reactive({ toJSON() { calls++; throw new Error('unavailable'); } });
    const values = [new Boolean(false), new Number(4), new String('abc'), broken];
    expect(prettyJson(values)).toBe(JSON.stringify([false, 4, 'abc', null], null, 2));
    expect(calls).toBe(1);
  });
});
