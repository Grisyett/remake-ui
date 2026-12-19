<script lang="ts">
import { diffJson } from '../../src/advanced';

const project = { nombre: 'Proyecto Norte', activo: true, versiones: 3, equipo: { nombre: 'Diseño', miembros: 4 } };
const previous = { ...project, activo: false, versiones: 2, equipo: { nombre: 'Diseño', miembros: 3 } };
const diff = diffJson(previous, project);
</script>

<script setup lang="ts">
import { computed, ref, shallowRef } from 'vue';
import { buildTree, editableJsonText, JsonView, ROOT_ID, useJsonCopy, useUiLocale, visibleDiffRows } from '../../src/advanced';
import { DEFAULT_EDITOR_MAX_CHARS, useJsonEditor } from '../../src/advanced/ui/json/use-json-editor';
import type { CatalogEntry } from '../catalog';
import type { PropValue } from '../previewProps';

defineProps<{ entry: CatalogEntry; overrides: Record<string, PropValue> }>();
const text = ref(JSON.stringify(project, null, 2));
const { t } = useUiLocale();
const { mode, validation, canPreview } = useJsonEditor(text, { maxChars: DEFAULT_EDITOR_MAX_CHARS, disabled: false }, t);
const highlight = ref(true);
const formatError = ref(false);
const expanded = shallowRef<ReadonlySet<string>>(new Set([ROOT_ID, '$/3']));
const tree = computed(() => buildTree(project, { expanded: expanded.value }));
const unfolded = shallowRef<ReadonlySet<number>>(new Set());
const diffLayout = ref<'unified' | 'side-by-side'>('unified');
const diffRows = computed(() => visibleDiffRows(diff.rows, 3, unfolded.value));
const { copied, failed, copy } = useJsonCopy(() => text.value, () => {});
function toggle(id: string) {
  const next = new Set(expanded.value);
  if (!next.delete(id)) next.add(id);
  expanded.value = next;
}
function unfold(id: number) { unfolded.value = new Set([...unfolded.value, id]); }
function format() {
  if (!canPreview.value) return;
  try { text.value = editableJsonText(validation.value.value); formatError.value = false; }
  catch { formatError.value = true; }
}
</script>

<template>
  <div class="json-example">
    <template v-if="entry.id === 'BaseJsonEditor'">
      <div class="json-example__toolbar">
        <div class="json-example__modes"><button type="button" :aria-pressed="mode === 'edit'" @click="mode = 'edit'">Editar</button><button type="button" :aria-pressed="mode === 'preview'" :disabled="!canPreview" @click="mode = 'preview'">Vista previa</button></div>
        <button type="button" :disabled="!canPreview" @click="format">Formatear</button>
        <button type="button" @click="copy">{{ copied ? 'Copiado' : 'Copiar' }}</button>
      </div>
      <component :is="entry.component" v-show="mode === 'edit'" v-model="text" label="Editar JSON" @update:model-value="formatError = false" :rows="Number(overrides.rows ?? 9)" :invalid="Boolean(validation.error)" :highlight="highlight" />
      <JsonView v-if="mode === 'preview'" :copyable="false" :value="validation.value" label="Vista previa JSON" switchable line-numbers :max-height="250" />
      <div class="json-example__footer"><span role="status" :class="{ 'json-example__error': Boolean(validation.error) || formatError || failed }">{{ failed ? t('jsonView.copyFailed') : formatError ? 'No se pudo formatear el documento.' : validation.error || 'JSON válido' }}</span><label><input v-model="highlight" type="checkbox" /> Resaltar sintaxis</label></div>
    </template>
    <component :is="entry.component" v-else-if="entry.id === 'BaseJsonView'" :value="project" label="Documento JSON" line-numbers switchable :max-height="250" />
    <component :is="entry.component" v-else-if="entry.id === 'BaseJsonDiff'" :before="previous" :after="project" label="Diferencias JSON" switchable :max-height="250" />
    <div v-else-if="entry.id === 'JsonTreeView'" class="base-json">
      <div class="base-json__toolbar json-example__title">Árbol del proyecto</div>
      <div class="base-json__scroll" role="region" aria-label="Árbol JSON" tabindex="0"><component :is="entry.component" :rows="tree.rows" :wrap="true" @toggle="toggle" /></div>
    </div>
    <div v-else class="base-json-diff">
      <div class="base-json-diff__toolbar"><span class="base-json-diff__stats">Cambios del proyecto</span><button type="button" class="json-example__layout" @click="diffLayout = diffLayout === 'unified' ? 'side-by-side' : 'unified'">{{ diffLayout === 'unified' ? 'Comparar' : 'Unificado' }}</button></div>
      <div class="base-json-diff__scroll" role="region" aria-label="Filas de diferencias JSON" tabindex="0" style="--json-digits: 2"><component :is="entry.component" :items="diffRows" :layout="diffLayout" @unfold="unfold" /></div>
    </div>
  </div>
</template>

<style scoped>
.json-example { width: 100%; min-width: 0; font-size: 12px; }
.json-example :deep(.base-json), .json-example :deep(.base-json-diff) { width: 100%; }
.json-example :deep(.base-json__scroll), .json-example :deep(.base-json-diff__scroll) { max-height: 250px; }
.json-example__toolbar, .json-example__footer { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-4); }
.json-example__toolbar { margin-bottom: var(--space-4); }
.json-example__toolbar button, .json-example__layout { min-height: var(--control-height-sm); padding: var(--space-2) var(--control-padding-x); border: 1px solid var(--color-border); border-radius: var(--radius-md); background: var(--color-bg-panel); color: var(--color-text); font: inherit; cursor: pointer; }
.json-example__toolbar button:disabled { opacity: .5; cursor: default; }
.json-example__toolbar button[aria-pressed='true'] { border-color: var(--color-border-selected); background: var(--color-bg-selected); color: var(--color-text-on-accent); }
.json-example__modes { display: flex; flex: 1; gap: var(--space-2); }
.json-example__footer { justify-content: space-between; margin-top: var(--space-4); color: var(--color-text-muted); }
.json-example__footer label { display: flex; align-items: center; gap: var(--space-2); }
.json-example__footer input { accent-color: var(--color-accent); }
.json-example__error { color: var(--color-text-danger); }
.json-example__title { justify-content: flex-start; padding: var(--space-4) var(--space-5); color: var(--color-text-muted); }
</style>
