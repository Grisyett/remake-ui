<script setup lang="ts">
import { computed } from 'vue';
import TutorialSteps from './TutorialSteps.vue';
import Button from '../Button.vue';
import IconPlay from '../../packages/icons/icons/IconPlay.vue';
import type { TutorialEntry, TutorialLabels } from './types';

const props = defineProps<{ entry: TutorialEntry; labels: Pick<TutorialLabels, 'steps' | 'start' | 'completed'>; readOnly?: boolean }>();
defineEmits<{ launch: [entry: TutorialEntry] }>();
const step = defineModel<number>('step', { default: 0 });
const index = computed(() => Math.max(0, Math.min(props.entry.steps.length - 1, Math.trunc(step.value) || 0)));
</script>

<template>
  <article class="rm-tutorial-detail">
    <p>{{ entry.description }}</p>
    <div class="rm-tutorial-detail__body">
      <TutorialSteps v-if="entry.steps.length" :model-value="index" :steps="entry.steps" :interactive="!!$slots.preview"
        :label="labels.steps(entry.steps.length)" @update:model-value="step = $event" />
      <slot name="preview" :entry="entry" :index="index" :step="entry.steps[index]" />
    </div>
    <p v-if="entry.requirement" role="status">{{ entry.requirement }}</p>
    <footer v-if="entry.completed || $slots.actions || !readOnly">
      <span v-if="entry.completed">{{ labels.completed }}</span>
      <slot name="actions" :entry="entry" :index="index" :step="entry.steps[index]">
        <Button v-if="!readOnly" variant="primary" :disabled="!!entry.requirement" @click="$emit('launch', entry)">
          <template #icon><IconPlay /></template>{{ labels.start }}
        </Button>
      </slot>
    </footer>
  </article>
</template>
