<script setup lang="ts">
import { nextTick, onMounted, useTemplateRef, watch } from 'vue';

const props = defineProps<{
  drawerOpen?: boolean;
  closeLabel: string;
  direction?: string;
  contentAs?: 'main' | 'div';
}>();
const emit = defineEmits<{ close: []; content: [element: HTMLElement] }>();
const content = useTemplateRef<HTMLElement>('content');
const dismiss = useTemplateRef<HTMLButtonElement>('dismiss');
let previous: HTMLElement | undefined;
function focusDrawer() {
  const active = document.activeElement;
  previous = active instanceof HTMLElement ? active : undefined;
  void nextTick(() => {
    if (!props.drawerOpen) return;
    const current = dismiss.value?.parentElement?.querySelector<HTMLElement>(':scope > nav [aria-current="page"]');
    (current ?? dismiss.value)?.focus();
  });
}
onMounted(() => {
  if (content.value) emit('content', content.value);
  if (props.drawerOpen) focusDrawer();
});
watch(() => props.drawerOpen, open => {
  if (open) focusDrawer();
  else void nextTick(() => {
    if (!props.drawerOpen && previous?.isConnected) previous.focus();
  });
});
</script>

<template>
  <div class="rm-workspace">
    <div v-if="$slots.header" class="rm-workspace__chrome" :inert="drawerOpen"><slot name="header" /></div>
    <div class="rm-workspace__body app-layout__body">
      <button v-if="drawerOpen" ref="dismiss" class="rm-workspace__scrim app-layout__scrim" type="button"
        :aria-label="closeLabel" @click="emit('close')" />
      <slot name="navigation" />
      <component :is="contentAs ?? 'main'" ref="content" :inert="drawerOpen" class="rm-workspace__content app-layout__content" :data-direction="direction">
        <slot />
      </component>
    </div>
    <div v-if="$slots.footer" class="rm-workspace__chrome" :inert="drawerOpen"><slot name="footer" /></div>
  </div>
</template>
