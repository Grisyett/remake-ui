<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { Button, Drawer } from '../src';
import BaseTextField from '@catalog-ui/text-field/BaseTextField.vue';
import IconChevronLeft from '../packages/icons/icons/IconChevronLeft.vue';
import IconCode from '../packages/icons/icons/IconCode.vue';
import IconEye from '../packages/icons/icons/IconEye.vue';
import IconEyeOff from '../packages/icons/icons/IconEyeOff.vue';
import IconFile from '../packages/icons/icons/IconFile.vue';
import IconFolder from '../packages/icons/icons/IconFolder.vue';
import IconGrid from '../packages/icons/icons/IconGrid.vue';
import IconLayers from '../packages/icons/icons/IconLayers.vue';
import IconMinus from '../packages/icons/icons/IconMinus.vue';
import IconMonitor from '../packages/icons/icons/IconMonitor.vue';
import IconMoreVertical from '../packages/icons/icons/IconMoreVertical.vue';
import IconPhone from '../packages/icons/icons/IconPhone.vue';
import IconPlus from '../packages/icons/icons/IconPlus.vue';
import IconRedo from '../packages/icons/icons/IconRedo.vue';
import IconResize from '../packages/icons/icons/IconResize.vue';
import IconSave from '../packages/icons/icons/IconSave.vue';
import IconSliders from '../packages/icons/icons/IconSliders.vue';
import IconTablet from '../packages/icons/icons/IconTablet.vue';
import IconUndo from '../packages/icons/icons/IconUndo.vue';
import StudioBlock from './builder/StudioBlock.vue';
import StudioExport from './builder/StudioExport.vue';
import StudioInspector from './builder/StudioInspector.vue';
import StudioLibrary from './builder/StudioLibrary.vue';
import { artboardCss, artboardVariables, blockName, definitionFor, initialLayout, layoutDefaults, newBlock, parseLayout, type Block, type BlockId, type Layout, type StudioDraft } from './builder';
import type { Appearance } from './appearance';
import type { PropValue } from './previewProps';
import './builder/studio.css';

const storageKey = 'remake-ui:builder:v1';
const props = defineProps<{ draft?: StudioDraft; appearance: Appearance; theme: 'dark' | 'light' }>();
const emit = defineEmits<{ cacheDraft: [draft: StudioDraft] }>();
const layout = ref(props.draft ? parseLayout(props.draft.layout) : initialLayout());
let nextId = layout.value.blocks.length;
const ids = ref(layout.value.blocks.map((_, index) => index + 1));
const selected = ref<number | null>(ids.value[props.draft?.selected ?? 4] ?? null);
const index = computed(() => selected.value === null ? -1 : ids.value.indexOf(selected.value));
const block = computed<Block | undefined>(() => layout.value.blocks[index.value]);
type Snapshot = { layout: Layout; ids: number[]; selected: number | null };
const past = ref<Snapshot[]>([]);
const future = ref<Snapshot[]>([]);
function savedLayout() {
  try {
    const raw = localStorage.getItem(storageKey);
    return raw ? JSON.stringify(parseLayout(JSON.parse(raw))) : '';
  } catch { return ''; }
}
const saved = ref(savedLayout());
const status = ref('');
const preview = ref(false);
const panel = ref<'library' | 'properties' | 'tools' | null>(null);
const libraryTab = ref<'insert' | 'layers'>('insert');
const libraryQuery = ref('');
const inspectorTab = ref<'block' | 'canvas'>('block');
const exporting = ref(false);
const desktopInspector = matchMedia('(min-width: 1001px)');
const desktopLibrary = matchMedia('(min-width: 761px)');
const desktopTools = matchMedia('(min-width: 1081px)');
const narrowInspector = ref(!desktopInspector.matches);
const narrowLibrary = ref(!desktopLibrary.matches);
const narrowTools = ref(!desktopTools.matches);
const viewport = ref<HTMLElement | null>(null);
const stageWidth = ref(0);
const device = ref<'desktop' | 'tablet' | 'phone'>('desktop');
const devices = [{ id: 'desktop', label: 'Escritorio', icon: IconMonitor }, { id: 'tablet', label: 'Tableta', icon: IconTablet }, { id: 'phone', label: 'Teléfono', icon: IconPhone }] as const;
const requestedZoom = ref<number | null>(null);
const boardWidth = computed(() => Math.min(layout.value.width ?? layoutDefaults.width, device.value === 'phone' ? 360 : device.value === 'tablet' ? 768 : Infinity));
const fitWidth = computed(() => Math.max(220, stageWidth.value - (narrowLibrary.value ? 36 : 80)));
const zoom = computed(() => requestedZoom.value ?? (stageWidth.value ? Math.min(1, fitWidth.value / boardWidth.value) : 1));
const isSaved = computed(() => saved.value !== '' && saved.value === JSON.stringify(parseLayout(layout.value)));
const dragging = ref<{ id: BlockId } | { index: number } | null>(null);
const dropIndex = ref<number | null>(null);
const dropArea = ref<'canvas' | 'layers' | null>(null);
let observer: ResizeObserver | undefined;
let typingGroup = '';
let lastEdit = 0;

