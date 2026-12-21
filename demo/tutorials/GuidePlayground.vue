<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import TutorialExample from '../portable/TutorialGallery.vue';
import TikToolsScreen from './TikToolsScreen.vue';
import { guides } from './tours.json';

const step = ref(0);
const { locale } = useI18n();
const language = computed(() => locale.value === 'es' ? 'es' : 'en');
const entries = computed(() => guides.map(guide => ({
  id: guide.id, category: guide.category, title: guide[language.value].title,
  description: guide[language.value].description, steps: guide[language.value].steps,
})));
const byId = new Map(guides.map(guide => [guide.id, guide]));
</script>

<template>
  <TutorialExample v-model:step="step" :entries="entries" read-only>
    <template #preview="{ entry }">
      <TikToolsScreen :key="entry.id" :guide="byId.get(entry.id)!" v-model:index="step" :language="language" />
    </template>
  </TutorialExample>
</template>
