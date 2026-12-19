<script setup lang="ts">
import { ref } from 'vue';
import { useUiLocale } from '../../locale';
import IconChevronDown from '../../../../packages/icons/icons/IconChevronDown.vue';
import IconChevronRight from '../../../../packages/icons/icons/IconChevronRight.vue';
import type { TreeRow } from './json-tree';

const props = defineProps<{ rows: readonly TreeRow[]; wrap: boolean }>();
const emit = defineEmits<{ toggle: [id: string] }>();
const { t } = useUiLocale();
const tree = ref<HTMLElement>();

function disclosureLabel(row: TreeRow): string {
  const name = row.label ?? t('jsonView.region');
  if (row.open) return name;
  if (row.countUnknown) return `${name} ${t('jsonView.moreItemsUnknown')}`;
  const summary = row.array ? `[${row.count}]` : `{${row.count}}`;
  return `${name} ${summary}`;
}

// Keep native disclosure buttons and Tab/Enter/Space. Arrows jump between visible branches.
function navigate(event: KeyboardEvent, index: number): void {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  const { rows } = props;
  const row = rows[index];
  const { key } = event;
  if ((key === 'ArrowRight' && !row.open) || (key === 'ArrowLeft' && row.open)) {
    event.preventDefault();
    emit('toggle', row.id);
    return;
  }

  if (!['ArrowUp', 'ArrowDown', 'ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(key)) return;
  const step = key === 'ArrowUp' || key === 'ArrowLeft' || key === 'End' ? -1 : 1;
  const start = key === 'Home' ? 0 : key === 'End' ? rows.length - 1 : index + step;
  for (let next = start; next >= 0 && next < rows.length; next += step) {
    const candidate = rows[next];
    if (key === 'ArrowRight' && candidate.depth <= row.depth) return;
    if (!candidate.expandable || (key === 'ArrowLeft' && candidate.depth >= row.depth)) continue;
    event.preventDefault();
    tree.value?.children[next]?.querySelector('button')?.focus();
    return;
  }
}
</script>

<template>
  <div
    ref="tree"
    class="base-json__tree"
    :class="{ 'base-json__tree--wrap': wrap }"
  >
    <div
      v-for="(row, index) in rows"
      :key="row.id"
      class="base-json__row"
      :style="{ '--json-depth': row.depth }"
    >
      <p
        v-if="row.kind === 'more'"
        class="base-json__more"
      >
        {{ row.countUnknown ? t('jsonView.moreItemsUnknown') : t('jsonView.moreItems', { count: row.count }) }}
      </p>
      <button
        v-else-if="row.expandable"
        class="base-json__toggle"
        type="button"
        :aria-expanded="row.open"
        :aria-label="disclosureLabel(row)"
        @keydown="navigate($event, index)"
        @click="emit('toggle', row.id)"
      >
        <IconChevronDown
          v-if="row.open"
          class="base-json__chevron"
        />
        <IconChevronRight
          v-else
          class="base-json__chevron"
        />
        <span
          v-if="row.label !== null"
          :class="row.labelKind === 'key' ? 'json-token--key' : 'base-json__index'"
        >{{ row.label }}</span>
        <span
          v-if="row.label !== null"
          class="json-token--punct"
        >: </span>
        <span
          v-for="(token, at) in row.tokens"
          :key="at"
          :class="`json-token--${token.kind}`"
        >{{ token.text }}</span>
      </button>
      <span
        v-else
        class="base-json__leaf"
      >
        <span
          v-if="row.label !== null"
          :class="row.labelKind === 'key' ? 'json-token--key' : 'base-json__index'"
        >{{ row.label }}</span>
        <span
          v-if="row.label !== null"
          class="json-token--punct"
        >: </span>
        <span
          v-for="(token, at) in row.tokens"
          :key="at"
          :class="`json-token--${token.kind}`"
        >{{ token.text }}</span>
      </span>
    </div>
  </div>
</template>
