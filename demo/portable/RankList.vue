<script setup lang="ts">
import { computed, ref } from 'vue';
import { Avatar, RankList } from '@remakelive/ui';
import { useUiLocale } from '@remakelive/ui/advanced';

const { localizedText, n } = useUiLocale();
const text = (key: string, fallback: string) => localizedText({ i18key: 'records.' + key, default: fallback });
const selected = ref('');
const entries = computed(() => [
  { key: 'mira', rank: 1, label: 'Mira', score: n(940) },
  { key: 'nova', rank: 2, label: 'Nova', score: n(630) },
  { key: 'luna', rank: 3, label: 'Luna', score: n(480) },
  { key: 'sky', rank: 4, label: 'Sky', score: n(320) },
]);
</script>

<template>
  <div style="width:100%; min-width:0; display:grid; gap:var(--space-3)">
    <RankList :entries="entries" :caption="text('leaderboard', 'Top contributors')"
      :empty="text('noEntries', 'No entries yet')" @select="selected = $event.label">
      <template #avatar="{ entry }"><Avatar :name="entry.label" :size="24" colorful decorative /></template>
    </RankList>
    <p role="status" style="margin:0; min-height:1.4em">{{ selected ? text('selected', 'Selected') + ': ' + selected : '' }}</p>
  </div>
</template>
