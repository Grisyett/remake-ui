<script setup lang="ts">
import { computed, onMounted, onBeforeUnmount, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { Button, Slider } from '../src';
import { Dialog } from '../src/advanced';
import GuidePlayground from './tutorials/GuidePlayground.vue';

const { t } = useI18n();
const lab = ref<HTMLElement>();
const requestedWidth = ref(1080);
const maxWidth = ref(1280);
const width = computed(() => Math.min(requestedWidth.value, maxWidth.value));
let observer: ResizeObserver | undefined;
onMounted(() => {
  observer = new ResizeObserver(([entry]) => {
    maxWidth.value = Math.min(1280, Math.floor(entry.contentRect.width));
  });
  if (lab.value) observer.observe(lab.value);
});
onBeforeUnmount(() => observer?.disconnect());
const dialog = ref(false);
</script>

<template>
  <section ref="lab" class="tutorial-lab">
    <div class="tutorial-lab__controls">
      <label>{{ t('tutorials.width') }}
        <Slider :model-value="width" :min="Math.min(240, maxWidth)" :max="maxWidth" @update:model-value="requestedWidth = $event" :aria-label="t('tutorials.width')" />
        <output>{{ width }} px</output>
      </label>
      <Button @click="dialog = true">{{ t('tutorials.dialog') }}</Button>
    </div>
    <div class="tutorial-lab__stage" :style="{ width: width + 'px' }">
      <GuidePlayground />
    </div>
    <Dialog v-model:open="dialog" :title="t('tutorials.title')" :width="width">
      <GuidePlayground />
    </Dialog>
  </section>
</template>

<style scoped>
.tutorial-lab { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--space-6); }
.tutorial-lab__controls, .tutorial-lab__controls label {
  display: flex; flex-wrap: wrap; gap: var(--space-5); align-items: center;
}
.tutorial-lab__controls label { flex: 1 1 20rem; min-width: 0; }
.tutorial-lab__controls label > :first-child { flex: 1; min-width: 6rem; }
.tutorial-lab__controls output { font-variant-numeric: tabular-nums; }
.tutorial-lab__stage {
  max-width: 100%; box-sizing: border-box; margin-inline: auto; padding: clamp(8px, 2cqi, 20px);
  background: var(--color-bg-app); border: 1px solid var(--color-border); border-radius: var(--radius-md);
}
</style>
