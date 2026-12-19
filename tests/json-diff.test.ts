import { describe, expect, test } from 'bun:test';
import {
  changedTopLevelKeys, diffJson, diffSequences, foldRows, jsonEqual, segmentLine,
} from '../src/advanced/ui/json/json-diff';
import { unifiedDiffRows, visibleDiffRows } from '../src/advanced/ui/json/json-diff-view';
import { parseJsonInput } from '../src/advanced/ui/json/json-input';
import { linesText, prettyJson, tokenizeJson, tokenizeJsonSource } from '../src/advanced/ui/json/json-tokens';
import { createComponentRenderer } from './render-component';

describe('JSON values used for comparisons', () => {
  test('invokes toJSON with the original receiver and key without accessing its call property', () => {
    let reads = 0;
    const toJSON = Object.defineProperty(function (this: { id: number }, key: string) {
      return `${this.id}:${key}`;
    }, 'call', { get() { reads++; throw new Error('not a method'); } });
    const before = { data: { id: 1, toJSON } };
    const after = { data: { id: 2, toJSON } };
    const values = [before.data, after, Object.assign(() => {}, { id: 3, toJSON })];
    expect(linesText(tokenizeJson(values).lines)).toBe(JSON.stringify(values, null, 2));
    expect(prettyJson(before, { sortKeys: true })).toBe(JSON.stringify(before, null, 2));
    expect(diffJson(before, after).identical).toBe(false);
    expect(jsonEqual(before, after)).toBe(false);
    expect(changedTopLevelKeys(before, after).changed).toEqual(['data']);
    expect(reads).toBe(0);
  });

  test('defers resolving siblings until the current container needs its closing comma', () => {
    let reads = 0;
    const value = { a: [1], get b() { reads++; return false; } };
    for (const maxLines of [1, 2, 3]) {
      expect(tokenizeJson(value, { maxLines }).truncated).toBe(true);
    }
    const prefix = '{\n  "a": [\n    1\n  ]';
    expect(linesText(tokenizeJson(value, { maxChars: prefix.length }).lines)).toBe(prefix);
    expect(reads).toBe(0);
    expect(linesText(tokenizeJson(value, { maxLines: 4 }).lines)).toBe(prefix + ',');
    expect(reads).toBe(1);
    expect(linesText(tokenizeJson(value).lines)).toBe(JSON.stringify(value, null, 2));
  });

  test('bounds fallback indentation without clipping deep values or changing key order', () => {
    const depth = 350;
    // BigInt forces the tolerant fallback even on engines with an iterative JSON.stringify.
    let nested: unknown = { z: 1n, a: 2 };
    for (let i = 0; i < depth; i++) nested = [nested];
    for (const sortKeys of [true, false]) {
      const text = prettyJson(nested, { sortKeys });
      expect(text.length).toBeLessThan(depth * 500);
      const expected = sortKeys ? '{"a":2,"z":1}' : '{"z":1,"a":2}';
      expect(text.replace(/\s+/g, '')).toBe('['.repeat(depth) + expected + ']'.repeat(depth));
    }
  });

  test('preserves raw source when a fractional part would disappear or underflow to zero', () => {
    for (const literal of ['1e-500', '-2E-324', '12.9999999999999999', '9007199254740991.1', '100000000000000001e-17']) {
      const source = `{"nested":[${literal}]}`;
      expect(parseJsonInput(source)).toEqual({ error: 'numberRange' });
      const result = tokenizeJsonSource(source);
      expect(result.plain).toBe(true);
      expect(linesText(result.lines)).toBe(source);
    }
  });

  test('keeps malformed text lines, including a final lone carriage return', () => {
    const source = 'bad\rrow\r\nend\r';
    const result = tokenizeJsonSource(source, { maxLines: 4, maxChars: 12 });
    expect(linesText(result.lines)).toBe('bad\nrow\nend\n');
    expect(result.truncated).toBe(false);
    expect(tokenizeJsonSource(source, { maxLines: 3 }).truncated).toBe(true);
  });

  test('accepts ordinary decimals, exponents and escaped numeric-looking text', () => {
    const source = String.raw`{"1e500":"a \"quoted\" 1e-500 \\ 9007199254740993", "numbers":[0, -0, 0.10, 1.20e1, 120e-1, 0e-999, 5e-324, 1E-7, 1.25e+2, 0.30000000000000004]}`;
    expect(parseJsonInput(source)).toEqual({ value: JSON.parse(source) });
    expect(parseJsonInput('[1e-]')).toEqual({ error: 'invalid' });
    const depth = 10_000;
    expect(parseJsonInput('['.repeat(depth) + '0.25' + ']'.repeat(depth)).error).toBeUndefined();
  });
});

