<script setup lang="ts" generic="T extends string | number">
import { computed, nextTick, onMounted, onBeforeUnmount, ref, watch } from 'vue';
import BaseSegmented from '../advanced/ui/segmented/BaseSegmented.vue';
import ComboBox from '../fields/ComboBox.vue';
import type { ControlSize, SelectOption } from '../fields/types';

const props = withDefaults(defineProps<{
  options: readonly SelectOption<T>[];
  size?: ControlSize;
  disabled?: boolean;
  /** Set explicitly when a containing adaptive layout controls the presentation. */
  compact?: boolean;
  ariaLabel?: string;
  pickerClass?: string;
  popupClass?: string;
  placeholder?: string;
}>(), { compact: undefined, size: 'md' });
const model = defineModel<T>({ required: true });
const root = ref<HTMLElement | null>(null);
const picker = ref<{ focus: () => void } | null>(null);
const measuredCompact = ref(false);
const isCompact = computed(() => props.compact ?? measuredCompact.value);

function selectFromPicker(value: T | undefined): void {
  if (value !== undefined) model.value = value;
}

function measure(): void {
  const element = root.value;
  if (!element || props.compact !== undefined) return;
  const row = element.querySelector<HTMLElement>('.base-segmented');
  if (!row || !element.clientWidth) return;
  measuredCompact.value = row.getBoundingClientRect().width > element.clientWidth + 0.5;
}

let observer: ResizeObserver | undefined;
onMounted(() => {
  measure();
  if (typeof ResizeObserver === 'undefined' || !root.value) return;
  observer = new ResizeObserver(measure);
  observer.observe(root.value);
  const row = root.value.querySelector('.base-segmented');
  if (row) observer.observe(row);
});
onBeforeUnmount(() => observer?.disconnect());
watch(() => props.compact, () => void nextTick(measure));

watch(isCompact, async (compact) => {
  const element = root.value;
  const active = element?.ownerDocument.activeElement;
  if (!element || !active || !element.contains(active)) return;
  if (!(compact ? active.closest('.base-segmented') : active.closest('.base-combo-box'))) return;
  await nextTick();
  if (compact !== isCompact.value || props.disabled) return;
  if (compact) picker.value?.focus();
  else {
    const selected = element.querySelector<HTMLElement>('[role="radio"][tabindex="0"]:not(:disabled)');
    (selected ?? element.querySelector<HTMLElement>('[role="radio"]:not(:disabled)'))?.focus();
  }
});
</script>

<template>
  <div ref="root" class="rm-adaptive-segmented" :data-mode="isCompact ? 'compact' : 'full'"
    :data-sizing="compact === undefined ? 'auto' : 'controlled'">
    <BaseSegmented v-model="model" :options="options" :size="size" :disabled="disabled"
      :aria-label="ariaLabel" :inert="isCompact || undefined" />
    <ComboBox ref="picker" :model-value="model" @update:model-value="selectFromPicker"
      :options="options" :size="size"
      :disabled="disabled || !isCompact" :aria-label="ariaLabel" :class="pickerClass"
      :popup-class="popupClass" :placeholder="placeholder" />
  </div>
</template>
