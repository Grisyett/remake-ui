<script setup lang="ts">
import { computed, ref, shallowRef, useId } from 'vue';
import { Button } from '../../src';
import { describeField, describeForm, JsonView, type JsonObject, type JsonValue, type MenuAction, type SchemaFieldDescriptor } from '../../src/advanced';
import type { CatalogEntry } from '../catalog';

const props = defineProps<{ entry: CatalogEntry; detail?: boolean; overrides: Record<string, string | number | boolean> }>();
const formId = `gallery-schema-${useId()}`;
const controlId = `${formId}-control`;
const values = ref<JsonObject>({
  name: 'Proyecto Norte', visibility: 'equipo', enabled: true, limit: 20,
  settings: { color: '#6d8cf0', labels: ['diseño', 'producto'] },
});
const draftErrors = ref<Readonly<Record<string, string>>>({});
const mediaPath = ref('/proyectos/portada.png');
const text = ref('Hola {{ project.name }} · {{ project.total }} · {{ unknown }}');
const variableAnchor = shallowRef<HTMLElement | null>(null);
const anchorProps = { anchor: variableAnchor };
const variablesOpen = ref(false);
const multiline = ref(false);
const showValues = ref(false);
const suggestions = [
  { value: 'project.name', label: 'Proyecto', sample: 'Norte', sampleAllowed: true },
  { value: 'project.total', label: 'Total', sample: 0, sampleAllowed: true, example: 25 },
  { value: 'project.team', label: 'Equipo', example: 'Diseño' },
  { value: 'project.active', label: 'Activo', type: 'boolean' },
  { value: 'project.key', label: 'Clave privada', sensitive: true },
];
const variableItems = suggestions.map(({ value, label }) => ({ id: value, label }));
const localize = (value: unknown) => String(value ?? '');
const nameLabel = computed(() => String(props.overrides.fieldLabel ?? ({ SchemaOptionControl: 'Visibilidad', SchemaMediaControl: 'Archivo', SchemaTextControl: 'Mensaje' }[props.entry.id] ?? 'Nombre')));
const placeholder = computed(() => String(props.overrides.placeholder ?? (props.entry.id === 'SchemaMediaControl' ? 'Ruta del archivo' : 'Nombre del proyecto')));
const nameSchema = computed(() => ({ type: 'string', title: nameLabel.value, maxLength: 60, description: 'El nombre aparece en tu espacio de trabajo.' }));
const visibilitySchema = { type: 'string', title: 'Visibilidad', description: 'Elige quién puede ver el proyecto.', enum: ['privado', 'equipo', 'publico'] };
const visibilityHint = { options: [{ value: 'privado', label: 'Privado' }, { value: 'equipo', label: 'Equipo' }, { value: 'publico', label: 'Público' }] };
const schema = computed(() => ({
  type: 'object',
  required: ['name'],
  properties: {
    name: nameSchema.value,
    visibility: visibilitySchema,
    enabled: { type: 'boolean', title: 'Activado', description: 'Disponible para el equipo.' },
    limit: { type: 'integer', title: 'Límite', description: 'Entre 1 y 100 elementos.', minimum: 1, maximum: 100 },
    settings: { type: 'object', title: 'Configuración JSON', description: 'Los cambios se aplican cuando el objeto es válido.' },
  },
}));
const hints = computed(() => ({
  fields: {
    name: { placeholder: placeholder.value },
    visibility: visibilityHint,
    limit: { showIf: { key: 'enabled', equals: true } },
    settings: { advanced: true },
  },
}));
const fields = computed(() => describeForm(schema.value, hints.value, values.value, {}, localize).basic);
const optionField = computed(() => describeField('visibility', { ...visibilitySchema, title: nameLabel.value }, visibilityHint, undefined, localize));
const mediaField = computed(() => describeField('path', { type: 'string', title: nameLabel.value }, { kind: 'media', placeholder: placeholder.value }, undefined, localize));
const textField = computed(() => describeField('text', { type: 'string', title: nameLabel.value }, { kind: multiline.value ? 'textarea' : 'text', placeholder: placeholder.value, template: true }, undefined, localize));
const errors = computed<Record<string, string>>(() => String(values.value.name).trim() ? {} : { name: 'Escribe un nombre para el proyecto.' });
const viewValues = computed(() => {
  if (props.entry.id === 'SchemaMediaControl') return { ruta: mediaPath.value };
  if (props.entry.id === 'SchemaTextControl') return { texto: text.value };
  if (props.entry.id === 'SchemaFieldControl') return { name: values.value.name };
  if (props.entry.id === 'SchemaOptionControl') return { visibility: values.value.visibility };
  return values.value;
});
function updateField(field: SchemaFieldDescriptor, value: JsonValue) { values.value[field.key] = value; }
function insertVariable(action: MenuAction, insert: (token: string) => void) {
  insert(`{{ ${action.id} }}`);
  variablesOpen.value = false;
}
</script>

