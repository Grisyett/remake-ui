<script setup lang="ts">
import { useComponentMotion } from '../../../component-motion';
const componentMotion = useComponentMotion();
import { onBeforeUnmount, onMounted, ref, useId, useTemplateRef, watch } from 'vue';
import { useUiLocale } from '../../locale';
import BaseIconButton from '../button/BaseIconButton.vue';
import IconClose from '../../../../packages/icons/icons/IconClose.vue';

const props = withDefaults(
  defineProps<{
    title: string;
    width?: number;
    closable?: boolean;
    /** Take over the viewport on phones; keep the normal width on desktop. */
    mobileFullscreen?: boolean;
  }>(),
  { width: 480, closable: true, mobileFullscreen: false },
);

const open = defineModel<boolean>('open', { default: false });
const { t } = useUiLocale();
const titleId = useId();
const dialog = useTemplateRef('dialog');
const keepMounted = ref(false);
let exitTimer: ReturnType<typeof setTimeout> | undefined;

function canAnimateExit(): boolean {
  return Boolean(componentMotion.value && typeof window !== 'undefined'
    && window.matchMedia('(prefers-reduced-motion: no-preference)').matches
    && typeof CSS !== 'undefined' && CSS.supports('transition-behavior', 'allow-discrete')
    && CSS.supports('overlay', 'auto'));
}

function clearExit(): void {
  clearTimeout(exitTimer);
  exitTimer = undefined;
}

watch(open, (isOpen) => {
  clearExit();
  if (isOpen) keepMounted.value = true;
  else if (keepMounted.value && canAnimateExit()) {
    // Fallback for document hide, preference switches, and interrupted transitions.
    exitTimer = setTimeout(() => { if (!open.value) keepMounted.value = false; }, 190);
  } else keepMounted.value = false;
}, { flush: 'sync', immediate: true });
onBeforeUnmount(clearExit);

function onClose(): void {
  // An old native close event can arrive after this same element reopened.
  if (!dialog.value?.open) open.value = false;
}

function sync(isOpen: boolean): void {
  const element = dialog.value;
  if (!element) return;
  if (isOpen && !element.open) element.showModal();
  else if (!isOpen && element.open) element.close();
}

function onCancel(event: Event, closable: boolean): void {
  event.preventDefault();
  if (closable) open.value = false;
}

watch(open, sync, { flush: 'post' });
onMounted(() => sync(open.value));
</script>

<template>
  <dialog
    ref="dialog"
    class="base-dialog" :data-rm-motion="componentMotion"
    :class="{ 'base-dialog--fullscreen': props.mobileFullscreen }"
    :aria-labelledby="titleId"
    :style="{ width: `${width}px` }"
    @cancel="onCancel($event, closable)"
    @close="onClose"
    :inert="!open"
  >
    <template v-if="open || keepMounted">
      <header class="base-dialog__header">
        <h2
          :id="titleId"
          class="base-dialog__title"
        >
          {{ title }}
        </h2>
        <slot name="header-actions" />
        <BaseIconButton
          v-if="closable"
          :label="t('common.close')"
          size="sm"
          @click="open = false"
        >
          <IconClose />
        </BaseIconButton>
      </header>
      <div class="base-dialog__body">
        <slot />
      </div>
      <footer
        v-if="$slots.footer || $slots['footer-start']"
        class="base-dialog__footer"
      >
        <slot name="footer-start" />
        <span class="base-dialog__spacer" />
        <slot name="footer" />
      </footer>
    </template>
  </dialog>
</template>
