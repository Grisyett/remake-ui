import { describe, expect, test } from 'bun:test';
import { effectScope, nextTick, reactive } from 'vue';
import type { JsonObject, JsonValue, MediaSelectionHandler } from '../src/advanced/types';
import { describeField, textValue } from '../src/advanced/ui/schema-form/lib/schema-fields';
import { useJsonFieldDraft } from '../src/advanced/ui/schema-form/lib/use-json-field-draft';
import { useSchemaFieldInput } from '../src/advanced/ui/schema-form/lib/use-schema-field-input';
import { formatSpinValue, precisionOf, stepSpinValue } from '../src/advanced/ui/spin-box/spin-value';
import { createComponentRenderer } from './render-component';

function field(schema: JsonObject, hint?: JsonObject) {
  return describeField('choice', schema, hint, undefined, value => String(value ?? ''));
}

describe('schema controls', () => {
  const render = createComponentRenderer();
  const path = '/src/advanced/ui/schema-form/SchemaFieldControl.vue';
  const attrs = { controlId: 'item', describedBy: 'feedback', required: true, invalid: true };

  test('forwards constraints and accessible feedback to the editable element', async () => {
    for (const kind of ['text', 'password', 'media']) {
      const descriptor = field({ type: 'string', maxLength: 12 }, { kind, placeholder: 'Enter value' });
      const html = await render(path, { ...attrs, field: descriptor, value: '' });
      const input = html.match(/<input[^>]*>/)?.[0];
      expect(input).toContain('id="item"');
      expect(input).toContain('maxlength="12"');
      expect(input).toContain('placeholder="Enter value"');
      expect(input).toContain('aria-required="true"');
      expect(input).toContain('aria-invalid="true"');
      expect(input).toContain('aria-describedby="feedback"');
    }
    const tags = field({ type: 'array', items: { type: 'string' } });
    const html = await render(path, { ...attrs, field: tags, value: ['first'] });
    const input = html.match(/<input[^>]*>/)?.[0];
    expect(input).toContain('id="item"');
    expect(input).toContain('aria-describedby="feedback"');
  });

  test('uses the highlighted editor for JSON without losing native field attributes', async () => {
    const descriptor = field({ type: 'object', title: 'Metadata' });
    const html = await render(path, { ...attrs, field: descriptor, value: { active: false } });
    const input = html.match(/<textarea[^>]*>/)?.[0];
    expect(input).toContain('id="item"');
    expect(input).toContain('aria-label="Metadata"');
    expect(input).toContain('aria-describedby="feedback"');
    expect(input).toContain('aria-invalid="true"');
    expect(html).toContain('rm-json-token--boolean');
  });

  test('keeps explicit empty selections and disables locked choices in a labelled group', async () => {
    const options = [{ value: '', label: 'Unset' }, { value: 'a', label: 'Locked', disabled: true }];
    const choice = field({ type: 'string', default: 'a', enum: ['', 'a'] }, { options });
    const selected = await render(path, { ...attrs, field: choice, value: '' });
    expect(selected).toContain('Unset');
    expect(selected).toContain('aria-invalid="true"');
    const multi = field({ type: 'array', title: 'Choices', items: { enum: ['', 'a'] } }, { options });
    const html = await render(path, { ...attrs, field: multi, value: ['a'] });
    expect(html).toContain('role="group"');
    expect(html).toContain('aria-label="Choices"');
    const inputs = html.match(/<input[^>]*>/g) ?? [];
    expect(inputs).toHaveLength(2);
    expect(inputs[0]).not.toContain('disabled');
    expect(inputs[1]).toContain('disabled');
    expect(inputs[1]).toContain('checked');
  });

  test('retains unconstrained fractions, the minimum rating and exponential step sizes', async () => {
    const number = await render(path, { ...attrs, field: field({ type: 'number' }), value: 1.2345 });
    expect(number).toContain('value="1.2345"');
    const rating = field({ type: 'number', minimum: 1 }, { kind: 'rating' });
    const html = await render(path, { ...attrs, field: rating, value: 2 });
    expect(html).toContain('aria-valuemin="1"');
    expect(html).toContain('aria-valuemax="5"');
    const step = 1.2e-7;
    expect(precisionOf(step)).toBe(8);
    expect(stepSpinValue(step, 1, { step, precision: precisionOf(step) })).toBe(2.4e-7);
    expect(formatSpinValue(1e-150, precisionOf(1e-150))).toBe('1e-150');
  });
});

