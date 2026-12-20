<script setup lang="ts">
import { useComponentMotion } from '../component-motion';
const componentMotion = useComponentMotion();
import { onBeforeUnmount, ref } from 'vue';
import Notification from '../Notification.vue';
const props = withDefaults(defineProps<{ duration?: number }>(), { duration: 5000 });
const notices = ref<{ id: number; message: string }[]>([]);
const timers = new Map<number, ReturnType<typeof setTimeout>>();
let nextId = 0;
function dismiss(id: number) { notices.value = notices.value.filter(item => item.id !== id); const timer = timers.get(id); if (timer) clearTimeout(timer); timers.delete(id); }
function notify(message: string) {
  if (notices.value.length >= 5) dismiss(notices.value[0].id);
  const id = ++nextId;
  notices.value.push({ id, message });
  if (props.duration > 0 && Number.isFinite(props.duration)) timers.set(id, setTimeout(() => dismiss(id), props.duration));
}
onBeforeUnmount(() => { timers.forEach(clearTimeout); timers.clear(); });
</script>
<template>
  <slot :notify="notify" />
  <TransitionGroup tag="div" name="rm-toast-motion" :css="Boolean(componentMotion)" class="rm-toasts" aria-live="polite" aria-relevant="additions"><Notification v-for="notice in notices" :key="notice.id" :message="notice.message" dismiss-label="Cerrar" @dismiss="dismiss(notice.id)" /></TransitionGroup>
</template>
