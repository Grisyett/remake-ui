<script setup lang="ts">
import { computed } from 'vue';
import { TutorialDetail } from '@remakelive/ui';
import { useUiLocale } from '@remakelive/ui/advanced';

const { localizedText, n } = useUiLocale();
const text = (key: string, fallback: string) => localizedText({ i18key: 'tutorials.' + key, default: fallback });
const entry = computed(() => ({
  id: 'gift', category: 'automation', title: text('title0', 'Reply to a gift'),
  description: text('summary0', 'Send a thank-you message automatically.'),
  steps: [text('step0_0', 'Create a gift rule.'), text('step0_1', 'Choose the gift that triggers the rule.'), text('step0_2', 'Add a message and test the rule.')],
}));
</script>

<template>
  <strong>{{ entry.title }}</strong>
  <TutorialDetail :entry="entry" read-only :labels="{
    steps: count => n(count) + ' ' + text('steps', 'steps'),
    start: text('start', 'Start tutorial'), completed: text('completed', 'Completed'),
  }" />
</template>
