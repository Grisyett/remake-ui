import { describe, expect, test } from 'bun:test';
import { computed, effectScope, nextTick, reactive, ref } from 'vue';
import type { JsonObject, JsonValue, MediaSelectionHandler } from '../src/advanced/types';
import { useDraftErrors, watchDraftError } from '../src/advanced/ui/schema-form/lib/schema-draft-errors';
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

  test('standalone controls respect the descriptor readOnly flag without a wrapping form', async () => {
    const descriptor = field({ type: 'object', readOnly: true });
    const html = await render(path, { ...attrs, field: descriptor, value: {} });
    expect(html.match(/<textarea[^>]*>/)?.[0]).toContain('disabled');
    const base = '/src/advanced/ui/schema-form/';
    const text = await render(base + 'SchemaTextControl.vue', {
      ...attrs, field: descriptor, text: '{}', variableItems: [], showVariables: false, variablesOpen: false, anchor: ref(null),
    });
    expect(text.match(/<textarea[^>]*>/)?.[0]).toContain('disabled');
    const option = await render(base + 'SchemaOptionControl.vue', {
      ...attrs, field: field({ enum: ['a'], readOnly: true }), value: 'a',
    });
    expect(option.match(/<button[^>]*>/)?.[0]).toContain('disabled');
    const media = await render(base + 'SchemaMediaControl.vue', {
      ...attrs, field: field({ readOnly: true }, { kind: 'media' }), value: '', canPick: true, pickerError: '',
    });
    expect(media.match(/<input[^>]*>/)?.[0]).toContain('disabled');
    expect(media.match(/<button[^>]*>/)?.[0]).toContain('disabled');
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
  test('clears a reported error when a valid edit immediately removes the field', async () => {
    const form = effectScope();
    const snapshots: Readonly<Record<string, string>>[] = [];
    const setError = form.run(() => useDraftErrors(errors => snapshots.push(errors)))!;
    const control = effectScope();
    const draft = control.run(() => {
      const draft = useJsonFieldDraft({ field: field({ type: 'object' }), text: '{}' }, () => control.stop());
      watchDraftError(computed(() => draft.error.value ?? ''), message => setError('config', message));
      return draft;
    })!;
    draft.edit('{');
    await nextTick();
    expect(snapshots).toEqual([{ config: 'invalid' }]);
    draft.edit('{"v":3}');
    await nextTick();
    expect(snapshots).toEqual([{ config: 'invalid' }, {}]);
    form.stop();
  });

  test('removing a field clears only its error and replacing the form clears the rest atomically', () => {
    const form = effectScope();
    const snapshots: Readonly<Record<string, string>>[] = [];
    const setError = form.run(() => useDraftErrors(errors => snapshots.push(errors)))!;
    const controls = ['config', '__proto__', 'options'].map(key => {
      const scope = effectScope();
      const message = ref('');
      scope.run(() => watchDraftError(message, value => setError(key, value)));
      message.value = 'invalid';
      return scope;
    });
    controls[0].stop();
    expect(snapshots.at(-1)).toEqual({ ['__proto__']: 'invalid', options: 'invalid' });
    const count = snapshots.length;
    form.stop();
    controls.forEach(control => control.stop());
    expect(snapshots.slice(count)).toEqual([{}]);
  });

  test('drops invalid drafts on readOnly, while a temporary disabled state preserves them', async () => {
    const props = reactive({ field: field({ type: 'object' }), text: '{"stored":true}', disabled: false });
    const values: JsonValue[] = [];
    const draft = useJsonFieldDraft(props, value => values.push(value));
    draft.edit('{"working":');
    props.disabled = true;
    await nextTick();
    expect(draft.text.value).toBe('{"working":');
    expect(draft.invalid.value).toBe(true);
    props.disabled = false;
    await nextTick();
    expect(draft.text.value).toBe('{"working":');
    props.field = field({ type: 'object', readOnly: true });
    await nextTick();
    expect(draft.text.value).toBe(props.text);
    expect(draft.invalid.value).toBe(false);
    draft.edit('{}');
    expect(values).toEqual([]);
    props.field.readOnly = false;
    await nextTick();
    expect(draft.text.value).toBe(props.text);
  });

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

function mediaPicker() {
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
  return { scope, props, input, requests, directory, values };
}

test('a picker opened by the host survives a temporary form lock but cannot reply while locked', async () => {
  const { scope, props, input, requests, directory, values } = mediaPicker();
  input.pickMedia();
  props.disabled = true;
  await nextTick();
  input.pickMedia();
  expect(requests).toHaveLength(1);
  props.disabled = false;
  await nextTick();
  requests[0]({ type: 'directory', directory });
  expect(values).toEqual([directory]);

  input.pickMedia();
  props.disabled = true;
  await nextTick();
  requests[1]({ type: 'directory', directory });
  props.disabled = false;
  await nextTick();
  requests[1]({ type: 'directory', directory });
  expect(values).toEqual([directory]);
  scope.stop();
});

test('a temporary lock does not revive requests after changing the field, value or readOnly state', async () => {
  const { scope, props, input, requests, directory, values } = mediaPicker();
  for (const change of [
    () => { props.value = '/other'; },
    () => { props.field.key = 'replacement'; },
    () => { props.field.readOnly = true; },
  ]) {
    input.pickMedia();
    props.disabled = true;
    await nextTick();
    change();
    await nextTick();
    props.field.readOnly = false;
    props.disabled = false;
    await nextTick();
    requests.at(-1)!({ type: 'directory', directory });
  }
  expect(requests).toHaveLength(3);
  expect(values).toEqual([]);
  scope.stop();
});

test('stale media callbacks cannot overwrite edits or a newer selection', async () => {
  const { scope, props, input, requests, directory, values } = mediaPicker();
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
  props.field.readOnly = true;
  await nextTick();
  props.field.readOnly = false;
  requests[4]({ type: 'directory', directory });
  await nextTick();
  input.pickMedia();
  scope.stop();
  requests[5]({ type: 'directory', directory });
  expect(values).toEqual([directory, '/manual']);
});
