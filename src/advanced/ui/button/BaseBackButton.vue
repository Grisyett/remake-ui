<script setup lang="ts">
import { useUiLocale } from '../../locale';
import BaseIconButton from './BaseIconButton.vue';
import IconChevronLeft from '../../../../packages/icons/icons/IconChevronLeft.vue';

/** The "back" icon button that leads a detail panel's header; listen to `back`. */
const emit = defineEmits<{ back: [] }>();
const { t } = useUiLocale();
</script>

<template>
  <BaseIconButton
    :label="t('common.back')"
    size="sm"
    @click="emit('back')"
  >
    <IconChevronLeft />
  </BaseIconButton>
</template>