describe('JSON edit scripts', () => {
  test('reconstructs both sequences with a shortest script, including repeated lines', () => {
    const sequences = ['', 'a', 'ab', 'ba', 'aaa', 'aba', 'abba', 'baab', 'abcaba'];
    for (const before of sequences) for (const after of sequences) {
      // Small independent insert/delete distance oracle.
      let distances = Array.from({ length: after.length + 1 }, (_, index) => index);
      for (const char of before) {
        const next = [distances[0] + 1];
        for (let j = 0; j < after.length; j += 1) {
          next.push(char === after[j] ? distances[j] : 1 + Math.min(next[j], distances[j + 1]));
        }
        distances = next;
      }
      const distance = distances[after.length];
      const script = diffSequences([...before], [...after], distance);
      expect(script.filter(op => op !== 'equal')).toHaveLength(distance);
      let i = 0;
      let j = 0;
      for (const op of script) {
        if (op === 'equal') expect(before[i]).toBe(after[j]);
        if (op !== 'insert') i += 1;
        if (op !== 'delete') j += 1;
      }
      expect([i, j]).toEqual([before.length, after.length]);
    }
  });

  test('normalizes edit limits and preserves common ends even when replacing the middle', () => {
    const before = [...'abcde'];
    const after = [...'axcye'];
    expect(diffSequences(before, after, 4.5)).toEqual(diffSequences(before, after, 4));
    expect(diffSequences(before, after, NaN)).toEqual(diffSequences(before, after));
    expect(diffSequences(before, after, -5)).toEqual([
      'equal', 'delete', 'delete', 'delete', 'insert', 'insert', 'insert', 'equal',
    ]);
    expect(diffJson([1, 2, 3], [4, 2, 5], { maxEdits: 0 }).stats).toEqual({
      added: 0, removed: 0, changed: 2, unchanged: 3,
    });
  });
});

describe('JSON diff presentation', () => {
  test('does not assert equality for matching prefixes of truncated documents', () => {
    const before = { common: 1, tail: 1 };
    const after = { common: 1, tail: 2 };
    expect(diffJson(before, after, { maxLines: 2 })).toMatchObject({ truncated: true, identical: false });
    expect(diffJson('sameA', 'sameB', { maxLineChars: 4 })).toMatchObject({ truncated: true, identical: false });
    expect(diffJson(before, { tail: 1, common: 1 }, { sortKeys: true })).toMatchObject({ truncated: false, identical: true });
  });

  test('preserves line numbers and supported values on either side of a missing document', () => {
    const value = { active: false };
    const added = diffJson(undefined, value);
    const removed = diffJson(value, undefined);
    expect(added.rows.map(row => [row.kind, row.oldNumber, row.newNumber])).toEqual([
      ['added', null, 1], ['added', null, 2], ['added', null, 3],
    ]);
    expect(removed.rows.map(row => row.oldText)).toEqual(added.rows.map(row => row.newText));
    expect(removed.stats).toEqual({ added: 0, changed: 0, removed: 3, unchanged: 0 });
  });

  test('highlights significant whitespace inside JSON strings using UTF-16 offsets', () => {
    const [row] = diffJson('✨🚀 hello world', '✨🚀 hello  world').rows;
    const segments = segmentLine(row.newTokens!, row.newRanges);
    expect(segments.map(segment => segment.text).join('')).toBe(row.newText);
    expect(segments.filter(segment => segment.changed).map(segment => segment.text)).toEqual(['  ']);
  });

  test('invalid folding options cannot lose, duplicate or invent rows when expanded', () => {
    const before = Array.from({ length: 20 }, (_, index) => index);
    const after = [...before];
    after[10] = 999;
    const { rows } = diffJson(before, after);
    for (const context of [-3, 0, 1.5, 3, NaN, Infinity]) {
      const items = visibleDiffRows(rows, context, new Set());
      const starts = new Set(items.filter(item => item.type === 'fold').map(item => item.key));
      const expanded = visibleDiffRows(rows, context, starts);
      expect(expanded.map(item => item.key)).toEqual(rows.map((_, index) => index));
      expect(unifiedDiffRows(expanded)).toHaveLength(rows.length + 1);
    }
    expect(foldRows(rows, { context: 11, minHidden: 0 }).every(item => item.type === 'row')).toBe(true);
  });
});

