<script setup lang="ts">
import { defineAsyncComponent } from 'vue';
import { Button } from '../src';
import AppearanceControls from './AppearanceControls.vue';
import type { Appearance } from './appearance';

const appearance = defineModel<Appearance>({ required: true });
const props = defineProps<{ theme: 'light' | 'dark' }>();
const emit = defineEmits<{ toggleTheme: [] }>();
const DesignDevtools = import.meta.env.DEV ? defineAsyncComponent(() => import('./DesignHost.vue')) : null;
</script>

<template>
  <span v-if="DesignDevtools" class="design-action"><component :is="DesignDevtools" /></span>
  <slot />
  <AppearanceControls v-model="appearance" :theme="props.theme" />
  <Button class="theme-toggle" variant="ghost" :aria-label="theme === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'" @click="emit('toggleTheme')"><template #icon>
    <svg v-if="theme === 'dark'" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><circle cx="10" cy="10" r="3.5" /><path d="M10 1.5v2M10 16.5v2M1.5 10h2M16.5 10h2M4 4l1.4 1.4m9.2 9.2L16 16M16 4l-1.4 1.4M5.4 14.6 4 16" /></svg>
    <svg v-else viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16.8 12.4A7.2 7.2 0 0 1 7.6 3.2 7.2 7.2 0 1 0 16.8 12.4Z" /></svg>
  </template></Button>
</template>
