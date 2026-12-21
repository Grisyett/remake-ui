<script setup lang="ts">
import { ref } from 'vue';
import { TutorialCard } from '@remakelive/ui';
import { IconFlow } from '@remakelive/ui/icons';
import { useUiLocale } from '@remakelive/ui/advanced';

const { localizedText, n } = useUiLocale();
const open = ref(false);
const text = (key: string, fallback: string) => localizedText({ i18key: 'tutorials.' + key, default: fallback });
</script>

<template>
  <TutorialCard :icon="IconFlow" color="#9284fa" :aria-expanded="open"
    :title="text('automations', 'Automations')" :meta="n(2) + ' ' + text('guides', 'guides')" @click="open = !open" />
  <ul v-if="open">
    <li>{{ text('title0', 'Reply to a gift') }}</li>
    <li>{{ text('title9', 'Limit repetitions') }}</li>
  </ul>
</template>
