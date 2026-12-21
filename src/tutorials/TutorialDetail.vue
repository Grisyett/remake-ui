<script setup lang="ts">
import Button from '../Button.vue';
import IconPlay from '../../packages/icons/icons/IconPlay.vue';
import type { TutorialEntry, TutorialLabels } from './types';

defineProps<{ entry: TutorialEntry; labels: Pick<TutorialLabels, 'steps' | 'start' | 'completed'>; readOnly?: boolean }>();
defineEmits<{ launch: [entry: TutorialEntry] }>();
</script>

<template>
  <article class="rm-tutorial-detail">
    <p>{{ entry.description }}</p>
    <slot name="preview" :entry="entry" />
    <strong>{{ labels.steps(entry.steps.length) }}</strong>
    <ol>
      <li v-for="(step, index) in entry.steps" :key="index">{{ step }}</li>
    </ol>
    <p v-if="entry.requirement" role="status">{{ entry.requirement }}</p>
    <footer>
      <span v-if="entry.completed">{{ labels.completed }}</span>
      <slot name="actions" :entry="entry">
        <Button v-if="!readOnly" variant="primary" :disabled="!!entry.requirement" @click="$emit('launch', entry)">
          <template #icon><IconPlay /></template>{{ labels.start }}
        </Button>
      </slot>
    </footer>
  </article>
</template>
