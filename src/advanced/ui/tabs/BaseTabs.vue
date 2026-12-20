<script setup lang="ts" generic="T extends string | number">
import { useComponentMotion } from '../../../component-motion';
const componentMotion = useComponentMotion();
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue';
import { useNavigationMotion } from '../../../navigation-motion';
import { firstEnabledIndex, lastEnabledIndex, stepEnabledIndex } from '../../../fields/list-navigation';
import type { TabOption } from './tab-types';

const props = defineProps<{
  tabs: readonly TabOption<T>[];
  /** Accessible name of the tab list, when the surrounding heading does not already name it. */
  label?: string;
  collapseUnselectedLabels?: boolean;
  /** Disable panel travel when the host choreographs the slot content. */
  hostPanelMotion?: boolean;
  /**
   * Render the tab list after the #bar slot content instead of before it —
   * for headers that merge navigation and controls into a single row with
   * the tabs closing the line.
   */
  listEnd?: boolean;
}>();

const model = defineModel<T>({ required: true });
const id = useId();
const tabElements = ref<HTMLElement[]>([]);

const selectedIndex = computed(() => props.tabs.findIndex((tab) => tab.value === model.value));
const tabId = (index: number): string => `${id}-tab-${index}`;
const panelId = `${id}-panel`;

// The accent line under the selected tab is one element that slides between tabs, so a change reads as movement.
const listElement = ref<HTMLElement | null>(null);
const panelElement = ref<HTMLElement | null>(null);
const indicator = ref<{ x: number; y: number; width: number } | null>(null);
const indicatorAnimated = ref(false);
let resizeObserver: ResizeObserver | undefined;

function measureIndicator(): void {
  const tab = tabElements.value[selectedIndex.value];
  indicator.value = tab && tab.offsetWidth > 0 ? { x: tab.offsetLeft, y: tab.offsetTop + tab.offsetHeight - 1, width: tab.offsetWidth } : null;
}

onMounted(() => {
  measureIndicator();
  // Turn the slide on only after the first placement, so the line does not travel in from the corner.
  requestAnimationFrame(() => { indicatorAnimated.value = true; });
  if (typeof ResizeObserver === 'function' && listElement.value) {
    resizeObserver = new ResizeObserver(measureIndicator);
    resizeObserver.observe(listElement.value);
  }
});
onBeforeUnmount(() => resizeObserver?.disconnect());
const motion = useNavigationMotion(computed(() => props.hostPanelMotion ? null : panelElement.value), () => model.value, (to, from) => {
  const index = props.tabs.findIndex(tab => tab.value === to);
  const previous = props.tabs.findIndex(tab => tab.value === from);
  const current = tabElements.value[index];
  const old = tabElements.value[previous];
  if (!current || !old || index < 0 || previous < 0) return { axis: 'x', distance: 0 };
  if (current.offsetTop !== old.offsetTop) return { axis: 'y', distance: Math.sign(current.offsetTop - old.offsetTop) };
  return { axis: 'x', distance: Math.sign(current.offsetLeft - old.offsetLeft) * Math.abs(index - previous) };
});
defineExpose({ settled: motion.settled });
watch(selectedIndex, measureIndicator, { flush: 'post' });
watch(() => props.tabs.map(tab => tab.label), measureIndicator, { flush: 'post' });

function select(index: number): void {
  const tab = props.tabs[index];
  if (!tab || tab.disabled) return;
  model.value = tab.value;
  void nextTick(() => tabElements.value[index]?.focus());
}

function onKeydown(event: KeyboardEvent): void {
  const from = selectedIndex.value;
  const targets: Record<string, () => number> = {
    ArrowRight: () => stepEnabledIndex(props.tabs, from, 1),
    ArrowLeft: () => stepEnabledIndex(props.tabs, from, -1),
    Home: () => firstEnabledIndex(props.tabs),
    End: () => lastEnabledIndex(props.tabs),
  };
  const target = targets[event.key];
  if (!target) return;
  event.preventDefault();
  select(target());
}
</script>

<template>
  <div
    class="base-tabs" :data-rm-motion="componentMotion"
    :class="{
      'base-tabs--list-end': listEnd,
      'base-tabs--collapse-unselected': collapseUnselectedLabels,
    }"
  >
    <div
      ref="listElement"
        class="base-tabs__list"
        :data-indicator="indicator ? (componentMotion && indicatorAnimated ? 'animated' : 'placed') : undefined"
        role="tablist"
        :aria-label="label"
        @keydown="onKeydown"
      >
        <button
          v-for="(tab, index) in tabs"
          :id="tabId(index)"
          :key="String(tab.value)"
          :ref="(element) => (tabElements[index] = element as HTMLElement)"
          class="base-tabs__tab"
          type="button"
          role="tab"
          :aria-selected="index === selectedIndex"
          :aria-controls="panelId"
          :tabindex="index === selectedIndex ? 0 : -1"
          :disabled="tab.disabled"
          :data-guide="tab.guide"
          :title="collapseUnselectedLabels && index !== selectedIndex ? tab.label : undefined"
          @click="select(index)"
        >
          <component
            :is="tab.icon"
            v-if="tab.icon"
            class="base-tabs__icon"
          />
          <span class="base-tabs__label">{{ tab.label }}{{ ' ' }}</span>
          <span
            v-if="tab.badge !== undefined"
            class="base-tabs__badge"
          >{{ tab.badge }}</span>
        </button>
        <span
          v-if="indicator"
          class="base-tabs__indicator"
          aria-hidden="true"
          :style="{ transform: `translate(${indicator.x}px, ${indicator.y}px)`, width: `${indicator.width}px` }"
        />
    </div>
    <div
      v-if="$slots.bar"
      class="base-tabs__actions"
    >
      <slot name="bar" />
    </div>
    <div
      :id="panelId"
      ref="panelElement"
      class="base-tabs__panel"
      role="tabpanel"
      tabindex="0"
      :aria-labelledby="selectedIndex >= 0 ? tabId(selectedIndex) : undefined"
    >
      <slot :value="model" />
    </div>
  </div>
</template>
