<script setup lang="ts">
import { computed, useTemplateRef, watch } from 'vue';
import { hasOverflow, useAdaptiveHeader, type HeaderLayout, type HeaderStrategy } from './header';

const props = withDefaults(defineProps<{
  strategy?: HeaderStrategy;
  /** Existing header groups in a compound widget such as a tab panel. */
  groups?: string;
}>(), { strategy: 'balanced' });

const host = useTemplateRef<HTMLElement>('host');
const layout = useAdaptiveHeader(host, () => props.strategy, () => props.groups);
const overflow = computed(() => hasOverflow(layout.value));
const emit = defineEmits<{ layout: [value: HeaderLayout] }>();
watch(layout, value => emit('layout', value), { immediate: true });
</script>

<template>
  <div ref="host" class="rm-header" :class="{ 'rm-header--custom': groups }">
    <slot v-if="groups" :layout="layout" :overflow="overflow" />
    <template v-else>
      <div v-if="$slots.leading" class="rm-header__leading" data-header-group>
        <slot name="leading" :layout="layout" :overflow="overflow" />
      </div>
      <div v-if="$slots.default || $slots.actions" class="rm-header__bar" data-header-group>
        <div v-if="$slots.default" class="rm-header__fluid">
          <slot :layout="layout" :overflow="overflow" />
        </div>
        <div v-if="$slots.actions" class="rm-header__actions">
          <slot name="actions" :layout="layout" :overflow="overflow" />
        </div>
      </div>
    </template>
  </div>
</template>
