import { describe, expect, test } from 'bun:test';
import { readFileSync, readdirSync } from 'node:fs';
import { compileScript, compileStyle, compileTemplate, parse } from 'vue/compiler-sfc';
import { defaultAppearance } from '../demo/appearance';
import { encodeSharedConfig, parseComponentHash, validateSharedConfig } from '../demo/navigation';
import { artboardCss, builderPalette, definitionFor, initialLayout, layoutCode, newBlock, parseLayout, resolveBlock } from '../demo/builder';
import { exampleCode } from '../demo/codegen';
import { iconNames } from '../packages/icons/names';

describe('shared configuration', () => {
  test('round trips validated settings and overrides in the hash', () => {
    const config = { appearance: { ...defaultAppearance(), density: 'compact' as const }, width: 390, compare: true, overrides: { variant: 'danger', disabled: true } };
    const hash = encodeSharedConfig('BaseButton', config);
    expect(parseComponentHash(hash)).toEqual({ id: 'BaseButton', config });
    expect(parseComponentHash('#/component/BaseButton')).toEqual({ id: 'BaseButton', config: null });
  });
  test('ignores malformed or oversized config without losing the component', () => {
    expect(parseComponentHash('#/component/BaseButton?config=%7Bbroken')).toEqual({ id: 'BaseButton', config: null });
    expect(parseComponentHash(`#/component/BaseButton?config=${'x'.repeat(17000)}`)).toEqual({ id: 'BaseButton', config: null });
    const base = { appearance: defaultAppearance(), width: null, compare: false, overrides: {} };
    expect(validateSharedConfig('BaseButton', { ...base, width: 200 })).toBeNull();
    expect(validateSharedConfig('BaseButton', { ...base, overrides: { onClick: 'alert(1)' } })).toBeNull();
    expect(validateSharedConfig('BaseButton', { ...base, appearance: { accent: 'red' } })).toBeNull();
  });
});

