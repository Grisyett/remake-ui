import { allowedOverrides, type PropValue } from './previewProps';
import { libraryExamples } from './libraryExamples';
import { iconNames } from '../packages/icons/names';

type Example = { name: string; attrs: string; content?: string; setup?: string; before?: string; after?: string };
const examples: Record<string, Example> = {
  BaseButton: { name: 'Button', attrs: 'variant="primary"', content: 'Crear proyecto' },
  BaseAlert: { name: 'Alert', attrs: 'title="Información disponible"', content: 'Tu espacio está listo.' },
  BaseNotification: { name: 'Notification', attrs: 'tone="ok" message="Los cambios están disponibles." dismiss-label="Cerrar"' },
  BaseEmptyState: { name: 'EmptyState', attrs: 'title="Aún no hay proyectos" description="Todo comienza con una idea."' },
  BaseJsonEditor: { name: 'JsonEditor', attrs: 'v-model="value" label="JSON"', setup: "const value = ref('{\\n  \"nombre\": \"Proyecto\"\\n}');" },
  BaseTextField: { name: 'TextField', attrs: 'v-model="value" aria-label="Name"', setup: "const value = ref('');" },
  BaseTextArea: { name: 'TextArea', attrs: 'v-model="value" aria-label="Description"', setup: "const value = ref('');" },
  BaseCheckbox: { name: 'Checkbox', attrs: 'v-model="value"', content: 'Enable notifications', setup: 'const value = ref(false);' },
  BaseSwitch: { name: 'Switch', attrs: 'v-model="value"', content: 'Enable notifications', setup: 'const value = ref(false);' },
  BaseRadio: { name: 'Radio', attrs: 'v-model="value" value="one" name="example"', content: 'First option', setup: "const value = ref('one');" },
  BaseSlider: { name: 'Slider', attrs: 'v-model="value" aria-label="Volume"', setup: 'const value = ref(50);' },
  BaseComboBox: { name: 'ComboBox', attrs: 'v-model="value" :options="options" aria-label="Choice"', setup: "const value = ref('one');\nconst options = [{ value: 'one', label: 'First' }, { value: 'two', label: 'Second' }];" },
  Card: { name: 'Card', attrs: '', content: '<template #header>Proyecto Norte</template>\n  Un espacio para tus ideas.\n  <template #footer>Guardado</template>' },
  SearchInput: { name: 'SearchInput', attrs: 'v-model="value" label="Buscar proyectos" clear-label="Borrar búsqueda"', setup: "const value = ref('');" },
  NavigationList: { name: 'NavigationList', attrs: 'v-model="value" :items="items" label="Secciones"', setup: "const value = ref('projects');\nconst items = [{ id: 'projects', label: 'Proyectos' }, { id: 'shared', label: 'Compartidos' }];" },
};
for (const [name, definition] of Object.entries(libraryExamples)) examples[name] = { ...definition, name };
function escapeAttribute(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\{/g, '&#123;').replace(/\}/g, '&#125;');
}
export function exampleCode(id: string, overrides: Record<string, PropValue>): { tag: string; props: string; vue: string; portable: boolean } {
  const safe = allowedOverrides(id, overrides);
  const props = JSON.stringify(safe, null, 2);
  if (id === 'BaseIcon' || iconNames.includes(id)) {
    const attrs = ` :size="${safe.size ?? 52}"`;
    const tag = id === 'BaseIcon' ? `<BaseIcon${attrs}><path d="M3 8h10M8 3v10" /></BaseIcon>` : `<${id}${attrs} />`;
    return { tag, props, portable: true, vue: `<script setup lang="ts">\nimport ${id} from '@remakelive/icons/${id}';\nimport '@remakelive/ui/styles.css';\n</script>\n\n<template>\n  <div class="rm-theme">${tag}</div>\n</template>` };
  }
  const example = Object.hasOwn(examples, id) ? examples[id] : undefined;
  if (!example) return { tag: '', props, vue: '', portable: false };
  const attributes = Object.entries(safe).map(([key, value]) => `:${key.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`)}="${escapeAttribute(JSON.stringify(value))}"`);
  // An override replaces the example's initial attribute rather than duplicating it.
  const initial = example.attrs.replace(/(^|\s)(:?)([\w-]+)="[^"]*"/g, (match, space: string, _binding: string, key: string) => {
    const camel = key.replace(/-([a-z])/g, (_: string, letter: string) => letter.toUpperCase());
    return Object.hasOwn(safe, camel) ? '' : `${space}${match.trim()}`;
  }).trim();
  const attrs = [initial, ...attributes].filter(Boolean).join(' ');
  const tag = example.content ? `<${example.name}${attrs ? ` ${attrs}` : ''}>${example.content}</${example.name}>` : `<${example.name}${attrs ? ` ${attrs}` : ''} />`;
  const imports = `${example.setup ? "import { ref } from 'vue';\n" : ''}import { ${example.name} } from '@remakelive/ui';\nimport '@remakelive/ui/styles.css';`;
  const vue = `<script setup lang="ts">\n${imports}${example.setup ? `\n\n${example.setup}` : ''}\n</script>\n\n<template>\n  <div class="rm-theme">\n    ${[example.before, tag, example.after].filter(Boolean).join('\n    ')}\n  </div>\n</template>`;
  return { tag, props, vue, portable: true };
}