<template>
  <div class="schema-preview">
    <component :is="entry.component" v-if="entry.id === 'BaseSchemaForm'" v-model="values" :schema="schema" :ui-hints="hints" :field-errors="errors" :disabled="Boolean(overrides.disabled)" :compact="Boolean(overrides.compact)" :switches="Boolean(overrides.switches)" @draft-errors="draftErrors = $event" />
    <component :is="entry.component" v-else-if="entry.id === 'SchemaFieldRows'" :fields="fields" :values="values" :form-id="formId" :field-errors="errors" :disabled="Boolean(overrides.disabled)" :compact="Boolean(overrides.compact)" :switches="Boolean(overrides.switches)" @update="updateField" />
    <div v-else class="schema-preview__single">
      <label :for="controlId">{{ nameLabel }}</label>
      <component :is="entry.component" v-if="entry.id === 'SchemaFieldControl'" :field="fields[0]" :control-id="controlId" :value="values.name" :invalid="Boolean(errors.name)" :disabled="Boolean(overrides.disabled)" @update="values.name = $event" />
      <component :is="entry.component" v-else-if="entry.id === 'SchemaOptionControl'" :field="optionField" :control-id="controlId" :value="values.visibility" :disabled="Boolean(overrides.disabled)" @update="values.visibility = $event" />
      <component :is="entry.component" v-else-if="entry.id === 'SchemaMediaControl'" :field="mediaField" :control-id="controlId" :value="mediaPath" picker-error="" :can-pick="false" :disabled="Boolean(overrides.disabled)" @update-path="mediaPath = $event" />
      <component :is="entry.component" v-else :field="textField" :control-id="controlId" :text="text" :variable-items="variableItems" :suggestions="suggestions" :show-variables="true" :variables-open="variablesOpen" :disabled="Boolean(overrides.disabled)" v-bind="anchorProps" @update="text = String($event)" @variables-open="variablesOpen = $event" @variable="insertVariable" />
      <p v-if="entry.id === 'SchemaFieldControl' && errors.name" class="schema-preview__error" role="alert">{{ errors.name }}</p>
      <p v-else class="schema-preview__hint">{{ entry.id === 'SchemaMediaControl' ? 'Escribe una ruta local de ejemplo.' : entry.id === 'SchemaTextControl' ? 'Escribe dos llaves para buscar. Usa ↑ ↓ y Enter para insertar. Tab avanza.' : 'Puedes cambiar este valor.' }}</p>
    </div>
    <template v-if="detail">
      <Button v-if="entry.id === 'SchemaTextControl'" size="sm" class="schema-preview__mode" :aria-pressed="multiline" @click="multiline = !multiline">Varias líneas</Button>
      <Button size="sm" class="schema-preview__values-toggle" :aria-expanded="showValues" @click="showValues = !showValues">{{ showValues ? 'Ocultar valores' : 'Ver valores' }}</Button>
      <p v-if="showValues && draftErrors.settings" class="schema-preview__hint">Se muestra la última configuración válida.</p>
      <JsonView v-if="showValues" :value="viewValues" label="Valores de ejemplo" :max-height="220" switchable line-numbers />
    </template>
  </div>
</template>
