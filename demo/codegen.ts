import { allowedOverrides, type PropValue } from './previewProps';
import { libraryExamples } from './libraryExamples';
import { iconNames } from '../packages/icons/names';

type Example = { advanced?: boolean; name: string; attrs: string; content?: string; setup?: string; before?: string; after?: string };
const examples: Record<string, Example> = {
  BaseStatusAction: {
    name: 'StatusAction', advanced: true, attrs: 'label="Conexión lista" action-label="Ver detalles" tone="info" @click="open = !open"',
    setup: 'const open = ref(false);', after: '<p v-if="open">La conexión está activa y lista para usar.</p>',
  },
  BaseButton: { name: 'Button', attrs: 'variant="primary"', content: 'Crear proyecto' },
  BaseAlert: { name: 'Alert', attrs: 'title="Información disponible"', content: 'Tu espacio está listo.' },
  BaseNotification: { name: 'Notification', attrs: 'tone="ok" message="Los cambios están disponibles." dismiss-label="Cerrar"' },
  BaseEmptyState: { name: 'EmptyState', attrs: 'title="Aún no hay proyectos" description="Todo comienza con una idea."' },
  BaseJsonView: {
    advanced: true, name: 'JsonView', attrs: ':value="value" line-numbers switchable label="Documento JSON"',
    setup: "const value = ref({ nombre: 'Proyecto Norte', equipo: { miembros: 4 } });",
  },
  BaseJsonDiff: {
    advanced: true, name: 'JsonDiff', attrs: ':before="before" :after="after" switchable label="Cambios"',
    setup: "const before = { nombre: 'Proyecto Norte', activo: false };\nconst after = ref({ ...before, activo: true });",
  },
  BaseJsonEditor: { name: 'JsonEditor', attrs: 'v-model="value" label="JSON"', setup: "const value = ref('{\\n  \"nombre\": \"Proyecto\"\\n}');" },
  BaseTextField: { name: 'TextField', attrs: 'v-model="value" aria-label="Name"', setup: "const value = ref('');" },
  BaseTextArea: { name: 'TextArea', attrs: 'v-model="value" aria-label="Description"', setup: "const value = ref('');" },
  BaseCheckbox: { name: 'Checkbox', attrs: 'v-model="value"', content: 'Enable notifications', setup: 'const value = ref(false);' },
  BaseSwitch: { name: 'Switch', attrs: 'v-model="value"', content: 'Enable notifications', setup: 'const value = ref(false);' },
  BaseRadio: { name: 'Radio', attrs: 'v-model="value" value="one" name="example"', content: 'First option', setup: "const value = ref('one');" },
  BaseSlider: { name: 'Slider', attrs: 'v-model="value" aria-label="Volume"', setup: 'const value = ref(50);' },
  BaseComboBox: { name: 'ComboBox', attrs: 'v-model="value" :options="options" aria-label="Choice"', setup: "const value = ref('one');\nconst options = [{ value: 'one', label: 'First' }, { value: 'two', label: 'Second' }];" },
  CollectionToolbar: { name: 'CollectionToolbar', attrs: 'label="Projects" count="2"', content: '<template #search><input aria-label="Search projects" /></template><template #actions><button type="button">Add</button></template>' },
  BaseColorField: { name: 'ColorField', attrs: 'v-model="value" aria-label="Color"', setup: "const value = ref('#6886fc');" },
  BaseCompactSelect: { name: 'CompactSelect', attrs: 'v-model="value" :options="options" aria-label="View"', setup: "const value = ref('grid');\nconst options = [{ value: 'grid', label: 'Grid' }, { value: 'list', label: 'List' }];" },
  BaseDateField: { name: 'DateField', attrs: 'v-model="value" aria-label="Date"', setup: "const value = ref('');" },
  BaseDateRange: { name: 'DateRange', attrs: 'v-model:start="start" v-model:end="end" from-label="Start" to-label="End"', setup: "const start = ref('');\nconst end = ref('');" },
  EditorWorkspace: { name: 'EditorWorkspace', attrs: 'storage-key="example" sidebar-resize-label="Resize sidebar" inspector-resize-label="Resize inspector"', content: '<template #sidebar>Sidebar</template><template #canvas>Canvas</template><template #inspector>Inspector</template>' },
  BaseFormGrid: { name: 'FormGrid', attrs: '', content: '<label for="example-name">Name</label><input id="example-name" />' },
  BaseFormRow: { name: 'FormRow', attrs: 'label="Name" hint="Enter a name" :stacked="true"', content: '<input type="text" />' },
  BaseGroupBox: { name: 'GroupBox', attrs: 'title="Preferences" description="Choose your options"', content: '<label><input type="checkbox" /> Enable updates</label>' },
  BaseList: { name: 'List', attrs: ':items="items" :item-key="itemKey" aria-label="Projects"', content: '<template #default="{ item }">{{ item }}</template>', setup: "const items = ref(['One', 'Two']);\nconst itemKey = (item: string) => item;" },
  SettingsRow: { name: 'SettingsRow', attrs: 'label="Notifications" description="Receive updates" for="notifications"', content: '<input id="notifications" type="checkbox" />' },
  BaseSplitter: { name: 'Splitter', attrs: 'handle-label="Resize panels"', content: '<template #start>Start</template><template #end>End</template>' },
  BaseToolbar: { name: 'Toolbar', attrs: 'aria-label="Actions"', content: '<button type="button">Save</button><button type="button">Share</button>' },
  BaseSection: { name: 'Section', attrs: 'title="Preferences" description="Configure your workspace"', content: 'Settings content' },
  Card: { name: 'Card', attrs: '', content: '<template #header>Proyecto Norte</template>\n  Un espacio para tus ideas.\n  <template #footer>Guardado</template>' },
  SearchInput: { name: 'SearchInput', attrs: 'v-model="value" label="Buscar proyectos" clear-label="Borrar búsqueda"', setup: "const value = ref('');" },
  NavigationList: { name: 'NavigationList', attrs: 'v-model="value" :items="items" label="Secciones"', setup: "const value = ref('projects');\nconst items = [{ id: 'projects', label: 'Proyectos' }, { id: 'shared', label: 'Compartidos' }];" },
};
for (const [name, definition] of Object.entries(libraryExamples)) examples[name] = { ...definition, name };
function schemaExample(fieldLabel?: PropValue): Example {
  // A label belongs in the schema, never in an attribute on SchemaForm.
  const title = JSON.stringify(fieldLabel ?? 'Nombre').replaceAll('<', '\\u003c');
  return {
    advanced: true,
    name: 'SchemaForm',
    attrs: 'v-model="value" :schema="schema" :ui-hints="hints"',
    setup: `const value = ref({ name: 'Proyecto Norte', enabled: true, limit: 20, settings: { labels: ['diseño'] } });
const schema = {
  type: 'object',
  required: ['name'],
  properties: {
    name: { type: 'string', title: ${title}, maxLength: 60 },
    enabled: { type: 'boolean', title: 'Activado' },
    limit: { type: 'integer', title: 'Límite', minimum: 1, maximum: 100 },
    settings: { type: 'object', title: 'Configuración JSON' },
  },
};
const hints = { fields: {
  limit: { showIf: { key: 'enabled', equals: true } },
  settings: { advanced: true },
} };`,
  };
}