describe('JsonDiff component', () => {
  const render = createComponentRenderer();
  const path = '/src/advanced/ui/json/BaseJsonDiff.vue';

  test('announces truncated documents without a misleading zero-change summary', async () => {
    const props = { before: { n: 1 }, after: { n: 2 } };
    const partial = await render(path, { ...props, maxChars: 1 });
    expect(partial).toContain('role="status">Only part of the document is shown.');
    expect(partial).not.toMatch(/No differences|0 changed/);
    const complete = await render(path, props);
    expect(complete).toContain('1 changed');
    expect(complete).toContain('base-json-diff__unified');
    expect(complete).not.toContain('aria-label="Expand all"');
  });

  test('provides fold controls and announces the current layout', async () => {
    const html = await render(path, {
      before: [1, 2, 3, 4], after: [1, 2, 3, 5], context: 0, layout: 'side-by-side', switchable: true,
    });
    expect(html).toContain('aria-label="Expand all"');
    expect(html).toContain('aria-label="Collapse all" disabled');
    expect(html).toContain('aria-label="Side by side" aria-pressed="true"');
    expect(html).toContain('base-json-diff__split');
    expect(html).toContain('4 unchanged lines');
  });
});

describe('Structural JSON comparison', () => {
  test('compares deep structures and resolves each top-level key independently', () => {
    const nested = (value: unknown) => {
      for (let depth = 0; depth < 2000; depth += 1) value = [value];
      return value;
    };
    const shared = nested(1);
    const before = { same: shared, edited: shared, removed: true };
    const after = { added: true, edited: nested(2), same: nested(1) };
    expect(changedTopLevelKeys(before, after)).toEqual({
      added: ['added'], removed: ['removed'], changed: ['edited'], unchanged: ['same'], rootChanged: false,
    });
    expect(jsonEqual([shared, shared], [after.edited, after.same])).toBe(false);
    expect(jsonEqual([shared, shared], [after.same, nested(1)])).toBe(true);
  });

  test('handles circular references and still checks sibling properties', () => {
    const left: Record<string, unknown> = { value: 1 };
    const right: Record<string, unknown> = { value: 1 };
    left.self = left;
    right.self = right;
    expect(jsonEqual(left, right)).toBe(true);
    right.value = 2;
    expect(jsonEqual(left, right)).toBe(false);
    expect(jsonEqual(left, { value: 1, self: left })).toBe(false);
  });

  test('rechecks a shared cycle when a different ancestor changes where it closes', () => {
    function graph() {
      const tail: Record<string, unknown> = {};
      const branch = { tail };
      tail.back = branch;
      return { branch, wrapper: { tail } };
    }
    const left = graph();
    const right = graph();
    const repeated = [right.branch, right.branch];
    for (const mixed of [[left.wrapper, left.branch], [left.branch, left.wrapper]]) {
      expect(jsonEqual(mixed, repeated)).toBe(false);
      expect(jsonEqual(repeated, mixed)).toBe(false);
    }
    expect(jsonEqual([left.wrapper, left.branch], [right.wrapper, right.branch])).toBe(true);
  });

  test('still caches shared acyclic subtrees beside circular siblings', () => {
    let reads = 0;
    function document() {
      let shared: unknown = { get data() { reads++; return 1; } };
      for (let depth = 0; depth < 12; depth++) shared = [shared, shared];
      const cycle: Record<string, unknown> = {};
      cycle.self = cycle;
      return [cycle, shared, cycle];
    }
    expect(jsonEqual(document(), document())).toBe(true);
    expect(reads).toBe(2);
  });
});
