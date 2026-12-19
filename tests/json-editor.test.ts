import { describe, expect, test } from 'bun:test';
import { effectScope, nextTick, reactive, ref } from 'vue';
import { useJsonEditor, type JsonEditorValidation } from '../src/advanced/ui/json/use-json-editor';
import { englishMessages } from '../src/advanced/english';
import { createComponentRenderer } from './render-component';

function createEditor(source: string) {
  const text = ref(source);
  const props = reactive({ maxChars: 200_000, disabled: false });
  const scope = effectScope();
  const editor = scope.run(() => useJsonEditor(text, props, (key) => key))!;
  return { ...editor, props, text, stop: () => scope.stop() };
}

describe('advanced JSON editor', () => {
  const render = createComponentRenderer();
  const component = '/src/advanced/ui/json/BaseJsonEditor.vue';

  test('offers exactly one original-text action while editing, including invalid and read-only drafts', async () => {
    for (const [props, disabled] of [
      [{ modelValue: '{\r\n}' }, false],
      [{ modelValue: '{', readonly: true }, false],
      [{ modelValue: '  ' }, false],
      [{ modelValue: '{}', disabled: true }, true],
      [{ modelValue: '' }, true],
    ] as const) {
      const html = await render(component, props);
      const buttons = html.match(/<button\b[^>]*aria-label="Copy[^"]*"[^>]*>/g) ?? [];
      expect(buttons).toHaveLength(1);
      expect(buttons[0]).toContain(`aria-label="${englishMessages.jsonView.copySource}"`);
      expect(buttons[0].includes(' disabled')).toBe(disabled);
    }
  });

  test('announces the syntax error, preserves the existing hint and emits initial validation', async () => {
    const results: JsonEditorValidation[] = [];
    const html = await render(component, {
      modelValue: '{', label: 'Settings', name: 'settings', readonly: true, 'aria-describedby': 'hint',
      onValidation: (result: JsonEditorValidation) => results.push(result),
    });
    const error = englishMessages.jsonView.editor.invalid;
    expect(results).toStrictEqual([{ value: undefined, error }]);
    const errorId = html.match(/<p[^>]* id="([^"]+)"/)?.[1];
    expect(errorId).toBeTruthy();
    const textarea = html.match(/<textarea[^>]*>/)?.[0];
    expect(textarea).toContain('name="settings"');
    expect(textarea).toContain('aria-label="Settings"');
    expect(textarea).toContain('readonly');
    expect(textarea).toContain('aria-invalid="true"');
    expect(textarea).toContain(`aria-describedby="hint ${errorId}"`);
    expect(html).toContain(error);
    expect(html).toContain('rm-json-editor--highlighted');
    // Invalid drafts may still be copied exactly, only preview is unavailable.
    expect(html.match(/<button[^>]* disabled\b/g)).toHaveLength(1);
  });

  test('preserves the complete draft without highlighting or parsing oversized documents', async () => {
    const source = '{"key":"value"}';
    const results: JsonEditorValidation[] = [];
    const html = await render(component, {
      modelValue: source, maxChars: 2,
      onValidation: (result: JsonEditorValidation) => results.push(result),
    });
    expect(results).toStrictEqual([{ value: undefined, error: englishMessages.jsonView.editor.tooLarge }]);
    expect(html).not.toContain('<pre');
    expect(html).not.toContain('maxlength=');
    expect(html).toContain('{&quot;key&quot;:&quot;value&quot;}</textarea>');
  });

  test('distinguishes blank text, malformed JSON and non-object roots', () => {
    const editor = createEditor(' \t\n');
    expect(editor.validation.value.error).toBe('jsonView.editor.empty');
    editor.text.value = '{"a": }';
    expect(editor.validation.value.error).toBe('jsonView.editor.invalid');
    for (const source of ['null', '[]', '"text"', '0', 'false']) {
      editor.text.value = source;
      expect(editor.validation.value.error).toBe('jsonView.editor.objectRequired');
      expect(editor.validation.value.value).toBeUndefined();
      expect(editor.canPreview.value).toBe(false);
    }
    editor.stop();
  });

  test('applies the character limit before other validation and never returns an oversized object', async () => {
    const editor = createEditor('{}');
    editor.props.maxChars = 2;
    expect(editor.validation.value).toEqual({ value: {}, error: '' });
    editor.mode.value = 'preview';
    editor.props.maxChars = 1;
    await nextTick();
    expect(editor.validation.value.error).toBe('jsonView.editor.tooLarge');
    expect(editor.validation.value.value).toBeUndefined();
    expect(editor.mode.value).toBe('edit');
    editor.text.value = '  ';
    expect(editor.validation.value.error).toBe('jsonView.editor.tooLarge');
    editor.stop();
  });

  test('preserves source and withholds rounded identifiers or infinite numbers', () => {
    const editor = createEditor('{}');
    for (const number of ['9007199254740993', '-1e999']) {
      const source = `{"nested":[{"id":${number}}]}`;
      editor.text.value = source;
      expect(editor.validation.value).toEqual({ error: 'jsonView.editor.numberRange' });
      expect(editor.canPreview.value).toBe(false);
      expect(editor.text.value).toBe(source);
    }
    editor.stop();
  });

  test('refreshes an active preview and returns to editing when external updates are invalid', async () => {
    const editor = createEditor('{}');
    editor.mode.value = 'preview';
    const source = ' { "items" : [false, null, 0] }\n';
    editor.text.value = source;
    await nextTick();
    expect(editor.mode.value).toBe('preview');
    expect(editor.validation.value).toEqual({ value: { items: [false, null, 0] }, error: '' });
    expect(editor.text.value).toBe(source);
    editor.text.value = '{';
    await nextTick();
    expect(editor.mode.value).toBe('edit');
    expect(editor.canPreview.value).toBe(false);
    editor.text.value = '{}';
    await nextTick();
    expect(editor.canPreview.value).toBe(true);
    expect(editor.mode.value).toBe('edit');
    editor.stop();
  });

  test('disabling the editor leaves valid text intact and closes the interactive preview', async () => {
    const editor = createEditor('{}');
    editor.mode.value = 'preview';
    editor.props.disabled = true;
    await nextTick();
    expect(editor.mode.value).toBe('edit');
    expect(editor.canPreview.value).toBe(false);
    expect(editor.validation.value).toEqual({ value: {}, error: '' });
    editor.stop();
  });
});
