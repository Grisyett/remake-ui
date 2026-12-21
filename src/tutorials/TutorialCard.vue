<script setup lang="ts">
import type { Component } from 'vue';
import IconChevronRight from '../../packages/icons/icons/IconChevronRight.vue';
import IconLayers from '../../packages/icons/icons/IconLayers.vue';

defineProps<{ title: string; meta: string; description?: string; icon?: Component; color?: string; status?: string }>();
</script>

<template>
  <button type="button" class="rm-tutorial-card" :style="{ '--tutorial-color': color }">
    <span class="rm-tutorial-card__icon" aria-hidden="true">
      <component :is="icon ?? IconLayers" :size="20" />
    </span>
    <span class="rm-tutorial-card__copy">
      <strong>{{ title }}</strong>
      <span v-if="description">{{ description }}</span>
      <span class="rm-tutorial-card__meta">{{ meta }}<span v-if="status"> · {{ status }}</span></span>
    </span>
    <slot name="aside"><IconChevronRight class="rm-tutorial-card__arrow" aria-hidden="true" /></slot>
  </button>
</template>
