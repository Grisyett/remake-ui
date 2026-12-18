<script setup lang="ts">
import { computed } from 'vue';
import { Button } from '../../src';
import BaseTextField from '@catalog-ui/text-field/BaseTextField.vue';
import BaseSpinBox from '@catalog-ui/spin-box/BaseSpinBox.vue';
import IconAlignLeft from '../../packages/icons/icons/IconAlignLeft.vue';
import IconAlignCenterX from '../../packages/icons/icons/IconAlignCenterX.vue';
import IconAlignRight from '../../packages/icons/icons/IconAlignRight.vue';
import IconChevronUp from '../../packages/icons/icons/IconChevronUp.vue';
import IconChevronDown from '../../packages/icons/icons/IconChevronDown.vue';
import IconCopy from '../../packages/icons/icons/IconCopy.vue';
import IconTrash from '../../packages/icons/icons/IconTrash.vue';
import IconSliders from '../../packages/icons/icons/IconSliders.vue';
import IconGrid from '../../packages/icons/icons/IconGrid.vue';
import PreviewProperties from '../PreviewProperties.vue';
import { definitionFor, layoutDefaults, resolveBlock, type Block, type BlockId, type Layout } from '../builder';
import { controlsFor, type PropValue } from '../previewProps';
import { blockIcons } from './icons';

const props = defineProps<{ block?: Block; layout: Layout; index: number }>();
const tab = defineModel<'block' | 'canvas'>({ required: true });
const emit = defineEmits<{
  block: [patch: Partial<Block>, group?: string]; prop: [key: string, value: PropValue];
  layout: [key: 'columns' | 'gap' | 'padding' | 'width', value: number]; move: [offset: number];
  duplicate: []; remove: [];
}>();
const resolved = computed(() => props.block && resolveBlock(props.block));
const definition = computed(() => props.block && definitionFor(props.block.id));
const displayValues = computed(() => {
  if (!props.block || !resolved.value) return {};
  return Object.fromEntries(controlsFor(props.block.id).filter(control => control.key in resolved.value!.props).map(control => [control.key, resolved.value!.props[control.key]]));
});
const alignments = [{ id: 'left', label: 'builder.inspector.alignLeft', icon: IconAlignLeft }, { id: 'center', label: 'builder.inspector.alignCenter', icon: IconAlignCenterX }, { id: 'right', label: 'builder.inspector.alignRight', icon: IconAlignRight }] as const;
const canvasControls = [
  { key: 'columns', label: 'builder.inspector.fields.columns', min: 1, max: 3 }, { key: 'gap', label: 'builder.inspector.fields.gap', min: 0, max: 48 },
  { key: 'padding', label: 'builder.inspector.fields.padding', min: 0, max: 64 }, { key: 'width', label: 'builder.inspector.fields.width', min: 280, max: 1200 },
] as const;
function setText(value: string) {
  if (props.block) emit('block', { props: { ...props.block.props, text: value.slice(0, 2000) } }, 'text');
}
</script>

