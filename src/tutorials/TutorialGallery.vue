<script setup lang="ts">
import { computed, nextTick, ref } from 'vue';
import AdaptiveHeader from '../../packages/adaptive-header/AdaptiveHeader.vue';
import IconChevronLeft from '../../packages/icons/icons/IconChevronLeft.vue';
import Button from '../Button.vue';
import ComboBox from '../fields/ComboBox.vue';
import SearchInput from '../SearchInput.vue';
import EmptyState from '../EmptyState.vue';
import TutorialCard from './TutorialCard.vue';
import TutorialDetail from './TutorialDetail.vue';
import { filterTutorials, type TutorialCategory, type TutorialEntry, type TutorialLabels, type TutorialSort } from './types';

const props = defineProps<{
  categories: readonly TutorialCategory[];
  entries: readonly TutorialEntry[];
  labels: TutorialLabels;
  locale?: string;
  readOnly?: boolean;
}>();
defineEmits<{ launch: [entry: TutorialEntry] }>();
const query = defineModel<string>('query', { default: '' });
const category = defineModel<string>('category', { default: '' });
const selected = defineModel<string>('selected', { default: '' });
const sort = defineModel<TutorialSort>('sort', { default: 'recommended' });
const step = defineModel<number>('step', { default: 0 });
const heading = ref<HTMLElement>();
const grid = ref<HTMLElement>();
const groups = computed(() => {
  const counts = new Map<string, number>();
  for (const { category } of props.entries) counts.set(category, (counts.get(category) ?? 0) + 1);
  return props.categories.map(group => ({ ...group, count: counts.get(group.id) ?? 0 }))
    .filter(group => group.count);
});
const byId = computed(() => new Map(groups.value.map(group => [group.id, group])));
const active = computed(() => byId.value.get(category.value));
const detail = computed(() => props.entries.find(item => item.id === selected.value));
const filtered = computed(() => !!active.value || !!query.value.trim() || sort.value !== 'recommended');
// If category metadata is incomplete, the flat list keeps every tutorial reachable.
const home = computed(() => !filtered.value && groups.value.length > 0 &&
  props.entries.every(item => byId.value.has(item.category)));
const results = computed(() => filterTutorials(props.entries, props.categories, active.value?.id ?? '', query.value, sort.value, props.locale));
const filters = computed(() => [{ value: '', label: props.labels.all },
  ...groups.value.map(group => ({ value: group.id, label: group.label }))]);
const sorts = computed(() => (['recommended', 'alphabetical', 'shortest'] as const)
  .map(value => ({ value, label: props.labels[value] })));

async function visit(id: string) {
  if (home.value) category.value = id;
  else {
    step.value = 0;
    selected.value = id;
  }
  await nextTick();
  heading.value?.focus();
}
async function back() {
  const id = detail.value?.id ?? active.value?.id;
  if (detail.value) selected.value = '';
  else {
    query.value = category.value = '';
    sort.value = 'recommended';
  }
  await nextTick();
  const origin = Array.from(grid.value?.querySelectorAll<HTMLElement>('[data-tutorial-id]') ?? [])
    .find(item => item.dataset.tutorialId === id);
  (origin ?? heading.value)?.focus();
}
</script>

<template>
  <section class="rm-tutorials" :aria-label="labels.title">
    <div class="rm-tutorials__heading">
      <Button v-if="detail || filtered" variant="ghost" :aria-label="labels.back" :title="labels.back" @click="back">
        <template #icon><IconChevronLeft /></template>
      </Button>
      <h2 ref="heading" tabindex="-1">{{ detail?.title ?? active?.label ?? labels.title }}</h2>
      <span v-if="!detail" role="status">{{ labels.guides(results.length) }}</span>
    </div>
    <TutorialDetail v-if="detail" :key="detail.id" v-model:step="step" :entry="detail" :labels="labels" :read-only="readOnly" @launch="$emit('launch', $event)">
      <template v-if="$slots.preview" #preview="slot"><slot name="preview" v-bind="slot" /></template>
      <template v-if="$slots.actions" #actions="slot"><slot name="actions" v-bind="slot" /></template>
    </TutorialDetail>
    <template v-else>
      <AdaptiveHeader class="rm-tutorials__toolbar" groups=".rm-search, .rm-tutorials__filters">
        <SearchInput v-model="query" :label="labels.search" :placeholder="labels.search" :clear-label="labels.clear" />
        <div class="rm-tutorials__filters">
          <ComboBox v-model="category" :options="filters" :aria-label="labels.category" />
          <ComboBox v-model="sort" :options="sorts" :aria-label="labels.sort" />
        </div>
      </AdaptiveHeader>
      <div ref="grid" class="rm-tutorials__grid">
        <template v-if="home">
          <TutorialCard v-for="group in groups" :key="group.id" :data-tutorial-id="group.id"
            :title="group.label" :icon="group.icon" :color="group.color" :meta="labels.guides(group.count)" @click="visit(group.id)" />
        </template>
        <template v-else>
          <TutorialCard v-for="item in results" :key="item.id" :data-tutorial-id="item.id"
            :title="item.title" :description="item.description" :meta="labels.steps(item.steps.length)"
            :icon="byId.get(item.category)?.icon"
            :color="byId.get(item.category)?.color"
            :status="item.completed ? labels.completed : undefined" @click="visit(item.id)" />
        </template>
      </div>
      <EmptyState v-if="!results.length" :title="labels.empty">
        <Button v-if="query || category" @click="back">{{ labels.reset }}</Button>
      </EmptyState>
    </template>
  </section>
</template>
