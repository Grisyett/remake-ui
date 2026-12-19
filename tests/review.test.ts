import { describe, expect, test } from 'bun:test';
import { compactRecord, reviewFields, reviewStatus } from '../src/advanced/ui/review/review';
import { createComponentRenderer } from './render-component';

describe('Change review data', () => {
  test('distinguishes missing documents from null, primitives and empty containers', () => {
    expect(reviewStatus(undefined, null)).toBe('added');
    expect(reviewStatus(null, undefined)).toBe('deleted');
    expect(reviewStatus('', false)).toBe('modified');
    expect(reviewFields(false, 0).fields).toEqual([{ key: '', before: false, after: 0, status: 'modified' }]);
    expect(reviewFields({}, { colors: [], labels: {} }).fields.map(field => field.key)).toEqual(['colors', 'labels']);
  });

  test('keeps arrays atomic and field paths unambiguous without inherited keys', () => {
    const before = JSON.parse('{"__proto__":"text","a.b":1,"a":{"b":2},"":false,"array":[{"x":1,"y":2}]}');
    const after = { 'a.b': 2, a: { b: 1 }, array: [{ y: 2, x: 1 }], toString: 3 };
    const { fields } = reviewFields(before, after);
    expect(Object.fromEntries(fields.map(field => [field.key, field.status]))).toEqual({
      '["a.b"]': 'modified', 'a.b': 'modified', '[""]': 'deleted', ['__proto__']: 'deleted',
      toString: 'added', array: 'unchanged',
    });
    expect(fields.at(-1)?.status).toBe('unchanged');
  });

  test('limits the number of rows and handles circular data without unbounded recursion', () => {
    const loop: Record<string, unknown> = {};
    loop.loop = loop;
    expect(reviewFields({}, loop).truncated).toBe(true);
    const result = reviewFields(undefined, { first: 1, second: 2 }, 1);
    expect(result.fields).toHaveLength(1);
    expect(result.truncated).toBe(true);
    expect(reviewFields(undefined, { first: 1 }, 1).truncated).toBe(false);
  });

  test('removes only nulls and empty containers, preserves keys and leaves the input intact', () => {
    const original = JSON.parse('{"__proto__":0,"a":{"empty":[]},"list":[null,{},[false,0,""],[]]}');
    const result = compactRecord(original);
    expect(result).toEqual({ skipped: false, value: { ['__proto__']: 0, list: [[false, 0, '']] } });
    expect(original.list).toHaveLength(4);
    expect(compactRecord({ nested: [null, {}] }).value).toEqual({});
    expect(compactRecord(null).value).toBeNull();
    const large = Array(10_001).fill(null);
    expect(compactRecord(large).skipped).toBe(true);
    expect(compactRecord(large).value).toBe(large);
  });
});

describe('Review components', () => {
  const render = createComponentRenderer();
  const review = '/src/advanced/ui/review/ChangeReview.vue';
  const inspector = '/src/advanced/ui/review/JsonRecordInspector.vue';
  const items = [
    { id: 'edit key', title: 'Update', before: { key: 'private', num: 1 }, after: { key: 'private', num: 2 } },
    { id: 'add', title: 'New record', after: { name: 'Alice' }, editable: true, count: 3 },
    { id: 'same', title: 'Unchanged record', before: [1], after: [1] },
  ];

  test('sorts rows, hides unchanged records and lazily renders only the open fields', async () => {
    const html = await render(review, { items, initiallyOpen: ['edit key'] });
    expect(html.indexOf('New record')).toBeLessThan(html.indexOf('Update'));
    expect(html).toContain('aria-expanded="true"');
    expect(html).toContain('aria-label="Record name"');
    expect(html).toContain('×3');
    expect(html).toContain('num');
    expect(html).not.toMatch(/private|Alice|Unchanged record/);
    const id = html.match(/aria-expanded="true" aria-controls="([^"]+)"/)?.[1];
    expect(html).toContain(`id="${id}"`);
    expect(id).not.toContain(' ');
  });

  test('renders split fields, the JSON comparison and the empty state', async () => {
    const props = { items, initiallyOpen: ['edit key'], showUnchanged: true, layout: 'side-by-side' };
    const fields = await render(review, props);
    expect(fields).toContain('change-review__fields--split');
    expect(fields).toContain('private');
    expect(fields).toContain('Unchanged record');
    const code = await render(review, { ...props, mode: 'code', maxLines: 1 });
    expect(code).toContain('base-json-diff__split');
    expect(code).toContain('Only part of the document is shown.');
    expect(await render(review, { items: [] })).toContain('No records to review');
  });

  test('clamps the requested index, preserves explicit null and handles missing data', async () => {
    const records = [{ label: 'First', value: null }, { label: 'Last' }];
    const first = await render(inspector, { records, index: -2 });
    expect(first).toContain('aria-label="Previous record" disabled');
    expect(first).toContain('json-token--null');
    const last = await render(inspector, { records, index: 50, back: true });
    expect(last).toContain('aria-label="Next record" disabled');
    expect(last).toContain('Back to list');
    expect(last).toContain('This record has no data.');
    const empty = await render(inspector, { records: [] });
    expect(empty).toContain('0 / 0');
    expect(empty).toContain('No records to inspect');
  });

  test('honors compaction, view limits and the copy control', async () => {
    const records = [{ value: { keep: 0, skip: [] }, label: '<script>test</script>' }];
    const html = await render(inspector, { records, compact: true, copyable: false });
    expect(html).toContain('keep');
    expect(html).not.toMatch(/skip|Copy JSON|<script>/);
    expect(await render(inspector, { records, maxLines: 1 })).toContain('Only part of the document is shown.');
  });
});
