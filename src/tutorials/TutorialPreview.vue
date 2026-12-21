<script setup lang="ts">
import IconEye from '../../packages/icons/icons/IconEye.vue';
import IconRefresh from '../../packages/icons/icons/IconRefresh.vue';
import Button from '../Button.vue';

defineProps<{ label: string; title?: string; resetLabel?: string; screen?: boolean }>();
defineEmits<{ reset: [] }>();
</script>

<template>
  <section class="rm-tutorial-preview" :class="{ 'rm-tutorial-preview--screen': screen }" :aria-label="label">
    <div class="rm-tutorial-preview__bar">
      <IconEye aria-hidden="true" />
      <strong>{{ label }}</strong>
      <slot name="tools" />
      <Button v-if="resetLabel" variant="ghost" size="sm" :aria-label="resetLabel" :title="resetLabel" @click="$emit('reset')">
        <template #icon><IconRefresh /></template>
      </Button>
    </div>
    <slot v-if="screen" />
    <div v-else class="rm-tutorial-preview__canvas">
      <div class="rm-tutorial-preview__panel">
        <strong v-if="title" aria-live="polite">{{ title }}</strong>
        <slot />
      </div>
    </div>
  </section>
</template>
