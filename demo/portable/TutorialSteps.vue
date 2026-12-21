<script setup lang="ts">
import { computed, ref } from 'vue';
import { TutorialSteps } from '@remakelive/ui';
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
const step = ref(0);
</script>

<template>
  <TutorialSteps v-model="step" interactive :label="n(steps.length) + ' ' + text('steps', 'steps')" :steps="steps" />
</template>
