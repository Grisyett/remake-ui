import { expect, test } from 'bun:test';
import { completionAt, preview, templateParts, validPath } from '../src/advanced/ui/schema-form/lib/template-path';

test('only completes a path at the caret and preserves surrounding text', () => {
  const text = 'A {{ a }} {{ event.name }} !';
  const range = completionAt(text, text.indexOf('name') + 1)!;
  expect(range.prefix).toBe('event.n');
  expect(text.slice(range.start, range.end)).toBe('event.name');
  expect(completionAt(text, text.length)).toBeUndefined();
  expect(completionAt('{{ x | up', 9)).toBeUndefined();
  expect(completionAt('{{ x | up }}', 4)).toBeUndefined();
  expect(completionAt('{{ event.', 9)?.prefix).toBe('event.');
  expect(validPath('event..x')).toBe(false);
  expect(validPath('event }} bad')).toBe(false);
  expect(templateParts('a {{ project/name }} {{ x | filter }}').map(p => p.path)).toEqual([undefined, 'project/name', undefined]);
});

test('only permitted samples override examples, including falsy values', () => {
  const t = (key: string) => key;
  const item = { value: 'event.x', label: 'X', type: 'number', example: 7, sample: 9 };
  expect(preview(item, t)).toBe('7');
  for (const sample of [0, false, '', null]) {
    expect(preview({ ...item, sample, sampleAllowed: true }, t)).toBe(sample === '' ? '""' : String(sample));
  }
  expect(preview({ ...item, sensitive: true, sampleAllowed: true }, t)).toBe('••••');
  expect(preview({ ...item, example: undefined }, t)).toBe('number');
  expect(preview({ ...item, example: undefined, type: undefined }, t)).toBe('schemaForm.noSample');
  expect(preview(undefined, t)).toBe('schemaForm.unknownVariable');
});

test('keeps quoted fallback literals, custom spacing and sibling expressions intact', () => {
  const text = "{{ event.old || 'keep || this' || globals.x }} untouched {{event.z}}";
  const range = completionAt(text, text.indexOf('globals.x') + 8)!;
  expect(text.slice(0, range.start) + range.insert('globals.y') + text.slice(range.end))
    .toBe("{{ event.old || 'keep || this' || globals.y }} untouched {{event.z}}");
  expect(completionAt(text, text.indexOf('this'))).toBeUndefined();
  expect(completionAt("{% if '{{ event.x }}' %}", 15)).toBeUndefined();
  const parts = templateParts(text);
  expect(parts.filter(p => p.path).map(p => p.path)).toEqual(['event.old', 'globals.x', 'event.z']);
  expect(parts.map(p => p.text).join('')).toBe(text);
  expect(templateParts('{{ x }}'.repeat(6000)).some(p => p.path)).toBe(false);
});