describe('portable builder', () => {
  test('rejects invalid components, excessive blocks and unsafe props', () => {
    expect(() => parseLayout({ columns: 4, gap: 1, blocks: [] })).toThrow();
    expect(() => parseLayout({ columns: 1, gap: 1, blocks: [{ id: 'BaseDialog', span: 1, props: {} }] })).toThrow();
    expect(() => parseLayout({ columns: 1, gap: 1, blocks: Array(41).fill({ id: 'Card', span: 1, props: {} }) })).toThrow();
    expect(() => parseLayout({ columns: 1, gap: 1, blocks: [{ id: 'Card', span: 1, props: { innerHTML: '<img>' } }] })).toThrow();
    expect(parseLayout(initialLayout())).toEqual(initialLayout());
  });
  test('preserves legacy text and optional studio fields without mutation', () => {
    const old = { columns: 2, gap: 16, blocks: [{ id: 'Heading', span: 2, props: { text: 'Mi proyecto' } }, { id: 'BaseButton', span: 1, props: {} }] };
    expect(parseLayout(old)).toEqual(old);
    const layout = initialLayout();
    layout.blocks[4].align = 'center';
    expect(parseLayout(JSON.parse(JSON.stringify(layout)))).toEqual(layout);
    expect(resolveBlock(layout.blocks[4])).toMatchObject({ content: 'Ver itinerario', props: { variant: 'primary', block: true } });
    expect(resolveBlock(layout.blocks[5]).props.variant).toBe('default');
    const code = layoutCode(layout);
    expect(code).toContain('--art-width: 460px');
    expect(code).toContain('--art-padding: 24px');
    expect(code).toContain('artboard-block--center');
    expect(code).toContain('Ver itinerario');
    expect(code).toContain('Sierra Norte');
    expect(code).not.toContain('clics');
  });
  test('rejects invalid studio dimensions and content slots', () => {
    for (const patch of [{ name: 'x'.repeat(81) }, { padding: -1 }, { width: 1201 }]) {
      expect(() => parseLayout({ ...initialLayout(), ...patch })).toThrow();
    }
    for (const item of [{ id: 'Landscape', props: {}, content: 'x' }, { id: 'BaseButton', props: {}, align: 'bottom' }, { id: 'BaseButton', props: {}, caption: 'x' }]) {
      expect(() => parseLayout({ ...initialLayout(), blocks: [{ ...item, span: 1 }] })).toThrow();
    }
  });
  test('compiles repeated components and safely escapes text and overrides', () => {
    const text = '</script><img src=x>{{ bad }}</img>';
    const layout = parseLayout({ columns: 2, gap: 12, blocks: [
      { id: 'Heading', span: 2, props: { text } },
      { id: 'BaseEmptyState', span: 1, props: { title: text } },
      { id: 'BaseEmptyState', span: 1, props: { title: text } },
      { id: 'BaseButton', span: 1, props: { variant: 'danger' }, content: text },
      { id: 'BaseButton', span: 1, props: { variant: 'primary' } },
      { id: 'SearchInput', span: 1, props: {} },
      { id: 'SearchInput', span: 1, props: { placeholder: text } },
    ] });
    const code = layoutCode(layout);
    expect(code).toContain('<div class="rm-theme layout">');
    expect(code).not.toContain('<img');
    expect(code).not.toContain('{{ bad }}');
    expect(code.match(/<\/script>/g)).toHaveLength(1);
    expect(code.match(/import \{ EmptyState, Button, SearchInput \}/g)).toHaveLength(1);
    expect(code).toContain('v-model="value5"');
    expect(code).toContain('v-model="value6"');
    const result = parse(code, { filename: 'BuilderOutput.vue' });
    expect(result.errors).toEqual([]);
    compileScript(result.descriptor, { id: 'builder' });
    expect(compileTemplate({ source: result.descriptor.template?.content ?? '', filename: 'BuilderOutput.vue', id: 'builder' }).errors).toEqual([]);
  });
  test('compiles every block with the live artboard CSS and validated appearance tokens', () => {
    const hostile = '</template><script>alert(1)</script>{{ escape }}';
    const layout = { columns: 3, gap: 0, padding: 64, width: 280, blocks: builderPalette.map(id => {
      const block = newBlock(id);
      const definition = definitionFor(id);
      if (definition.content !== undefined) block.content = hostile;
      if (definition.caption !== undefined) block.caption = hostile;
      if (id === 'Heading' || id === 'Text') block.props.text = hostile;
      if (id === 'Landscape') block.props.label = hostile;
      return block;
    }) };
    const appearance = { ...defaultAppearance(), accent: '#7349dd', mode: 'system' as const, surfaces: { card: '#eeeeee' } };
    const code = layoutCode(layout, appearance, 'light');
    expect(code).toContain('class="rm-theme layout" data-theme="light"');
    expect(code).toContain('--color-accent: #7349dd;');
    expect(code).toContain('--color-bg-card: #eeeeee;');
    expect(code).toContain(artboardCss);
    expect(code.match(/<\/template>/g)).toHaveLength(2);
    expect(code).not.toContain('{{ escape }}');
    expect(() => layoutCode(layout, { ...appearance, accent: '#fff; }</style>' })).toThrow();
    const { descriptor, errors } = parse(code, { filename: 'ThemedLayout.vue' });
    expect(errors).toEqual([]);
    compileScript(descriptor, { id: 'studio' });
    expect(compileStyle({ source: descriptor.styles[0].content, filename: 'ThemedLayout.vue', id: 'studio', scoped: true }).errors).toEqual([]);
    expect(compileTemplate({ source: descriptor.template?.content ?? '', filename: 'ThemedLayout.vue', id: 'studio' }).errors).toEqual([]);
  });
});

test('local icon examples use the icon package', () => {
  expect([...iconNames].sort()).toEqual(readdirSync('packages/icons/icons').filter(name => name.endsWith('.vue')).map(name => name.slice(0, -4)).sort());
  for (const id of ['BaseIcon', ...iconNames]) {
    const example = exampleCode(id, { size: 24 });
    expect(example.portable).toBe(true);
    expect(example.vue).toContain('<div class="rm-theme">');
    expect(example.vue).toContain(`import { ${id} } from '@remakelive/ui/icons';`);
    const parsed = parse(example.vue, { filename: `${id}.vue` });
    expect(parsed.errors).toEqual([]);
    expect(compileTemplate({ source: parsed.descriptor.template?.content ?? '', filename: `${id}.vue`, id }).errors).toEqual([]);
  }
});

test('portable field examples compile with accessible controls', () => {
  for (const id of ['BaseTextField', 'BaseTextArea', 'BaseCheckbox', 'BaseSwitch', 'BaseRadio', 'BaseSlider', 'BaseComboBox']) {
    const example = exampleCode(id, {});
    expect(example.portable).toBe(true);
    const { descriptor, errors } = parse(example.vue, { filename: `${id}.vue` });
    expect(errors).toEqual([]);
    compileScript(descriptor, { id });
    expect(compileTemplate({ source: descriptor.template?.content ?? '', filename: `${id}.vue`, id }).errors).toEqual([]);
  }
});