function snapshot(): Snapshot { return { layout: parseLayout(layout.value), ids: [...ids.value], selected: selected.value }; }
function checkpoint(group = '') {
  const now = Date.now();
  if (!group || group !== typingGroup || now - lastEdit > 700) past.value = [...past.value.slice(-49), snapshot()];
  typingGroup = group;
  lastEdit = now;
  future.value = [];
  status.value = '';
}
function travel(redo: boolean) {
  const source = redo ? future : past; const dest = redo ? past : future;
  const next = source.value.at(-1); if (!next) return;
  dest.value = [...dest.value.slice(-49), snapshot()]; source.value = source.value.slice(0, -1);
  layout.value = parseLayout(next.layout); ids.value = next.ids; selected.value = next.selected; typingGroup = '';
  status.value = '';
}
function select(id: number) { selected.value = id; inspectorTab.value = 'block'; typingGroup = ''; }
function selectLayer(id: number) { select(id); if (panel.value === 'library') panel.value = null; }
async function scrollToSelection() {
  await nextTick();
  if (selected.value !== null && !preview.value) viewport.value?.querySelector(`[data-block-key="${selected.value}"]`)?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
function add(id: BlockId, at = index.value < 0 ? layout.value.blocks.length : index.value + 1) {
  if (layout.value.blocks.length >= 40) return;
  checkpoint(); const span = ['Heading', 'Text', 'Landscape', 'Card', 'Separator', 'BaseAlert', 'BaseEmptyState'].includes(id) ? layout.value.columns : 1;
  layout.value.blocks.splice(at, 0, newBlock(id, span)); ids.value.splice(at, 0, ++nextId); select(nextId);
  if (panel.value === 'library') panel.value = null;
}
function duplicate() {
  if (!block.value || layout.value.blocks.length >= 40) return;
  const at = index.value + 1; checkpoint();
  layout.value.blocks.splice(at, 0, { ...block.value, props: { ...block.value.props } }); ids.value.splice(at, 0, ++nextId); select(nextId);
}
function remove() {
  if (index.value < 0) return;
  const at = index.value; checkpoint(); layout.value.blocks.splice(at, 1); ids.value.splice(at, 1);
  selected.value = ids.value[Math.min(at, ids.value.length - 1)] ?? null;
}
function move(from: number, to: number) {
  if (from === to || from < 0 || to < 0 || to >= layout.value.blocks.length) return;
  checkpoint();
  const [item] = layout.value.blocks.splice(from, 1); const [id] = ids.value.splice(from, 1);
  layout.value.blocks.splice(to, 0, item); ids.value.splice(to, 0, id); select(id);
}
function changeBlock(patch: Partial<Block>, group = '') {
  if (!block.value) return;
  checkpoint(group ? `${selected.value}:${group}` : '');
  layout.value.blocks[index.value] = { ...block.value, ...patch };
}
function changeProp(key: string, value: PropValue) {
  if (block.value) changeBlock({ props: { ...block.value.props, [key]: typeof value === 'string' ? value.slice(0, 2000) : value } }, `prop:${key}`);
}
function changeLayout(key: 'columns' | 'gap' | 'padding' | 'width', value: number) {
  if (!Number.isFinite(value)) return;
  const limits = { columns: [1, 3], gap: [0, 48], padding: [0, 64], width: [280, 1200] }[key];
  checkpoint(key); layout.value[key] = Math.max(limits[0], Math.min(limits[1], Math.round(value)));
}
function rename(value: string) { checkpoint('name'); layout.value.name = value.slice(0, 80); }
function replace(next: Layout) { checkpoint(); layout.value = next; ids.value = next.blocks.map(() => ++nextId); selected.value = ids.value[0] ?? null; }
function save() {
  try { const json = JSON.stringify(parseLayout(layout.value)); localStorage.setItem(storageKey, json); saved.value = json; status.value = 'Guardado en este dispositivo'; panel.value = null; }
  catch { status.value = 'No se pudo guardar'; }
}
function load() {
  try {
    const raw = localStorage.getItem(storageKey); if (!raw) { status.value = 'Aún no hay un diseño guardado'; return; }
    const next = parseLayout(JSON.parse(raw)); replace(next); saved.value = JSON.stringify(next); status.value = 'Diseño cargado'; panel.value = null;
  } catch { status.value = 'No se pudo cargar el diseño'; }
}
function startBlank() { replace({ ...layout.value, name: 'Sin título', blocks: [] }); status.value = 'Lienzo en blanco'; panel.value = null; }
function importLayout(next: Layout) { replace(next); status.value = 'Diseño importado'; }
function showLibrary(tab: 'insert' | 'layers') { libraryTab.value = tab; if (narrowLibrary.value) panel.value = 'library'; }
function handleToolClick(event: MouseEvent) {
  if (event.target instanceof Element && event.target.closest('.design-action button')) panel.value = null;
}
function adjustment(delta: number) { requestedZoom.value = Math.min(2, Math.max(.25, Math.round((zoom.value + delta) * 100) / 100)); }
function startDrag(event: DragEvent, item: NonNullable<typeof dragging.value>) {
  if (preview.value || !event.dataTransfer) return;
  dragging.value = item; event.dataTransfer.effectAllowed = 'id' in item ? 'copy' : 'move';
  event.dataTransfer.setData('text/plain', 'id' in item ? definitionFor(item.id).label : blockName(layout.value.blocks[item.index]));
}
function endDrag() { dragging.value = null; dropIndex.value = null; dropArea.value = null; }
function insertionIndex(event: DragEvent, at: number) {
  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
  return event.clientY < (rect.top + rect.bottom) / 2 ? at : at + 1;
}
function hoverDrop(event: DragEvent, at: number | null, area: 'canvas' | 'layers') {
  if (!dragging.value || preview.value) return;
  event.preventDefault();
  if (event.dataTransfer) event.dataTransfer.dropEffect = 'id' in dragging.value ? 'copy' : 'move';
  dropIndex.value = at === null ? layout.value.blocks.length : insertionIndex(event, at);
  dropArea.value = area;
}
function drop(at: number) {
  const item = dragging.value; endDrag(); if (!item || preview.value) return;
  if ('id' in item) add(item.id, at);
  else move(item.index, at > item.index ? at - 1 : at);
}
function dropAt(event: DragEvent, at: number) { drop(insertionIndex(event, at)); }
function togglePreview() { preview.value = !preview.value; panel.value = null; endDrag(); }
function keys(event: KeyboardEvent) {
  if (event.defaultPrevented || event.isComposing || document.querySelector('dialog[open]')) return;
  const key = event.key.toLowerCase(); const modifier = event.ctrlKey || event.metaKey;
  if (key === 'escape' && preview.value) { togglePreview(); return; }
  if (event.target instanceof Element && event.target.closest('input,textarea,select,[contenteditable="true"],[role="combobox"]')) return;
  if (!preview.value && modifier && key === 'z') { event.preventDefault(); travel(event.shiftKey); }
  else if (!preview.value && modifier && key === 'y') { event.preventDefault(); travel(true); }
  else if (!preview.value && modifier && key === 'd' && block.value) { event.preventDefault(); duplicate(); }
  else if (!preview.value && event.key === 'Delete' && block.value) { event.preventDefault(); remove(); }
}
function responsive() {
  narrowInspector.value = !desktopInspector.matches;
  narrowLibrary.value = !desktopLibrary.matches;
  narrowTools.value = !desktopTools.matches;
  if ((panel.value === 'properties' && !narrowInspector.value) || (panel.value === 'library' && !narrowLibrary.value) || (panel.value === 'tools' && !narrowTools.value)) panel.value = null;
}
const libraryOpen = computed({ get: () => panel.value === 'library', set: value => { if (!value && panel.value === 'library') panel.value = null; } });
const propsOpen = computed({ get: () => panel.value === 'properties', set: value => { if (!value && panel.value === 'properties') panel.value = null; } });
const toolsOpen = computed({ get: () => panel.value === 'tools', set: value => { if (!value && panel.value === 'tools') panel.value = null; } });
watch(device, () => { requestedZoom.value = null; });
watch([selected, preview], () => { void scrollToSelection(); });
onMounted(() => {
  document.addEventListener('keydown', keys);
  for (const query of [desktopInspector, desktopLibrary, desktopTools]) query.addEventListener('change', responsive);
  observer = new ResizeObserver(entries => { stageWidth.value = entries[0].contentRect.width; });
  if (viewport.value) observer.observe(viewport.value);
});
onBeforeUnmount(() => {
  emit('cacheDraft', { layout: parseLayout(layout.value), selected: index.value });
  document.removeEventListener('keydown', keys);
  for (const query of [desktopInspector, desktopLibrary, desktopTools]) query.removeEventListener('change', responsive);
  observer?.disconnect();
});
</script>

<template>
  <div class="studio" :class="{ 'studio--preview': preview }">
    <component :is="'style'">{{ artboardCss }}</component>
    <header class="studio-header">
      <div class="studio-header__left">
        <a class="studio-back" href="#componentes" aria-label="Volver al catálogo" title="Volver al catálogo"><IconChevronLeft /><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M3 4h11l3 5 3-5h9v24h-9V16l-4 6-4-6v12H3V4Z" fill="currentColor" /></svg></a>
        <div class="studio-project" :style="{ '--studio-name-width': `${Math.min(26, Math.max(12, (layout.name ?? layoutDefaults.name).length + 3))}ch` }"><BaseTextField :model-value="layout.name ?? layoutDefaults.name" aria-label="Nombre del proyecto" maxlength="80" @update:model-value="rename" /><span class="studio-save-dot" :class="{ 'studio-save-dot--saved': isSaved }" :title="isSaved ? 'Guardado' : 'Sin guardar'" role="img" :aria-label="isSaved ? 'Guardado' : 'Sin guardar'"></span></div>
      </div>
      <div class="studio-header__center">
        <div class="studio-history">
          <Button class="studio-icon-button" size="sm" variant="ghost" aria-label="Deshacer" title="Deshacer" :disabled="!past.length || preview" @click="travel(false)"><template #icon><IconUndo /></template></Button>
          <Button class="studio-icon-button" size="sm" variant="ghost" aria-label="Rehacer" title="Rehacer" :disabled="!future.length || preview" @click="travel(true)"><template #icon><IconRedo /></template></Button>
        </div>
        <Button class="studio-preview-toggle" size="sm" variant="ghost" :pressed="preview" :aria-label="preview ? 'Salir de la vista previa' : 'Vista previa'" :title="preview ? 'Salir de la vista previa' : 'Vista previa'" @click="togglePreview"><template #icon><component :is="preview ? IconEyeOff : IconEye" /></template><span>Vista previa</span></Button>
      </div>
      <div class="studio-header__right">
        <div v-if="!narrowTools" class="studio-tools"><slot name="tools" /></div>
        <Button v-if="!narrowTools" class="studio-icon-button" variant="ghost" size="sm" aria-label="Guardar diseño" title="Guardar diseño" @click="save"><template #icon><IconSave /></template></Button>
        <Button class="studio-icon-button" size="sm" variant="ghost" aria-label="Opciones del proyecto" title="Opciones del proyecto" @click="panel = 'tools'"><template #icon><IconMoreVertical /></template></Button>
        <Button class="studio-export-trigger" variant="primary" size="sm" aria-label="Exportar diseño" title="Exportar diseño" @click="exporting = true"><template #icon><IconCode /></template><span>Exportar</span></Button>
      </div>
    </header>

    <div class="studio-workspace">
      <aside v-if="!narrowLibrary" class="studio-sidebar studio-sidebar--left" aria-label="Biblioteca de bloques">
        <StudioLibrary v-model="libraryTab" v-model:query="libraryQuery" :blocks="layout.blocks" :ids="ids" :selected="selected" :insertion="dropArea === 'layers' ? dropIndex : null" @insert="add" @select="selectLayer" @drag-insert="(event, id) => startDrag(event, { id })" @drag-block="(event, index) => startDrag(event, { index })" @drag-over="(event, at) => hoverDrop(event, at, 'layers')" @drop="dropAt" @end-drag="endDrag" @move="(at, offset) => move(at, at + offset)" />
      </aside>
      <section class="studio-stage" aria-label="Lienzo de diseño">
        <div class="studio-stage__top">
          <div class="studio-viewbar">
            <div class="studio-devices" role="group" aria-label="Dispositivo">
              <Button v-for="item in devices" :key="item.id" class="studio-icon-button" variant="ghost" size="sm" :pressed="device === item.id" :aria-label="item.label" :title="item.label" @click="device = item.id"><template #icon><component :is="item.icon" /></template></Button>
            </div>
            <span class="studio-width">{{ boardWidth }} px</span>
            <div class="studio-zoom" role="group" aria-label="Zoom">
              <Button class="studio-icon-button" variant="ghost" size="sm" aria-label="Alejar" title="Alejar" @click="adjustment(-.1)"><template #icon><IconMinus /></template></Button>
              <output>{{ Math.round(zoom * 100) }}%</output>
              <Button class="studio-icon-button" variant="ghost" size="sm" aria-label="Acercar" title="Acercar" @click="adjustment(.1)"><template #icon><IconPlus /></template></Button>
              <Button class="studio-icon-button" variant="ghost" size="sm" aria-label="Ajustar al lienzo" title="Ajustar al lienzo" @click="requestedZoom = null"><template #icon><IconResize /></template></Button>
            </div>
            <Button v-if="narrowInspector && !narrowLibrary && !preview" class="studio-icon-button" variant="ghost" size="sm" aria-label="Abrir propiedades" title="Abrir propiedades" @click="panel = 'properties'"><template #icon><IconSliders /></template></Button>
          </div>
        </div>
        <div ref="viewport" class="studio-viewport">
          <div class="studio-board-position" :style="{ '--board-zoom': zoom, '--board-viewport': `${boardWidth * zoom}px` }">
            <div class="artboard studio-artboard" :data-selection-label="layout.gap >= 14" :style="{ ...artboardVariables(layout), '--art-width': `${boardWidth}px` }" @dragover="hoverDrop($event, null, 'canvas')" @drop.prevent="drop(layout.blocks.length)">
              <div v-for="(item, at) in layout.blocks" :key="ids[at]" class="artboard-block" :data-block-key="ids[at]" :class="[`artboard-block--${item.align ?? 'left'}`, { 'studio-edit-block': !preview, 'studio-edit-block--selected': !preview && selected === ids[at], 'studio-drop-before': dropArea === 'canvas' && dropIndex === at, 'studio-drop-after': dropArea === 'canvas' && dropIndex === layout.blocks.length && at === layout.blocks.length - 1 }]" :style="{ '--art-span': Math.min(item.span, layout.columns) }" @dragover.stop="hoverDrop($event, at, 'canvas')" @drop.prevent.stop="dropAt($event, at)">
                <div :inert="!preview"><StudioBlock :block="item" /></div>
                <button v-if="!preview" class="studio-hit" type="button" :aria-label="`Seleccionar ${blockName(item).slice(0, 100)}`" :aria-pressed="selected === ids[at]" draggable="true" @click="select(ids[at])" @dragstart="startDrag($event, { index: at })" @dragend="endDrag"></button>
                <span v-if="!preview && selected === ids[at]" class="studio-selection-tag" aria-hidden="true">{{ definitionFor(item.id).label }}</span>
                <i v-if="!preview && selected === ids[at]" class="studio-selection-corners" aria-hidden="true"><b></b><b></b><b></b><b></b></i>
              </div>
              <div v-if="!layout.blocks.length" class="studio-empty" :class="{ 'studio-empty--drop': dropArea === 'canvas' }">
                <IconGrid :size="24" /><strong>Lienzo en blanco</strong><p v-if="!preview">Añade un bloque para comenzar.</p>
                <Button v-if="!preview" size="sm" @click="narrowLibrary ? showLibrary('insert') : add('Heading')"><template #icon><IconPlus /></template>{{ narrowLibrary ? 'Insertar bloque' : 'Añadir título' }}</Button>
              </div>
            </div>
          </div>
        </div>
        <footer class="studio-stage__footer" :class="{ 'studio-stage__footer--notice': status }"><span>Lienzo · {{ layout.blocks.length }} {{ layout.blocks.length === 1 ? 'bloque' : 'bloques' }}</span><span role="status">{{ status }}</span></footer>
      </section>
      <aside v-if="!narrowInspector" class="studio-sidebar studio-sidebar--right" aria-label="Inspector de diseño">
        <StudioInspector v-model="inspectorTab" :block="block" :layout="layout" :index="index" @block="changeBlock" @prop="changeProp" @layout="changeLayout" @move="move(index, index + $event)" @duplicate="duplicate" @remove="remove" />
      </aside>
    </div>
    <nav v-if="narrowLibrary" class="studio-bottom" aria-label="Paneles del constructor">
      <Button variant="ghost" @click="showLibrary('insert')"><template #icon><IconPlus /></template>Insertar</Button>
      <Button variant="ghost" @click="showLibrary('layers')"><template #icon><IconLayers /></template>Capas</Button>
      <Button variant="ghost" @click="panel = 'properties'"><template #icon><IconSliders /></template>Propiedades</Button>
    </nav>

    <Drawer v-if="narrowLibrary" v-model="libraryOpen" title="Biblioteca de bloques" side="left" class="studio-drawer"><StudioLibrary v-if="libraryOpen" v-model="libraryTab" v-model:query="libraryQuery" :blocks="layout.blocks" :ids="ids" :selected="selected" :insertion="dropArea === 'layers' ? dropIndex : null" @insert="add" @select="selectLayer" @drag-insert="(event, id) => startDrag(event, { id })" @drag-block="(event, index) => startDrag(event, { index })" @drag-over="(event, at) => hoverDrop(event, at, 'layers')" @drop="dropAt" @end-drag="endDrag" @move="(at, offset) => move(at, at + offset)" /></Drawer>
    <Drawer v-if="narrowInspector" v-model="propsOpen" title="Inspector de diseño" class="studio-drawer"><StudioInspector v-if="propsOpen" v-model="inspectorTab" :block="block" :layout="layout" :index="index" @block="changeBlock" @prop="changeProp" @layout="changeLayout" @move="move(index, index + $event)" @duplicate="duplicate" @remove="remove" /></Drawer>
    <Drawer v-model="toolsOpen" title="Opciones del proyecto" class="studio-drawer studio-drawer--tools">
      <div class="studio-tool-list">
        <div v-if="narrowTools" class="studio-tools" @click="handleToolClick"><slot name="tools" /></div>
        <Button @click="save"><template #icon><IconSave /></template>Guardar diseño</Button>
        <Button @click="load"><template #icon><IconFolder /></template>Cargar diseño guardado</Button>
        <Button :disabled="preview" @click="startBlank"><template #icon><IconFile /></template>Empezar en blanco</Button>
        <p role="status" class="studio-muted">{{ status }}</p>
      </div>
    </Drawer>
    <StudioExport v-model="exporting" :layout="layout" :appearance="appearance" :theme="theme" @import="importLayout" />
  </div>
</template>
