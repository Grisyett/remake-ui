<script setup lang="ts">
defineProps<{
  title: string;
  description?: string;
  openable?: boolean;
  muted?: boolean;
  bodyClass?: string;
  titleClass?: string;
  descriptionClass?: string;
}>();

defineEmits<{ open: [] }>();
</script>

<template>
  <li class="rm-catalog-row" :class="{ 'rm-catalog-row--muted': muted }">
    <div v-if="$slots.leading" class="rm-catalog-row__leading">
      <slot name="leading" />
    </div>
    <slot name="body">
      <component
        :is="openable ? 'button' : 'div'"
        :type="openable ? 'button' : undefined"
        class="rm-catalog-row__open"
        :class="bodyClass"
        @click="openable && $emit('open')"
      >
        <span class="rm-catalog-row__title" :class="titleClass">{{ title }}</span>
        <span
          v-if="description"
          class="rm-catalog-row__description"
          :class="descriptionClass"
        >{{ description }}</span>
      </component>
    </slot>
    <div v-if="$slots.metadata" class="rm-catalog-row__metadata">
      <slot name="metadata" />
    </div>
    <div v-if="$slots.actions" class="rm-catalog-row__actions">
      <slot name="actions" />
    </div>
    <div v-if="$slots.trailing" class="rm-catalog-row__trailing" aria-hidden="true">
      <slot name="trailing" />
    </div>
  </li>
</template>
