<script setup lang="ts" generic="T extends string | number">
import { nextTick, onBeforeUnmount, ref, useId, watch } from 'vue';
import AdaptiveSegmented from './AdaptiveSegmented.vue';
import DateRange from '../primitives/DateRange.vue';
import type { SelectOption } from '../fields/types';

const props = withDefaults(defineProps<{
  options: readonly SelectOption<T>[];
  customValue: T;
  ariaLabel: string;
  customLabel: string;
  fromLabel: string;
  toLabel: string;
  compact?: boolean;
  disabled?: boolean;
  pickerClass?: string;
  popupClass?: string;
  triggerClass?: string;
  customClass?: string;
  popoverClass?: string;
}>(), { compact: undefined });

const model = defineModel<T>({ required: true });
const start = defineModel<string>('start', { required: true });
const end = defineModel<string>('end', { required: true });
const open = ref(false);
const root = ref<HTMLElement | null>(null);
const trigger = ref<HTMLButtonElement | null>(null);
const id = useId();

function onOutside(event: MouseEvent): void {
  if (event.target instanceof Node && !root.value?.contains(event.target)) open.value = false;
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key !== 'Escape') return;
  const active = root.value?.ownerDocument.activeElement;
  open.value = false;
  if (active && root.value?.contains(active)) {
    event.preventDefault();
    void nextTick(() => trigger.value?.focus());
  }
}

function detachListeners(): void {
  document.removeEventListener('mousedown', onOutside);
  document.removeEventListener('keydown', onKeydown);
}

watch(open, active => {
  if (active) {
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onKeydown);
  } else detachListeners();
});
onBeforeUnmount(detachListeners);
watch(model, value => { open.value = value === props.customValue && !props.disabled; });
watch(() => props.disabled, disabled => { if (disabled) open.value = false; });
</script>

<template>
  <div ref="root" class="rm-date-range-presets" :data-sizing="compact === undefined ? 'auto' : 'controlled'">
    <AdaptiveSegmented
      v-model="model"
      :compact="compact"
      :options="options"
      :aria-label="ariaLabel"
      :disabled="disabled"
      :picker-class="pickerClass"
      :popup-class="popupClass"
    />
    <div v-if="model === customValue" class="rm-date-range-presets__custom" :class="customClass">
      <button
        ref="trigger"
        type="button"
        class="rm-date-range-presets__trigger"
        :class="triggerClass"
        :aria-expanded="open"
        aria-haspopup="dialog"
        :aria-controls="open ? id : undefined"
        :aria-label="customLabel"
        :aria-description="start && end ? `${start} – ${end}` : undefined"
        :disabled="disabled"
        @click="open = !open"
      >
        <slot name="trigger" :start="start" :end="end">
          {{ start && end ? `${start} – ${end}` : customLabel }}
        </slot>
      </button>
      <div
        v-if="open"
        :id="id"
        class="rm-date-range-presets__popover"
        :class="popoverClass"
        role="dialog"
        :aria-label="customLabel"
      >
        <slot name="dates">
          <DateRange v-model:start="start" v-model:end="end" size="sm" :from-label="fromLabel" :to-label="toLabel" />
        </slot>
      </div>
    </div>
  </div>
</template>
