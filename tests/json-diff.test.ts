import { describe, expect, test } from 'bun:test';
import {
  changedTopLevelKeys, diffJson, diffSequences, foldRows, jsonEqual, segmentLine,
} from '../src/advanced/ui/json/json-diff';
import { unifiedDiffRows, visibleDiffRows } from '../src/advanced/ui/json/json-diff-view';
import { createComponentRenderer } from './render-component';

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
  });
});
