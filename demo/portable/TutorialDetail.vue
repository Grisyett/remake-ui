<script setup lang="ts">
import { computed } from 'vue';
import { TutorialDetail, TutorialPreview } from '@remakelive/ui';
import { useUiLocale } from '@remakelive/ui/advanced';

const { localizedText, n } = useUiLocale();
const text = (key: string, fallback: string) => localizedText({ i18key: 'tutorials.' + key, default: fallback });
const steps = computed(() => [
  text('feedStep0', "Choose the feed view"),
  text('feedStep1', "Filter the activity"),
  text('feedStep2', "Search for a message"),
  text('feedStep3', "Read the live wall"),
  text('feedStep4', "Pause, clear and inspect"),
]);
const descriptions = computed(() => [
  text('feedBody0', "Live feed shows chat, gifts and follows as cards; switch to List for the compact log."),
  text('feedBody1', "Narrow by kind or search by viewer and message. Filters also apply to the live feed cards."),
  text('feedBody2', "Enter part of the viewer name or message. Clear the text to see all events of the selected type again."),
  text('feedBody3', "Important messages stay on the wall. Likes and joins appear briefly as reactions, then fade out."),
  text('feedBody4', "Pause auto-scroll to read at your own pace, clear the saved history, or open the inspector for details."),
]);
const entry = computed(() => ({
  id: 'feed', category: 'feed', title: text('feedTitle', 'Live feed'),
  description: text('feedSummary', "Chat, gifts and reactions arriving from the live room."), steps: steps.value,
}));
</script>

<template>
  <strong>{{ entry.title }}</strong>
  <TutorialDetail :entry="entry" read-only :labels="{
    steps: count => n(count) + ' ' + text('steps', 'steps'),
    start: text('start', 'Start tutorial'), completed: text('completed', 'Completed'),
  }">
    <template #preview="{ index, step }">
      <TutorialPreview :title="step" :label="text('feed', 'Live feed')">{{ descriptions[index] }}</TutorialPreview>
    </template>
  </TutorialDetail>
</template>
