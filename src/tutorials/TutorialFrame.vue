<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import IconResize from '../../packages/icons/icons/IconResize.vue';
import IconArrowUpRight from '../../packages/icons/icons/IconArrowUpRight.vue';
import Button from '../Button.vue';
import TutorialPreview from './TutorialPreview.vue';

const props = defineProps<{
  src: string;
  title: string;
  stepIds: readonly string[];
  labels: { preview: string; full: string; exit: string; open: string; reset: string; closed: string; failed: string };
}>();
const index = defineModel<number>('index', { default: 0 });
const root = ref<HTMLElement>();
const childWindow = () => root.value?.querySelector('iframe')?.contentWindow;
const revision = ref(0);
const fullscreen = ref(false);
const status = ref<'closed' | 'failed'>();
const toggleLabel = computed(() => fullscreen.value ? props.labels.exit : props.labels.full);
const url = computed(() => {
  try {
    const target = new URL(props.src, window.location.href);
    return ['https:', 'http:'].includes(target.protocol) ? target : undefined;
  } catch { return undefined; }
});
let ready = false;
let requested = index.value;
let timeout: ReturnType<typeof setTimeout> | undefined;
function send() {
  const target = url.value;
  if (!ready || !target || target.origin !== window.location.origin) return;
  childWindow()?.postMessage({ type: 'remake-tutorial:select', step: props.stepIds[requested] }, target.origin);
}
function receive(event: MessageEvent) {
  const child = childWindow();
  if (!child || event.origin !== window.location.origin || event.source !== child || !event.data) return;
  if (event.data.type === 'remake-tutorial:end') {
    status.value = 'closed';
    ready = false;
    clearTimeout(timeout);
    return;
  }
  if (event.data.type !== 'remake-tutorial:step') return;
  const actual = props.stepIds.indexOf(event.data.step);
  if (actual < 0) return;
  clearTimeout(timeout);
  status.value = undefined;
  if (!ready) {
    ready = true;
    if (requested !== actual) { send(); return; }
  }
  requested = actual;
  index.value = actual;
}
function restart() {
  clearTimeout(timeout);
  ready = false;
  status.value = undefined;
  revision.value++;
}
watch(() => props.src, () => {
  requested = index.value;
  restart();
});
watch(index, value => {
  if (requested === value) return;
  requested = value;
  if (status.value) restart();
  else send();
});
function loaded() {
  clearTimeout(timeout);
  if (!ready && !status.value && url.value?.origin === location.origin) {
    timeout = setTimeout(() => { status.value = 'failed'; }, 10000);
  }
}
function updateMode() { fullscreen.value = document.fullscreenElement === root.value; }
async function expand() {
  if (fullscreen.value) await document.exitFullscreen();
  else if (root.value?.requestFullscreen && document.fullscreenEnabled) await root.value.requestFullscreen();
  else if (url.value) window.open(url.value.href, '_blank', 'noopener,noreferrer');
}
onMounted(() => {
  document.addEventListener('fullscreenchange', updateMode);
  window.addEventListener('message', receive);
});
onBeforeUnmount(() => {
  clearTimeout(timeout);
  window.removeEventListener('message', receive);
  document.removeEventListener('fullscreenchange', updateMode);
});
</script>

<template>
  <div ref="root" class="rm-tutorial-frame">
    <TutorialPreview screen :label="labels.preview" :reset-label="labels.reset" @reset="index = 0; restart()">
      <template #tools>
        <a v-if="url" :href="url.href" target="_blank" rel="noopener noreferrer" :aria-label="labels.open" :title="labels.open">
          <IconArrowUpRight />
        </a>
        <Button size="sm" variant="ghost" :aria-label="toggleLabel" :title="toggleLabel" @click="expand">
          <template #icon><IconResize /></template>
        </Button>
      </template>
      <iframe v-if="url" :key="revision" :src="url.href" :title="title" @load="loaded" />
      <div v-if="status || !url" class="rm-tutorial-frame__status" role="status">{{ labels[status ?? 'failed'] }}</div>
    </TutorialPreview>
  </div>
</template>
