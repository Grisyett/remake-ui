<script setup lang="ts">
import { computed, ref, watchPostEffect } from 'vue';
import { Button, Disclosure, SearchInput } from '../../src';
import IconPlus from '../../packages/icons/icons/IconPlus.vue';
import IconLayers from '../../packages/icons/icons/IconLayers.vue';
import IconGrip from '../../packages/icons/icons/IconGrip.vue';
import { blockName, definitionFor, type Block, type BlockId } from '../builder';
import { blockIcons, groups } from './icons';

const props = defineProps<{ blocks: Block[]; ids: number[]; selected: number | null; insertion: number | null }>();
const tab = defineModel<'insert' | 'layers'>({ required: true });
const query = defineModel<string>('query', { required: true });
const emit = defineEmits<{
  insert: [id: BlockId]; select: [id: number]; dragInsert: [event: DragEvent, id: BlockId]; dragBlock: [event: DragEvent, index: number];
  dragOver: [event: DragEvent, index: number]; drop: [event: DragEvent, index: number]; endDrag: []; move: [index: number, offset: number];
}>();
const layers = ref<HTMLElement | null>(null);
const expanded = ref<Record<string, boolean>>({});
function normalize(text: string) { return text.toLocaleLowerCase('es').normalize('NFD').replace(/\p{M}/gu, '').trim(); }
const normalizedQuery = computed(() => normalize(query.value));
const filtered = computed(() => groups.map(group => ({ ...group, items: group.items.filter(id => normalize(definitionFor(id).label).includes(normalizedQuery.value)) })).filter(group => group.items.length));
watchPostEffect(() => {
  if (tab.value === 'layers' && props.selected !== null) layers.value?.querySelector(`[data-layer-key="${props.selected}"]`)?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
});
function layerKey(event: KeyboardEvent, index: number) {
  if (!event.altKey || !['ArrowUp', 'ArrowDown'].includes(event.key)) return;
  event.preventDefault();
  emit('move', index, event.key === 'ArrowUp' ? -1 : 1);
}
</script>

<template>
  <div class="studio-library">
    <div class="studio-tabs" role="group" aria-label="Biblioteca">
      <Button variant="ghost" :pressed="tab === 'insert'" @click="tab = 'insert'"><template #icon><IconPlus /></template>Insertar</Button>
      <Button variant="ghost" :pressed="tab === 'layers'" @click="tab = 'layers'"><template #icon><IconLayers /></template>Capas</Button>
    </div>
    <div v-if="tab === 'insert'" class="studio-library__body">
      <SearchInput v-model="query" label="Buscar bloques" placeholder="Buscar bloques" clear-label="Borrar búsqueda" />
      <Disclosure v-for="group in filtered" :key="group.label" :title="group.label" :open="Boolean(normalizedQuery) || (expanded[group.label] ?? true)" dense class="studio-group" @update:open="value => { if (!normalizedQuery) expanded[group.label] = value; }">
        <div class="studio-tiles">
          <button v-for="id in group.items" :key="id" class="studio-tile" type="button" :disabled="blocks.length >= 40" :draggable="blocks.length < 40" @click="emit('insert', id)" @dragstart="emit('dragInsert', $event, id)" @dragend="emit('endDrag')">
            <component :is="blockIcons[id]" :size="20" /><span>{{ definitionFor(id).label }}</span>
          </button>
        </div>
      </Disclosure>
      <p v-if="!filtered.length" class="studio-muted">No se encontraron bloques.</p>
    </div>
    <div v-else ref="layers" class="studio-library__body">
      <p class="studio-muted studio-layer-hint">Arrastra o usa Alt + ↑ / ↓ para ordenar.</p>
      <button v-for="(block, index) in blocks" :key="ids[index]" :data-layer-key="ids[index]" class="studio-layer" :class="{ 'studio-drop-before': insertion === index, 'studio-drop-after': insertion === blocks.length && index === blocks.length - 1 }" type="button" draggable="true" :aria-pressed="selected === ids[index]" @click="emit('select', ids[index])" @keydown="layerKey($event, index)" @dragstart="emit('dragBlock', $event, index)" @dragover="emit('dragOver', $event, index)" @drop.prevent.stop="emit('drop', $event, index)" @dragend="emit('endDrag')">
        <component :is="blockIcons[block.id as BlockId]" /><span>{{ blockName(block) }}</span><IconGrip class="studio-layer__grip" />
      </button>
      <p v-if="!blocks.length" class="studio-muted">El lienzo aún no tiene capas.</p>
    </div>
  </div>
</template>
