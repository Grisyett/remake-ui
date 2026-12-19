<script setup lang="ts">
import { computed, nextTick, useTemplateRef } from 'vue';
import { useUiLocale } from '../../locale';
import IconButton from '../button/BaseIconButton.vue';
import JsonView from '../json/BaseJsonView.vue';
import IconChevronLeft from '../../../../packages/icons/icons/IconChevronLeft.vue';
import IconChevronRight from '../../../../packages/icons/icons/IconChevronRight.vue';
import IconClose from '../../../../packages/icons/icons/IconClose.vue';
import IconFilter from '../../../../packages/icons/icons/IconFilter.vue';
import { compactRecord, type JsonInspectorRecord } from './review';

const props = withDefaults(defineProps<{
  records: readonly JsonInspectorRecord[];
  back?: boolean;
  copyable?: boolean;
  maxHeight?: string | number;
  maxLines?: number;
  maxChars?: number;
}>(), { copyable: true, maxHeight: 240, maxLines: 500, maxChars: 200_000 });

const emit = defineEmits<{ navigate: [index: number]; close: []; copy: [text: string] }>();
const index = defineModel<number>('index', { default: 0 });
const compact = defineModel<boolean>('compact', { default: false });
const mode = defineModel<'code' | 'tree'>('mode', { default: 'code' });
const { t, n } = useUiLocale();
const navigation = useTemplateRef('navigation');
const current = computed(() => {
  const requested = Number.isFinite(index.value) ? Math.trunc(index.value) : 0;
  return Math.min(props.records.length - 1, Math.max(0, requested));
});
const record = computed(() => props.records[current.value]);
const data = computed(() => {
  const value = record.value?.value;
  return compact.value ? compactRecord(value) : { value, skipped: false };
});

function navigate(next: number): void {
  if (next < 0 || next >= props.records.length || next === current.value) return;
  const focused = document.activeElement;
  index.value = next;
  emit('navigate', next);
  // At the first/last record the pressed button becomes disabled and browsers drop focus.
  if (focused && navigation.value?.contains(focused)) {
    void nextTick(() => {
      if (focused.isConnected && !focused.matches(':disabled')) return;
      if (document.activeElement === focused || document.activeElement === document.body) navigation.value?.focus();
    });
  }
}

function onKeydown(event: KeyboardEvent): void {
  if (props.records.length < 2 || event.defaultPrevented || event.isComposing) return;
  if (event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return;
  const target = {
    ArrowLeft: current.value - 1,
    ArrowRight: current.value + 1,
    Home: 0,
    End: props.records.length - 1,
  };
  if (!Object.hasOwn(target, event.key)) return;
  event.preventDefault();
  navigate(target[event.key as keyof typeof target]);
}
</script>

<template>
  <div class="record-inspector">
    <div
      ref="navigation"
      class="record-inspector__nav"
      role="group"
      :aria-label="t('recordInspector.navigation')"
      :tabindex="records.length > 1 ? 0 : undefined"
      :aria-keyshortcuts="records.length > 1 ? 'ArrowLeft ArrowRight Home End' : undefined"
      @keydown="onKeydown"
    >
      <div class="record-inspector__title" aria-live="polite" aria-atomic="true">
        <strong>{{ record?.label || t('recordInspector.label') }}</strong>
        <small v-if="record?.source">{{ record.source }}</small>
      </div>
      <div class="record-inspector__tools">
        <IconButton
          v-if="record?.value !== undefined"
          :label="t('recordInspector.compact')"
          :pressed="compact"
          size="sm"
          @click="compact = !compact"
        >
          <IconFilter />
        </IconButton>
        <IconButton
          :label="t('recordInspector.previous')"
          size="sm"
          :disabled="current <= 0"
          @click="navigate(current - 1)"
        >
          <IconChevronLeft />
        </IconButton>
        <span class="record-inspector__position" role="status">{{ n(current + 1) }} / {{ n(records.length) }}</span>
        <IconButton
          :label="t('recordInspector.next')"
          size="sm"
          :disabled="current >= records.length - 1"
          @click="navigate(current + 1)"
        >
          <IconChevronRight />
        </IconButton>
        <IconButton :label="t(back ? 'recordInspector.back' : 'recordInspector.close')" size="sm" @click="emit('close')">
          <IconChevronLeft v-if="back" />
          <IconClose v-else />
        </IconButton>
      </div>
    </div>
    <p v-if="record?.value === undefined" class="record-inspector__notice" role="status">
      {{ t(record ? 'recordInspector.missing' : 'recordInspector.empty') }}
    </p>
    <template v-else>
      <p v-if="data.skipped" class="record-inspector__notice" role="status">{{ t('recordInspector.full') }}</p>
      <JsonView
        :key="record.id ?? current"
        v-model:mode="mode"
        :value="data.value"
        :label="record.label || t('recordInspector.label')"
        :max-height="maxHeight"
        :max-lines="maxLines"
        :max-chars="maxChars"
        :copyable="copyable"
        line-numbers
        switchable
        @copy="emit('copy', $event)"
      />
    </template>
  </div>
</template>
