<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { TutorialFrame } from '../../src';
import { demoUrl, type Guide } from './screen';

const props = defineProps<{ guide: Guide; language: 'es' | 'en' }>();
const index = defineModel<number>('index', { default: 0 });
const { t } = useI18n();
const instance = 'remake-' + crypto.randomUUID();
const src = computed(() => demoUrl(props.guide, props.language, instance));
</script>

<template>
  <TutorialFrame v-model:index="index" :src="src" :step-ids="guide.stepIds" :title="guide[language].title" :labels="{
    preview: t('tutorials.preview'), reset: t('tutorials.resetPreview'), full: t('tutorials.full'),
    exit: t('tutorials.exit'), open: t('tutorials.open'), closed: t('tutorials.closed'), failed: t('tutorials.failed'),
  }" />
</template>