describe('structured JSON drafts', () => {
  test('retains source formatting, protects the model and responds to external edits', async () => {
    const props = reactive({ field: field({ type: 'array' }), text: '[]', disabled: false });
    const values: JsonValue[] = [];
    const draft = useJsonFieldDraft(props, value => {
      values.push(value);
      props.text = textValue(value);
    });
    for (const raw of ['[', '{}', 'false', 'null', '""', '']) {
      draft.edit(raw);
      expect(draft.invalid.value).toBe(true);
      expect(draft.text.value).toBe(raw);
    }
    expect(values).toEqual([]);
    draft.edit('[1,  2]');
    await nextTick();
    expect(draft.invalid.value).toBe(false);
    expect(draft.text.value).toBe('[1,  2]');
    expect(values).toEqual([[1, 2]]);
    draft.edit('[1, 2,');
    props.text = '[3]';
    await nextTick();
    expect(draft.text.value).toBe('[3]');
    expect(draft.invalid.value).toBe(false);
    props.disabled = true;
    draft.edit('[]');
    expect(values).toEqual([[1, 2]]);
  });

  test('keeps newer input when the parent echoes a compact JSON value in the same tick', async () => {
    const props = reactive({ field: field({ type: 'array' }), text: '[]' });
    const draft = useJsonFieldDraft(props, value => { props.text = JSON.stringify(value); });
    draft.edit('[1, 2]');
    draft.edit('[1, 2,');
    await nextTick();
    expect(draft.text.value).toBe('[1, 2,');
    expect(draft.invalid.value).toBe(true);
    props.text = '[4]';
    await nextTick();
    expect(draft.text.value).toBe('[4]');
  });

  test('distinguishes object fields from textual JSON and discards stale drafts when kinds change', async () => {
    const props = reactive({ field: field({ type: 'object' }), text: '{}' });
    const values: JsonValue[] = [];
    const draft = useJsonFieldDraft(props, value => values.push(value));
    draft.edit('{"a":1}');
    draft.edit('[]');
    expect(values).toEqual([{ a: 1 }]);
    expect(draft.invalid.value).toBe(true);
    props.field = field({ type: 'string', format: 'json' });
    await nextTick();
    expect(draft.invalid.value).toBe(false);
    expect(draft.text.value).toBe('{}');
    draft.edit('[');
    expect(values).toEqual([{ a: 1 }, '[']);
  });
});

test('stale media callbacks cannot overwrite edits or a newer selection', async () => {
  const requests: MediaSelectionHandler[] = [];
  const scope = effectScope();
  const props = reactive({
    field: field({ type: 'string' }, { kind: 'media', mode: 'directory' }),
    controlId: 'media',
    disabled: false,
    value: '',
    openMediaPicker: (_: unknown, reply: MediaSelectionHandler) => { requests.push(reply); },
  });
  const values: JsonValue[] = [];
  const input = scope.run(() => useSchemaFieldInput(props, value => values.push(value)))!;
  const directory = { referenceVersion: 1, name: 'Media', path: '/media' };
  input.pickMedia();
  input.pickMedia();
  requests[0](null, 'Old failure');
  expect(input.pickerError.value).toBe('');
  requests[1]({ type: 'directory', directory });
  input.pickMedia();
  input.updateMediaPath('/manual');
  requests[2]({ type: 'directory', directory });
  input.pickMedia();
  props.disabled = true;
  await nextTick();
  requests[3](null, 'Stale');
  expect(input.pickerError.value).toBe('');
  props.disabled = false;
  await nextTick();
  input.pickMedia();
  scope.stop();
  requests[4]({ type: 'directory', directory });
  expect(values).toEqual([directory, '/manual']);
});