<template>
  <div class="studio-inspector">
    <div class="studio-tabs" role="group" :aria-label="$t('builder.inspector.label')">
      <Button variant="ghost" :pressed="tab === 'block'" @click="tab = 'block'"><template #icon><IconSliders /></template>{{ $t('builder.inspector.properties') }}</Button>
      <Button variant="ghost" :pressed="tab === 'canvas'" @click="tab = 'canvas'"><template #icon><IconGrid /></template>{{ $t('builder.inspector.canvasTab') }}</Button>
    </div>
    <div v-if="tab === 'block' && block && resolved" class="studio-inspector__body">
      <div class="studio-selection"><span class="studio-selection__icon"><component :is="blockIcons[block.id as BlockId]" :size="20" /></span><div><strong>{{ $t('builder.blocks.' + block.id) }}</strong><small>{{ $t('builder.inspector.blockOf', { index: index + 1, total: layout.blocks.length }) }}</small></div></div>
      <section v-if="resolved.content !== undefined || resolved.caption !== undefined || block.id === 'Heading' || block.id === 'Text'" class="studio-prop-section">
        <h3>{{ $t('builder.inspector.content') }}</h3>
        <label v-if="block.id === 'Heading' || block.id === 'Text'" class="studio-field"><span>{{ $t('builder.inspector.text') }}</span><BaseTextField :model-value="String(block.props.text)" maxlength="2000" :aria-label="$t('builder.inspector.text')" @update:model-value="setText" /></label>
        <label v-if="resolved.caption !== undefined" class="studio-field"><span>{{ $t('builder.inspector.caption') }}</span><BaseTextField :model-value="resolved.caption" maxlength="2000" :aria-label="$t('builder.inspector.caption')" @update:model-value="emit('block', { caption: $event.slice(0, 2000) }, 'caption')" /></label>
        <label v-if="resolved.content !== undefined" class="studio-field"><span>{{ $t('builder.inspector.text') }}</span><BaseTextField :model-value="resolved.content" maxlength="2000" :aria-label="$t('builder.inspector.blockText')" @update:model-value="emit('block', { content: $event.slice(0, 2000) }, 'content')" /></label>
      </section>
      <section v-if="controlsFor(block.id).length" class="studio-prop-section">
        <h3>{{ $t('builder.inspector.appearance') }}</h3>
        <PreviewProperties :id="block.id" :values="displayValues" :defaults="definition?.props" compact @update="(key, value) => emit('prop', key, value)" />
      </section>
      <section class="studio-prop-section">
        <h3>{{ $t('builder.inspector.distribution') }}</h3>
        <div class="studio-inline-field"><span>{{ $t('builder.inspector.width') }}</span><div class="studio-segments" role="group" :aria-label="$t('builder.inspector.blockWidth')"><Button v-for="span in layout.columns" :key="span" size="sm" variant="ghost" :aria-label="$t(span === 1 ? 'builder.inspector.columnOne' : 'builder.inspector.columnsMany', { count: span })" :pressed="Math.min(block.span, layout.columns) === span" @click="emit('block', { span })">{{ span }}</Button></div></div>
        <div class="studio-inline-field"><span>{{ $t('builder.inspector.alignment') }}</span><div class="studio-segments" role="group" :aria-label="$t('builder.inspector.alignment')"><Button v-for="align in alignments" :key="align.id" class="studio-icon-button" size="sm" variant="ghost" :aria-label="$t(align.label)" :title="$t(align.label)" :pressed="(block.align ?? 'left') === align.id" @click="emit('block', { align: align.id })"><template #icon><component :is="align.icon" /></template></Button></div></div>
      </section>
      <div class="studio-block-actions">
        <Button class="studio-icon-button" variant="ghost" size="sm" :aria-label="$t('builder.inspector.moveUp')" :title="$t('builder.inspector.moveUp')" :disabled="index <= 0" @click="emit('move', -1)"><template #icon><IconChevronUp /></template></Button>
        <Button class="studio-icon-button" variant="ghost" size="sm" :aria-label="$t('builder.inspector.moveDown')" :title="$t('builder.inspector.moveDown')" :disabled="index >= layout.blocks.length - 1" @click="emit('move', 1)"><template #icon><IconChevronDown /></template></Button>
        <Button class="studio-icon-button" variant="ghost" size="sm" :aria-label="$t('builder.inspector.duplicate')" :title="$t('builder.inspector.duplicate')" :disabled="layout.blocks.length >= 40" @click="emit('duplicate')"><template #icon><IconCopy /></template></Button>
        <Button class="studio-icon-button studio-delete" variant="ghost" size="sm" :aria-label="$t('builder.inspector.deleteBlock')" :title="$t('builder.inspector.deleteBlock')" @click="emit('remove')"><template #icon><IconTrash /></template></Button>
      </div>
    </div>
    <div v-else-if="tab === 'canvas'" class="studio-inspector__body">
      <div class="studio-selection"><span class="studio-selection__icon"><IconGrid :size="20" /></span><div><strong>{{ $t('builder.inspector.workbench') }}</strong><small>{{ $t('builder.inspector.designSettings') }}</small></div></div>
      <section class="studio-prop-section">
        <h3>{{ $t('builder.inspector.geometry') }}</h3>
        <div v-for="field in canvasControls" :key="field.key" class="studio-inline-field"><span>{{ $t(field.label) }}</span><BaseSpinBox :aria-label="$t(field.label)" :model-value="layout[field.key] ?? (field.key === 'width' ? layoutDefaults.width : layoutDefaults.padding)" :min="field.min" :max="field.max" @update:model-value="emit('layout', field.key, $event)" /></div>
      </section>
    </div>
    <p v-else class="studio-muted studio-inspector__empty">{{ $t('builder.inspector.empty') }}</p>
  </div>
</template>
