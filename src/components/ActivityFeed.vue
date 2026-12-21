<script setup lang="ts">
defineProps<{
  empty?: boolean;
  emptyLabel?: string;
  label?: string;
}>();
</script>

<template>
  <div class="rm-activity-feed">
    <div class="rm-activity-feed__items" role="list" :aria-label="label">
      <slot />
      <slot v-if="empty" name="empty">
        <p role="listitem" v-if="emptyLabel" class="rm-activity-feed__empty">{{ emptyLabel }}</p>
      </slot>
    </div>
    <slot name="reactions" />
  </div>
</template>
