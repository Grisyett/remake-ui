import { describe, expect, test } from 'bun:test';
import { createComponentRenderer } from './render-component';

describe('JsonEditor', () => {
  const render = createComponentRenderer();
  const editor = '/src/JsonEditor.vue';

  test('keeps presentation on the wrapper and form attributes on the textarea', async () => {
    const html = await render(editor, {
      modelValue: '{}', label: 'Document', class: 'custom', id: 'document', name: 'body',
      invalid: true, 'aria-describedby': 'error', maxLength: 50, readonly: true,
    });
    const wrapper = html.match(/^<div[^>]*>/)?.[0];
    const control = html.match(/<textarea[^>]*>/)?.[0];
    expect(wrapper).toContain('custom');
    expect(wrapper).not.toMatch(/\s(?:id|name|aria-describedby|readonly|maxlength)\b/);
    for (const attr of ['id="document"', 'name="body"', 'aria-label="Document"', 'aria-invalid="true"',
      'aria-describedby="error"', 'maxlength="50"', 'readonly']) {
      expect(control).toContain(attr);
    }
    expect(control).not.toContain('custom');
  });

  test('escapes user text in the hidden highlight and the editable value', async () => {
    const html = await render(editor, { modelValue: '{"x":"</textarea><img>"}', label: 'Document' });
    expect(html).toMatch(/<pre[^>]*aria-hidden="true"/);
    expect(html).toContain('rm-json-token--key');
    expect(html).not.toContain('<img>');
    expect(html.match(/&lt;img&gt;/g)).toHaveLength(2);
  });

  test('mirrors textarea line endings without rewriting the model', async () => {
    const source = '{\r  "x": 1\r\n}';
    const html = await render(editor, { modelValue: source, label: 'Document' });
    const overlay = html.split('</pre>')[0].replace(/<[^>]*>/g, '');
    expect(overlay).toBe('{\n  &quot;x&quot;: 1\n}');
    expect(html).toContain('>{\r  &quot;x&quot;: 1\r\n}</textarea>');
  });

  test('retains the complete native value when falling back to plain text', async () => {
    const source = '1,'.repeat(2001);
    const html = await render(editor, { modelValue: source, label: 'Document', disabled: true });
    expect(html).toMatch(/<textarea[^>]* disabled\b/);
    expect(html).not.toContain('<pre');
    expect(html).not.toContain('rm-json-editor--highlighted');
    expect(html).toContain(`>${source}</textarea>`);
  });
});
