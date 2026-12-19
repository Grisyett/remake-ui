<script setup lang="ts">
import { computed, shallowRef, watch } from 'vue';
import { useUiLocale } from '../../locale';
import BaseIconButton from '../button/BaseIconButton.vue';
import IconColumns from '../../../../packages/icons/icons/IconColumns.vue';
import IconCollapseAll from '../../../../packages/icons/icons/IconCollapseAll.vue';
import IconExpandAll from '../../../../packages/icons/icons/IconExpandAll.vue';
import IconRows from '../../../../packages/icons/icons/IconRows.vue';
import { diffJson } from './json-diff';
import { visibleDiffRows } from './json-diff-view';
import JsonDiffRows from './JsonDiffRows.vue';
import { DEFAULT_MAX_LINES } from './json-tokens';

const props = withDefaults(
  defineProps<{
    /** The older version. `undefined` means the document did not exist. */
    before?: unknown;
    /** The newer version. `undefined` means the document no longer exists. */
    after?: unknown;
    /** Heading of the old column in side-by-side layout. */
    beforeLabel?: string;
    afterLabel?: string;
    /** Accessible name of the scrollable region. */
    label?: string;
    /** Show the unified / side-by-side switch. */
    switchable?: boolean;
    /** Unchanged lines kept around each change before a run is folded. */
    context?: number;
    maxHeight?: string | number;
    /** Lines kept per side before the diff covers only the start of the documents. */
    maxLines?: number;
    /** Character budget per document. */
    maxChars?: number;
    /** Longest individual token to display before clipping it. */
    maxLineChars?: number;
    /** Edit distance limit before the differing block is treated as a replacement. */
    maxEdits?: number;
    /** Compare objects with their keys sorted, so reordering is not a change. */
    sortKeys?: boolean;
  }>(),
  { before: undefined, after: undefined, beforeLabel: undefined, afterLabel: undefined, label: undefined, context: 3, maxHeight: undefined, maxLines: DEFAULT_MAX_LINES },
);

const layout = defineModel<'unified' | 'side-by-side'>('layout', { default: 'unified' });
const { t } = useUiLocale();

const diff = computed(() => diffJson(props.before, props.after, {
  maxLines: props.maxLines,
  maxChars: props.maxChars,
  maxLineChars: props.maxLineChars,
  maxEdits: props.maxEdits,
  sortKeys: props.sortKeys,
}));
const summary = computed(() => {
  const { truncated, identical, stats } = diff.value;
  if (truncated) return t('jsonView.truncated');
  if (identical) return t('jsonView.noChanges');
  return t('jsonView.stats', { ...stats });
});
const unfolded = shallowRef<ReadonlySet<number>>(new Set());
watch([diff, () => props.context], collapseAll);

const items = computed(() => visibleDiffRows(diff.value.rows, props.context, unfolded.value));
const hasFolds = computed(() => items.value.some(item => item.type === 'fold'));

const maxHeightStyle = computed(() => (props.maxHeight === undefined ? undefined : { '--base-json-max-height': typeof props.maxHeight === 'number' ? `${props.maxHeight}px` : props.maxHeight }));
const digits = computed(() => {
  let most = 1;
  for (const row of diff.value.rows) most = Math.max(most, row.oldNumber ?? 0, row.newNumber ?? 0);
  return String(most).length;
});

function unfold(start: number): void {
  const next = new Set(unfolded.value);
  next.add(start);
  unfolded.value = next;
}

function expandAll(): void {
  const next = new Set(unfolded.value);
  for (const item of items.value) if (item.type === 'fold') next.add(item.key);
  unfolded.value = next;
}

function collapseAll(): void {
  unfolded.value = new Set();
}

</script>

<template>
  <div class="base-json-diff">
    <div class="base-json-diff__toolbar">
      <span
        class="base-json-diff__stats"
        role="status"
      >{{ summary }}</span>
      <template v-if="hasFolds || unfolded.size">
        <BaseIconButton
          :label="t('jsonView.expandAll')"
          size="sm"
          :disabled="!hasFolds"
          @click="expandAll"
        >
          <IconExpandAll />
        </BaseIconButton>
        <BaseIconButton
          :label="t('jsonView.collapseAll')"
          size="sm"
          :disabled="!unfolded.size"
          @click="collapseAll"
        >
          <IconCollapseAll />
        </BaseIconButton>
      </template>
      <template v-if="switchable">
        <BaseIconButton
          :label="t('jsonView.unified')"
          size="sm"
          :pressed="layout === 'unified'"
          @click="layout = 'unified'"
        >
          <IconRows />
        </BaseIconButton>
        <BaseIconButton
          :label="t('jsonView.sideBySide')"
          size="sm"
          :pressed="layout === 'side-by-side'"
          @click="layout = 'side-by-side'"
        >
          <IconColumns />
        </BaseIconButton>
      </template>
    </div>
    <div
      class="base-json-diff__scroll"
      role="region"
      tabindex="0"
      :aria-label="label ?? t('jsonView.diffRegion')"
      :style="[maxHeightStyle, { '--json-digits': digits }]"
    >
      <div
        v-if="layout === 'side-by-side'"
        class="base-json-diff__heads"
      >
        <span>{{ beforeLabel ?? t('jsonView.before') }}</span>
        <span>{{ afterLabel ?? t('jsonView.after') }}</span>
      </div>
      <JsonDiffRows
        :items="items"
        :layout="layout"
        @unfold="unfold"
      />
    </div>
  </div>
</template>