function escapeAttribute(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\{/g, '&#123;').replace(/\}/g, '&#125;');
}
export function exampleCode(id: string, overrides: Record<string, PropValue>, source?: string): { tag: string; props: string; vue: string; portable: boolean } {
  const safe = allowedOverrides(id, overrides);
  const props = JSON.stringify(safe, null, 2);
  if (source) {
    const sheet = source.includes("'@remakelive/ui/charts'") ? 'charts' : 'advanced';
    const imports = `import '@remakelive/ui/styles.css';\nimport '@remakelive/ui/${sheet}.css';`;
    const tag = source.slice(source.indexOf('<template>') + '<template>'.length, source.lastIndexOf('</template>')).trim();
    const vue = source.replace('</script>', imports + '\n</script>')
      .replace('<template>', '<template>\n  <div class="rm-theme">')
      .replace(/<\/template>(?=\s*(?:<style\b|$))/, '  </div>\n</template>\n');
    return { tag, props, vue, portable: true };
  }
  if (id === 'BaseIcon' || iconNames.includes(id)) {
    const attrs = ` :size="${safe.size ?? 52}"`;
    const tag = id === 'BaseIcon' ? `<BaseIcon${attrs}><path d="M3 8h10M8 3v10" /></BaseIcon>` : `<${id}${attrs} />`;
    return { tag, props, portable: true, vue: `<script setup lang="ts">\nimport { ${id} } from '@remakelive/ui/icons';\nimport '@remakelive/ui/styles.css';\nimport '@remakelive/ui/advanced.css';\n</script>\n\n<template>\n  <div class="rm-theme">${tag}</div>\n</template>` };
  }
  const example = id === 'BaseSchemaForm'
    ? schemaExample(safe.fieldLabel)
    : Object.hasOwn(examples, id) ? examples[id] : undefined;
  if (!example) return { tag: '', props, vue: '', portable: false };
  const attributes = Object.entries(safe)
    .filter(([key]) => key !== 'fieldLabel')
    .map(([key, value]) => `:${key.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`)}="${escapeAttribute(JSON.stringify(value))}"`);
  // An override replaces the example's initial attribute rather than duplicating it.
  const initial = example.attrs.replace(/(^|\s)(:?)([\w-]+)="[^"]*"/g, (match, space: string, _binding: string, key: string) => {
    const camel = key.replace(/-([a-z])/g, (_: string, letter: string) => letter.toUpperCase());
    return Object.hasOwn(safe, camel) ? '' : `${space}${match.trim()}`;
  }).trim();
  const attrs = [initial, ...attributes].filter(Boolean).join(' ');
  const tag = example.content ? `<${example.name}${attrs ? ` ${attrs}` : ''}>${example.content}</${example.name}>` : `<${example.name}${attrs ? ` ${attrs}` : ''} />`;
  const imports = [
    example.setup && "import { ref } from 'vue';",
    `import { ${example.name} } from '@remakelive/ui${example.advanced ? '/advanced' : ''}';`,
    "import '@remakelive/ui/styles.css';",
    example.advanced && "import '@remakelive/ui/advanced.css';",
  ].filter(Boolean).join('\n');
  const vue = `<script setup lang="ts">\n${imports}${example.setup ? `\n\n${example.setup}` : ''}\n</script>\n\n<template>\n  <div class="rm-theme">\n    ${[example.before, tag, example.after].filter(Boolean).join('\n    ')}\n  </div>\n</template>`;
  return { tag, props, vue, portable: true };
}
