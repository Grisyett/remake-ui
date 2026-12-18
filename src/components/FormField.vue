<script setup lang="ts">
import { computed, useId } from 'vue';
const props = defineProps<{ label: string; hint?: string; error?: string }>();
const id = useId();
const hintId = `${id}-hint`;
const errorId = `${id}-error`;
const describedBy = computed(() => [props.hint && hintId, props.error && errorId].filter(Boolean).join(' ') || undefined);
</script>
<template>
  <div class="rm-form-field">
    <label :for="id">{{ label }}</label>
    <slot :id="id" :describedBy="describedBy" :invalid="!!error" />
    <small v-if="hint" :id="hintId">{{ hint }}</small>
    <small v-if="error" :id="errorId" class="rm-form-field__error">{{ error }}</small>
  </div>
</template>
