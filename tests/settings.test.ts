import { describe, expect, test } from 'bun:test';
import { nextTick, reactive } from 'vue';
import { conditionIssue, conditionOperators, conditionRule, type ConditionField } from '../src/advanced/ui/settings/conditions';
import { matchesSettings, settingsActions, useSettingsDraft, type SettingsSource } from '../src/advanced/ui/settings/settings-draft';
import { createComponentRenderer } from './render-component';

const schema = {
  properties: {
    limit: { type: 'integer', default: 4 },
    title: { type: 'string' },
    metadata: { type: 'object', default: { a: 1, b: 2 } },
    key: { type: 'string', format: 'password', default: 'hidden' },
    id: { type: 'string', readOnly: true },
  },
};
const localize = (value: unknown) => typeof value === 'string' ? value : '';

describe('schema settings drafts', () => {
  test('merges incoming changes, preserves local edits and drops acknowledged values', async () => {
    const source = reactive<SettingsSource>({ schema, modelValue: { title: 'Before' } });
    const draft = useSettingsDraft(source);
    expect(draft.values.value).toEqual({ title: 'Before', limit: 4, metadata: { a: 1, b: 2 } });
    draft.edit({ ...draft.values.value, metadata: { b: 2, a: 1 } });
    expect(draft.dirty.value).toBe(false);
    draft.edit({ ...draft.values.value, limit: 8 });
    expect(source.modelValue).toEqual({ title: 'Before' });
    source.modelValue = { title: 'After', limit: 2 };
    await nextTick();
    expect(draft.values.value).toMatchObject({ title: 'After', limit: 8 });
    expect(draft.dirty.value).toBe(true);
    source.modelValue.limit = 8;
    await nextTick();
    expect(draft.dirty.value).toBe(false);
    source.modelValue.limit = 10;
    expect(draft.values.value.limit).toBe(10);
  });

  test('discard clears invalid drafts even without a valid committed edit', () => {
    const draft = useSettingsDraft({ schema, modelValue: {} });
    draft.errors.value = { metadata: 'Requires an object' };
    expect(draft.dirty.value).toBe(true);
    expect(draft.invalid.value).toBe(true);
    draft.discard();
    expect(draft.invalid.value).toBe(false);
    expect(draft.dirty.value).toBe(false);
    expect(draft.revision.value).toBe(1);
  });

  test('presets respect bounded numbers, length limits and disabled selections', () => {
    const { presets } = settingsActions({
      modelValue: {},
      schema: {
        properties: {
          limit: { type: 'number', maximum: 5 },
          name: { type: 'string', maxLength: 3 },
          team: { type: 'string' },
          enabled: { type: 'boolean' },
        },
      },
      fieldOptions: { team: [{ value: 'dev', label: 'Development', disabled: true }] },
      presets: [{ id: 'batch', label: 'Batch', values: { limit: 6, name: 'long', team: 'dev', enabled: false } }],
    }, localize);
    expect(presets[0].values).toEqual({ enabled: false });
  });

  test('presets exclude secrets, read-only fields, unknown names and incompatible values', () => {
    const actions = settingsActions({ schema, modelValue: {}, uiHints: { presets: [
      null, { id: 'empty', values: { limit: '7' } }, { id: 'invalid', values: [] },
      { id: 'low', values: { limit: 1, id: 'readonly', key: 'secret', other: false } },
      { id: 'low', values: { limit: 2 } },
    ] } }, localize);
    expect(actions.presets).toEqual([{ id: 'low', label: 'low', hint: '', values: { limit: 1 } }]);
    expect(actions.defaults).toEqual({ limit: 4, metadata: { a: 1, b: 2 } });
    expect(matchesSettings({ limit: '1' }, { limit: 1 })).toBe(false);
    expect(matchesSettings({ data: { x: 1, y: [] } }, { data: { y: [], x: 1 } })).toBe(true);
  });
});

describe('condition operands', () => {
  test('converts between text, list and unary operators without mutating the input', () => {
    const field: ConditionField = { value: 'title', label: 'Title', operators: ['contains', 'in', 'isEmpty'] };
    const [contains, list, empty] = conditionOperators(field, localize);
    const original = { field: 'title', operator: 'contains', value: 'draft' };
    const multiple = conditionRule(field, list, original);
    expect(multiple.value).toEqual(['draft']);
    expect(conditionRule(field, contains, multiple)).toEqual(original);
    expect(conditionRule(field, empty, multiple)).toEqual({ field: 'title', operator: 'isEmpty' });
    expect(conditionRule({ value: 'other', label: 'Other' }, contains, multiple).value).toBe('');
  });

  test('validates unavailable choices, custom operators, numeric input and missing lists', () => {
    const field: ConditionField = { value: 'price', label: 'Price', kind: 'number' };
    const op = { value: 'range', label: 'From list', input: 'list' } as const;
    const rule = conditionRule(field, op);
    expect(conditionIssue(rule, field, op)).toBe('missing');
    expect(conditionIssue({ ...rule, value: ['1', 'Infinity'] }, field, op)).toBe('invalidNumber');
    expect(conditionIssue({ ...rule, value: ['0', '-0.5'] }, field, op)).toBeUndefined();
    expect(conditionIssue(rule)).toBe('unavailable');
    const options = [{ value: 'a', label: 'A', disabled: true }, { value: 'b', label: 'B' }];
    const choice = { value: 'team', label: 'Team', options };
    const [equals] = conditionOperators(choice, localize);
    expect(conditionRule(choice, equals).value).toBe('b');
    expect(conditionIssue({ field: 'team', operator: 'eq', value: 'a' }, choice, equals)).toBe('invalidOption');
  });
});

describe('portable settings components', () => {
  const render = createComponentRenderer();
  test('renders the active preset and prevents saving a clean form', async () => {
    const html = await render('/src/advanced/ui/settings/SchemaSettingsEditor.vue', {
      schema, modelValue: {}, presets: [{ id: 'normal', label: 'Normal', values: { limit: 4 } }],
    });
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain('No pending changes');
    expect(html).toMatch(/<button[^>]*base-button--primary[^>]*disabled/);
    expect(html).not.toContain('value="hidden"');
  });

  test('renders labelled controls, match modes and localized errors', async () => {
    const html = await render('/src/advanced/ui/settings/ConditionBuilder.vue', {
      fields: [{ value: 'title', label: 'Title' }, { value: 'active', label: 'Active', kind: 'boolean' }],
      modelValue: [{ field: 'active', operator: 'isTrue' }, { field: 'title', operator: 'eq', value: '' }],
      matchMode: 'or',
    });
    expect(html).toContain('Any condition');
    expect(html).toContain('Duplicate condition 1');
    expect(html).toContain('Enter a value.');
    expect(html.match(/<input /g)).toHaveLength(1);
    expect(html).toContain('aria-invalid="true"');
  });
});
