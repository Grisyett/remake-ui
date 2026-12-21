<script setup lang="ts">
import { computed, ref } from 'vue';
import { AdaptiveHeader, Button, SearchInput } from '@remakelive/ui';
import { IconArchive, IconFolder, IconPlus, IconUsers } from '@remakelive/ui/icons';
import { useUiLocale } from '@remakelive/ui/advanced';

const { localizedText } = useUiLocale();
function text(key: string, fallback: string) {
  return localizedText({ i18key: 'headerLab.' + key, default: fallback });
}
const icons = [IconFolder, IconUsers, IconArchive];
const tabs = computed(() => [text('projects', 'Projects'), text('shared', 'Shared'), text('archive', 'Archive')]);
const active = ref(0);
const query = ref('');
const added = ref([0, 0, 0]);
const items = computed(() => [
  [text('sampleA', 'North studio'), text('sampleB', 'Live music')],
  [text('sampleC', 'Audio channel')],
  [text('sampleD', 'Pilot show')],
]);
const results = computed(() => {
  const index = active.value;
  const created = Array.from({ length: added.value[index] }, (_, i) => text('project', 'Project') + ' ' + (i + 1));
  return [...items.value[index], ...created].filter(name =>
    name.toLocaleLowerCase().includes(query.value.trim().toLocaleLowerCase()),
  );
});
function create() {
  added.value[active.value]++;
  query.value = '';
}
</script>

<template>
  <div style="width: 100%; min-width: 0; display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--space-4)">
    <AdaptiveHeader>
      <template #leading>
        <Button v-for="(tab, i) in tabs" :key="tab" size="sm" :variant="active === i ? 'primary' : 'default'"
          :pressed="active === i" :title="tab" @click="active = i">
          <template #icon><component :is="icons[i]" /></template>
          <span :data-header-label="active === i ? undefined : ''">{{ tab }}</span>
        </Button>
      </template>
      <SearchInput v-model="query" :label="text('search', 'Search projects')" :clear-label="text('clear', 'Clear search')" :placeholder="text('find', 'Search')" />
      <template #actions>
        <Button variant="primary" size="sm" :aria-label="text('create', 'New project')" @click="create">
          <template #icon><IconPlus /></template>
          <span data-header-caption>{{ text('create', 'New project') }}</span>
        </Button>
      </template>
    </AdaptiveHeader>
    <div aria-live="polite">{{ results.join(' · ') || text('empty', 'No results') }}</div>
  </div>
</template>
