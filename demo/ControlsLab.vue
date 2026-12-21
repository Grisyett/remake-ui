<script setup lang="ts">
import { ref } from 'vue';
import { Accordion, Checkbox, Progress, Radio, Switch, TreeView } from '../src';
import { Segmented } from '../src/advanced';

const alerts = ref(true);
const sound = ref(false);
const position = ref('top');
const range = ref('day');
const goal = ref(40);
const ranges = [{ value: 'day', label: 'Day' }, { value: 'week', label: 'Week' }, { value: 'month', label: 'This month' }];
const faq = [
  { id: 'when', label: 'When do alerts play?', content: 'Alerts play in the order they arrive, one at a time.' },
  { id: 'where', label: 'Where do they appear?', content: 'They appear on the overlay you add to your scene.' },
];
const tree = [{ id: 'gifts', label: 'Gifts', children: [{ id: 'rose', label: 'Rose' }, { id: 'galaxy', label: 'Galaxy' }] }];
</script>

<template>
  <section class="controls-lab" aria-labelledby="controls-lab-title">
    <h2 id="controls-lab-title">Controls</h2>
    <div class="controls-lab__grid">
      <div>
        <Checkbox v-model="alerts">Show gift alerts</Checkbox>
        <Switch v-model="sound">Play a sound</Switch>
        <Radio v-model="position" name="alert-position" value="top">Top of the screen</Radio>
        <Radio v-model="position" name="alert-position" value="bottom">Bottom of the screen</Radio>
      </div>
      <div>
        <Segmented v-model="range" :options="ranges" aria-label="Goal period" />
        <Progress label="Gift goal" :value="goal" />
        <Switch :model-value="goal === 80" @update:model-value="goal = $event ? 80 : 40">Double the goal progress</Switch>
      </div>
      <Accordion :items="faq" />
      <TreeView :items="tree" />
    </div>
  </section>
</template>

<style scoped>
.controls-lab { margin-block: var(--space-6); }
.controls-lab h2 { margin: 0 0 var(--space-4); font-size: var(--font-size-lg); }
.controls-lab__grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 240px), 1fr)); align-items: start; gap: var(--space-6); }
.controls-lab__grid > div:not([class]) { display: grid; justify-items: start; gap: var(--space-3); }
</style>