test('portable layout and form primitive examples compile with public imports', () => {
  const examples = {
    CollectionToolbar: 'CollectionToolbar', BaseColorField: 'ColorField', BaseCompactSelect: 'CompactSelect',
    BaseDateField: 'DateField', BaseDateRange: 'DateRange', EditorWorkspace: 'EditorWorkspace',
    BaseFormGrid: 'FormGrid', BaseFormRow: 'FormRow', BaseGroupBox: 'GroupBox', BaseList: 'List',
    SettingsRow: 'SettingsRow', BaseSplitter: 'Splitter', BaseToolbar: 'Toolbar', BaseSection: 'Section',
  };
  for (const [id, name] of Object.entries(examples)) {
    const example = exampleCode(id, {});
    expect(example.portable).toBe(true);
    expect(example.vue).toContain(`import { ${name} } from '@remakelive/ui';`);
    const { descriptor, errors } = parse(example.vue, { filename: `${id}.vue` });
    expect(errors).toEqual([]);
    compileScript(descriptor, { id });
    expect(compileTemplate({ source: descriptor.template?.content ?? '', filename: `${id}.vue`, id }).errors).toEqual([]);
  }
  const dateRange = exampleCode('BaseDateRange', {}).vue;
  expect(dateRange).toContain('v-model:start="start" v-model:end="end"');
  expect(dateRange).toContain("const start = ref('');\nconst end = ref('');");
  const list = exampleCode('BaseList', {}).vue;
  expect(list).toContain(':items="items" :item-key="itemKey" aria-label="Projects"');
  expect(list).toContain('const itemKey = (item: string) => item;');
  const workspace = exampleCode('EditorWorkspace', {}).vue;
  for (const name of ['sidebar', 'canvas', 'inspector']) expect(workspace).toContain(`#${name}`);
});

test('form row examples keep exactly one stacked attribute with overrides', () => {
  const defaultTag = exampleCode('BaseFormRow', {}).tag;
  expect(defaultTag.match(/:?stacked=/g)).toHaveLength(1);
  expect(defaultTag).toContain(':stacked="true"');
  const unstackedTag = exampleCode('BaseFormRow', { stacked: false }).tag;
  expect(unstackedTag.match(/:?stacked=/g)).toHaveLength(1);
  expect(unstackedTag).toContain(':stacked="false"');
});

test('builder exports typed field models and preserves legacy layouts', () => {
  const ids = ['BaseTextField', 'BaseTextArea', 'BaseSwitch', 'BaseCheckbox', 'BaseSlider'] as const;
  const layout = { columns: 2, gap: 8, blocks: ids.map(id => newBlock(id)) };
  expect(parseLayout(JSON.parse(JSON.stringify(layout)))).toEqual(layout);
  const code = layoutCode(layout);
  expect(code).toContain("const value0 = ref('');");
  expect(code).toContain("const value1 = ref('');");
  expect(code).toContain('const value2 = ref(false);');
  expect(code).toContain('const value3 = ref(false);');
  expect(code).toContain('const value4 = ref(50);');
  expect(code).toContain(':aria-label=');
  const { descriptor, errors } = parse(code, { filename: 'FieldBuilder.vue' });
  expect(errors).toEqual([]);
  compileScript(descriptor, { id: 'fields' });
  expect(compileTemplate({ source: descriptor.template?.content ?? '', filename: 'FieldBuilder.vue', id: 'fields' }).errors).toEqual([]);

  const legacy = { columns: 1, gap: 4, blocks: [{ id: 'SearchInput', span: 1, props: {} }] };
  expect(parseLayout(JSON.parse(JSON.stringify(legacy)))).toEqual(legacy);
});

test('gallery and extracted devtools components compile', () => {
  const files = [
    'demo/App.vue', 'demo/Builder.vue', 'demo/DesignHost.vue', 'demo/Playground.vue', 'demo/AppearanceControls.vue',
    'demo/examples/LibraryPreview.vue', 'src/components/CommandPalette.vue', 'src/components/TreeView.vue', 'src/components/Disclosure.vue', 'src/components/Landscape.vue',
    ...readdirSync('demo/builder').filter(name => name.endsWith('.vue')).map(name => `demo/builder/${name}`),
    ...readdirSync('packages/devtools').filter(name => name.endsWith('.vue')).map(name => `packages/devtools/${name}`),
  ];
  for (const filename of files) {
    const source = readFileSync(filename, 'utf8');
    const parsed = parse(source, { filename });
    expect(parsed.errors).toEqual([]);
    if (parsed.descriptor.scriptSetup) compileScript(parsed.descriptor, { id: filename });
    if (parsed.descriptor.template) {
      const result = compileTemplate({
        source: parsed.descriptor.template.content,
        filename,
        id: filename,
        compilerOptions: { expressionPlugins: ['typescript'] },
      });
      expect(result.errors).toEqual([]);
    }
  }
});
