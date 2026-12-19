<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref } from 'vue';
import { Button, NavigationList, Switch, useComponentMotion, useNavigationMotion } from '../src';
import { Status, Tabs } from '../src/advanced';

const screens = [
  { id: 'feed', label: 'Feed', panels: [
    { value: 'viewers', label: 'Viewers', title: 'Maya Chen', detail: 'Sent 12 roses', status: 'Top viewer' },
    { value: 'user', label: 'Profile', title: '@maya', detail: '128 points · 4 visits', status: 'Following' },
    { value: 'event', label: 'Event', title: 'Rose × 12', detail: 'Gift from @maya', status: 'Received' },
  ] },
  { id: 'automations', label: 'Automations', panels: [
    { value: 'events', label: 'Events', title: 'Gift received', detail: 'When a viewer sends a rose', status: 'Trigger' },
    { value: 'actions', label: 'Actions', title: 'Thank the viewer', detail: 'Show a message on the overlay', status: 'Overlay' },
  ] },
  { id: 'points', label: 'Points', panels: [
    { value: 'ranking', label: 'Leaderboard', title: '01   @maya', detail: '128 points · 12 gifts', status: 'Leader' },
    { value: 'rewards', label: 'Rewards', title: 'Highlight a message', detail: 'Costs 100 points', status: 'Available' },
  ] },
];
const componentMotion = useComponentMotion();
const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
const reduced = ref(preference.matches);
const index = ref(0);
const screen = computed(() => screens[index.value]);
const selected = ref(screens.map(item => item.panels[0].value));
const tab = computed({
  get: () => selected.value[index.value],
  set: value => { selected.value[index.value] = value; },
});
const panel = computed(() => screen.value.panels.find(item => item.value === tab.value)!);
const enabled = ref(true);
const surface = ref<HTMLElement | null>(null);
const tabs = ref<{ settled(): Promise<boolean> } | null>(null);
const motion = useNavigationMotion(surface, () => index.value, (to, from) => {
  // The navigation moves above the workspace when the container narrows.
  const items = surface.value?.closest('.workspace')?.querySelectorAll('nav button');
  const previous = items?.[from];
  const current = items?.[to];
  if (!previous || !current) return { axis: 'y', distance: 0 };
  const a = previous.getBoundingClientRect();
  const b = current.getBoundingClientRect();
  const vertical = a.top !== b.top;
  const direction = Math.sign(vertical ? b.top - a.top : b.left - a.left);
  return { axis: vertical ? 'y' : 'x', distance: direction * Math.abs(to - from) };
});

// Each beat changes only one level. Dwell is reading time after settlement.
const steps = [[0, 0], [0, 1], [1, 0], [1, 1], [2, 0], [0, 1]];
const playing = ref(false);
let run = 0;
const beat = ref(0);
let timer: ReturnType<typeof setTimeout> | undefined;
function stop() {
  run++;
  clearTimeout(timer);
  playing.value = false;
}
function reset() {
  stop();
  beat.value = 0;
}
function onPreference() {
  reduced.value = preference.matches;
  stop();
}
preference.addEventListener('change', onPreference);
onBeforeUnmount(() => {
  preference.removeEventListener('change', onPreference);
  stop();
});

function navigate(id: string) {
  index.value = screens.findIndex(item => item.id === id);
}

async function play() {
  if (playing.value) return stop();
  if (beat.value === steps.length) reset();
  if (!beat.value && index.value === 0 && tab.value === 'viewers') beat.value++;
  const ticket = ++run;
  playing.value = true;

  async function advance() {
    if (ticket !== run) return;
    if (beat.value === steps.length) return reset();
    const [next, target] = steps[beat.value++];
    const changedScreen = next !== index.value;
    navigate(screens[next].id);
    tab.value = screen.value.panels[target].value;
    if (reduced.value) return beat.value === steps.length ? reset() : stop();
    await nextTick(); // The child receives its controlled model during this render.
    if (ticket !== run) return;
    const completed = await (changedScreen ? motion.settled() : tabs.value?.settled());
    if (ticket !== run) return;
    if (!completed) return stop();
    timer = setTimeout(advance, 1100);
  }
  await advance();
}
</script>

<template>
  <section class="flow" aria-label="Navigation comparison" @keydown.esc="stop">
    <header>
      <h2>Live workspace</h2>
      <Button size="sm" :pressed="playing" @click="play">{{ reduced ? 'Next step' : playing ? 'Pause' : beat ? 'Resume' : 'Play flow' }}</Button>
    </header>
    <div class="workspace" @pointerdown.capture="reset" @keydown.capture="reset" @click.capture="reset" @focusin="reset">
      <NavigationList :model-value="screen.id" :items="screens" label="Workspace" @select="navigate" />
      <div class="viewport">
        <section ref="surface" class="screen">
          <h3 aria-live="polite" aria-atomic="true" :data-rm-motion="componentMotion"><span :key="screen.id + tab" class="rm-destination">{{ screen.label }} <span>/</span> {{ panel.label }}</span></h3>
          <Tabs :key="screen.id" ref="tabs" v-model="tab" :tabs="screen.panels" :label="screen.label">
            <article>
              <Status tone="success" :label="panel.status" />
              <h4>{{ panel.title }}</h4>
              <p>{{ panel.detail }}</p>
              <Switch v-if="screen.id === 'automations'" v-model="enabled">Enable rule</Switch>
              <Button v-else size="sm" @click="tab = screen.panels[tab === screen.panels[0].value ? 1 : 0].value">
                {{ screen.panels[tab === screen.panels[0].value ? 1 : 0].label }}
              </Button>
            </article>
          </Tabs>
        </section>
      </div>
    </div>
  </section>
</template>

<style scoped>
.flow { max-width: 760px; container-type: inline-size; margin-block: var(--space-6); }
header { display: flex; align-items: center; justify-content: space-between; margin-bottom: var(--space-3); }
header button { min-width: 100px; }
.workspace { display: grid; grid-template-columns: 29% minmax(0,1fr); background: var(--color-bg-panel); border: 1px solid var(--color-border); border-radius: var(--radius-lg); }
nav { background: var(--color-bg-app); padding: var(--space-3); border-radius: inherit; }
.viewport { overflow: clip; }
.screen { padding: var(--space-5); }
h2, h3, h4, p { margin: 0; }
h2, h3 { font-size: var(--font-size-lg); }
h3 { margin-bottom: var(--space-3); }
h3 span span { margin-inline: var(--space-2); color: var(--color-text-muted); }
article { display: grid; justify-items: start; align-content: start; gap: var(--space-3); padding: var(--space-5) var(--space-3); min-height: 175px; }
h4 { font-size: 1.25rem; }
p { color: var(--color-text-muted); }
@container (max-width: 540px) {
  .workspace { grid-template-columns: minmax(0,1fr); }
  nav { display: flex; flex-wrap: wrap; padding: var(--space-1); }
  nav :deep(button) { width: auto; padding-inline: var(--space-2); }
  .screen { padding: var(--space-2); }
  h3 { font-size: var(--font-size-md); }
  .screen :deep(.base-tabs__tab) { padding-inline: var(--space-2); }
  article { min-height: 207px; }
}
</style>
