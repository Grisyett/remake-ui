<script setup lang="ts">
import { computed, ref } from 'vue';
import { EntityList } from '@remakelive/ui';
import { useUiLocale } from '@remakelive/ui/advanced';

const { localizedText, n } = useUiLocale();
const text = (key: string, fallback: string) => localizedText({ i18key: 'records.' + key, default: fallback });
const additional = ref(0);
const items = computed(() => [
  { id: 'weekly', title: text('weekly', 'Weekly contributors'), subtitle: text('points', 'Total points') },
  { id: 'monthly', title: text('monthly', 'Monthly viewers'), subtitle: text('viewers', 'Unique viewers') },
  ...Array.from({ length: additional.value }, (_, index) => ({
    id: `custom-${index}`, title: text('custom', 'Custom ranking') + ' ' + n(index + 1), subtitle: text('points', 'Total points'),
  })),
]);
const selected = ref('weekly');
function create() {
  selected.value = `custom-${additional.value}`;
  additional.value++;
}
</script>

<template>
  <EntityList style="width:100%" :title="text('rankings', 'Rankings')" :create-label="text('create', 'New ranking')"
    :empty-label="text('noRankings', 'No rankings yet')" :items="items" :selected="selected"
    @select="selected = $event" @create="create" />
</template>
