import { describe, expect, test } from 'bun:test';
import { reactive } from 'vue';
import type { JsonObject } from '../src/advanced/types';
import {
  acceptsValue, applies, createFormResolver, describeField, describeForm, parseJsonField, textValue, withSchemaDefaults,
} from '../src/advanced/ui/schema-form/lib/schema-fields';
import { createComponentRenderer } from './render-component';

const localize = (value: unknown) => typeof value === 'string' ? value : '';
const field = (schema: JsonObject, hint?: JsonObject) => describeField('item', schema, hint, undefined, localize);

describe('schema field conversion', () => {
  test('keeps objects, string dictionaries and raw JSON strings distinct', () => {
    const source = '{"a":[0,false]}';
    const nested = field({ type: 'object', properties: { a: { type: 'array' } }, additionalProperties: false });
    expect(nested.kind).toBe('json');
    expect(parseJsonField(source, nested)).toEqual({ a: [0, false] });
    expect(acceptsValue(nested, [])).toBe(false);
    expect(acceptsValue(nested, source)).toBe(false);
    expect(acceptsValue(nested, { a: [] })).toBe(true);
    expect(field({ type: 'object', additionalProperties: { type: 'string' } }).kind).toBe('keyvalue');
    const dictionary = { type: 'object', properties: {}, additionalProperties: { type: 'string' } };
    expect(field(dictionary).kind).toBe('keyvalue');
    expect(field({ ...dictionary, properties: { nested: { type: 'object' } } }).kind).toBe('json');
    expect(field({ ...dictionary, patternProperties: { '^items': { type: 'array' } } }).kind).toBe('json');
    expect(field({ type: 'object', additionalProperties: true }).kind).toBe('json');
    expect(field({ type: 'object' }, { kind: 'keyvalue' }).kind).toBe('keyvalue');
    expect(parseJsonField(source, field({ type: 'string', format: 'json' }))).toBe(source);
    const list = field({ type: 'array', items: { enum: [1, 2] } });
    expect(list.kind).toBe('json');
    expect(acceptsValue(list, parseJsonField(source, list))).toBe(false);
    expect(parseJsonField('[1,2]', list)).toEqual([1, 2]);
  });

  test('round-trips deeply nested drafts compactly and prevents lossy conversions', () => {
    const list = field({ type: 'array' });
    const raw = '['.repeat(7_500) + '0' + ']'.repeat(7_500);
    const parsed = parseJsonField(raw, list);
    expect(Array.isArray(parsed)).toBe(true);
    expect(textValue(parsed)).toBe(raw);
    for (const source of ['[1e500]', '[{"id":9007199254740993}]']) {
      expect(acceptsValue(list, parseJsonField(source, list))).toBe(false);
    }
    const custom = field({ type: 'integer' }, { picker: 'custom-search' });
    expect(custom.numericOptions).toBe(true);
    expect(acceptsValue(custom, '1')).toBe(false);
  });

  test('preserves numeric choices, keeps enum order and rejects non-finite or fractional integers', () => {
    const integer = field({ type: 'integer', enum: [0, 2, 0] }, {
      options: [{ value: 2, label: 'Two', disabled: true }, { value: 7, label: 'Unknown' }, { label: 'Missing' }],
    });
    expect(integer.kind).toBe('select');
    expect(integer.numericOptions).toBe(true);
    expect(integer.options).toEqual([{ value: '0', label: '0' }, { value: '2', label: 'Two', disabled: true }]);
    expect(acceptsValue(integer, 0)).toBe(true);
    for (const bad of ['0', 1.5, Infinity, NaN, null]) expect(acceptsValue(integer, bad)).toBe(false);
    expect(field({ type: 'integer', multipleOf: 0 }, { step: 0.1 }).step).toBeUndefined();
    expect(field({ type: 'number', multipleOf: -1 }, { step: 0.01 }).step).toBe(0.01);
    expect(field({ type: 'string', maxLength: -1 }).maxLength).toBeUndefined();
    expect(acceptsValue(field({ type: 'string', readOnly: true }), 'changed')).toBe(false);
    expect(describeField('item', { type: 'string' }, undefined, [], localize).kind).toBe('search');
  });

  test('isolates object defaults, respects explicit empty values and excludes secrets', () => {
    const schema = reactive({ properties: {
      config: { default: { nested: ['a'] } }, name: { default: 'default' }, active: { default: true },
      limit: { default: 12 }, extra: { default: 'text' }, token: { format: 'password', default: 'hidden' },
      pass: { default: 'masked' }, secret: { secret: true, default: 'also hidden' },
    } });
    const hints = { fields: { pass: { secret: true } } };
    const values = { name: '', active: false, limit: 0, extra: null };
    const filled = withSchemaDefaults(values, schema, hints);
    expect(filled).toEqual({ ...values, config: { nested: ['a'] } });
    expect((filled.config as JsonObject).nested).not.toBe(schema.properties.config.default.nested);
    expect(withSchemaDefaults(filled, schema, hints)).toBe(filled);
    expect(Object.hasOwn(values, 'config')).toBe(false);
    expect(describeForm(schema, hints, {}, {}, localize).basic.filter(f => f.kind === 'secret').map(f => f.defaultValue))
      .toEqual([undefined, undefined, undefined]);
  });
});

