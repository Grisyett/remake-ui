<script setup lang="ts">
import { useComponentMotion } from './component-motion';
import Button from './Button.vue';

const componentMotion = useComponentMotion();

defineProps<{ items: readonly { id: string; label: string; count?: number; disabled?: boolean }[]; label: string }>();
const model = defineModel<string>({ required: true });
const emit = defineEmits<{ select: [id: string] }>();
function select(id: string) { model.value = id; emit('select', id); }
</script>

<template>
  <nav class="rm-navigation" :data-rm-motion="componentMotion" :aria-label="label">
    <Button v-for="item in items" :key="item.id" class="rm-navigation__item" variant="ghost" block :disabled="item.disabled" :aria-current="item.id === model ? 'page' : undefined" @click="select(item.id)">
      <span class="rm-navigation__label">{{ item.label }}</span><span v-if="item.count !== undefined" class="rm-navigation__count">{{ item.count }}</span>
    </Button>
  </nav>
</template>
