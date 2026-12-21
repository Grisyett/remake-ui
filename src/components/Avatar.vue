<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { avatarColor, avatarInitials } from './avatar';

const props = withDefaults(defineProps<{
  name: string;
  src?: string | null;
  size?: number;
  handle?: boolean;
  colorful?: boolean;
  decorative?: boolean;
}>(), { size: 36 });

const failed = ref(false);
watch(() => props.src, () => { failed.value = false; });
const initials = computed(() => avatarInitials(props.name, props.handle));
const dimension = computed(() => Number.isFinite(props.size) ? Math.max(16, Math.min(160, props.size)) : 36);
</script>

<template>
  <span class="rm-avatar"
    :style="{
      width: dimension + 'px', height: dimension + 'px', fontSize: Math.round(dimension * 0.4) + 'px',
      backgroundColor: colorful ? avatarColor(name) : undefined,
      color: colorful ? 'var(--color-bg-app)' : undefined,
    }"
    :aria-label="decorative ? undefined : name" :role="decorative ? undefined : 'img'"
    :aria-hidden="decorative || undefined">
    <img v-if="src && !failed" :key="src" :src="src" alt="" decoding="async" referrerpolicy="no-referrer" @error="failed = true" />
    <span v-else aria-hidden="true">{{ initials }}</span>
  </span>
</template>