describe('schema layout', () => {
  test('reuses static descriptors, evaluates defaults and hides empty sections without changing the model', () => {
    const schema = { required: ['name'], properties: {
      active: { type: 'boolean', default: true }, name: { type: 'string', title: 'Name' },
      limit: { type: 'integer' }, note: { type: 'string' },
    } };
    const resolve = createFormResolver(schema, {
      fields: { name: { showIf: { key: 'active', equals: true } }, note: { advanced: true } },
      groups: [
        { id: 'first', fields: ['name', 'name', 'missing'] },
        { id: 'second', fields: ['limit', 'name'], advanced: true },
      ],
    }, {}, localize);
    const first = resolve({});
    expect(first.basic.map(f => f.key)).toEqual(['active', 'name']);
    expect(first.basic[1].required).toBe(true);
    expect(first.advanced.map(f => f.key)).toEqual(['note', 'limit']);
    const values = { active: false, name: 'Unaffected' };
    const next = resolve(values);
    expect(next.basicSections.map(s => s.id)).toEqual([null]);
    expect(next.basic[0]).toBe(first.basic[0]);
    expect(values.name).toBe('Unaffected');
    expect(applies({ key: 'id', hasPrefix: ['a:', 'b:'], lacksPrefix: 'a:x' }, { id: 'a:xy' })).toBe(false);
    expect(applies({ key: 'count', equals: 0, notEquals: [1] }, { count: 0 })).toBe(true);
  });

  test('uses own keys when applying defaults, hints, options and conditions', () => {
    const keys = ['__proto__', 'toString', 'constructor'];
    const schema = { properties: Object.fromEntries(keys.map(key => [key, { type: 'string', default: key }])) };
    const filled = withSchemaDefaults({}, schema);
    expect(Object.getPrototypeOf(filled)).toBe(Object.prototype);
    expect(Object.keys(filled)).toEqual(keys);
    expect(describeForm(schema, undefined, {}, {}, localize).basic.map(f => f.key)).toEqual(keys);
    expect(applies({ key: 'constructor', equals: '' }, {})).toBe(true);
  });

  test('merges repeated group ids and keeps section and field metadata consistent', () => {
    const groups = [
      { id: 'extra', advanced: true, fields: ['b'] },
      { id: 'extra', fields: ['b', 'a'] },
    ];
    const layout = describeForm({ properties: { a: {}, b: {} } }, { groups }, {}, {}, localize);
    expect(layout.advancedSections).toHaveLength(1);
    expect(layout.advanced.map(f => [f.key, f.advanced])).toEqual([['b', true], ['a', true]]);
  });

  const render = createComponentRenderer();
  const component = '/src/advanced/ui/schema-form/BaseSchemaForm.vue';

  test('renders unique labels, descriptions, required state and errors for compact forms', async () => {
    const names = ['a.b', 'a-b', 'a b', 'a b-hint', 'a_2e_b', '__proto__', 'constructor', 'ñ'];
    const properties = Object.fromEntries(names.map(key => [key, { type: 'string', description: 'Help', default: key }]));
    const html = await render(component, {
      schema: { properties, required: ['a.b'] }, modelValue: {}, compact: true, fieldErrors: { 'a.b': 'Check it' },
    });
    const ids = [...html.matchAll(/ id="([^"]+)"/g)].map(match => match[1]);
    expect(new Set(ids).size).toBe(ids.length);
    const inputs = html.match(/<input[^>]*>/g) ?? [];
    expect(inputs).toHaveLength(names.length);
    for (const [index, input] of inputs.entries()) {
      const id = input.match(/ id="([^"]+)"/)?.[1];
      expect(html).toContain(`for="${id}"`);
      expect(input).toContain(`value="${names[index]}"`);
      expect(input).toContain(`aria-describedby="${id}-hint${index === 0 ? ' ' + id + '-error' : ''}"`);
      expect(html).toContain(`id="${id}-hint"`);
    }
    expect(inputs[0]).toContain('aria-required="true"');
    expect(html.match(/role="alert"/g)).toHaveLength(1);
  });

  test('advanced errors reveal their fields, hidden errors do not, and readOnly disables editing', async () => {
    const props = {
      modelValue: {}, schema: { readOnly: true, properties: { note: { type: 'string' } } },
      uiHints: { fields: { note: { advanced: true } } },
    };
    const html = await render(component, { ...props, fieldErrors: { note: 'Required' } });
    expect(html).toContain('aria-expanded="true"');
    expect(html.match(/<input[^>]*>/)?.[0]).toContain('disabled');
    expect(await render(component, { ...props, fieldErrors: { hidden: 'Issue' } })).toContain('aria-expanded="false"');
  });
});
