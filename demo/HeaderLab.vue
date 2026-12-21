<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { AdaptiveHeader, Button, Card, ComboBox, SearchInput, Slider, Switch } from '../src';
import { IconButton, Menu, SpinBox } from '../src/advanced';
import { IconMoreVertical, IconRefresh } from '@remakelive/ui/icons';
import HeaderItems from './header/HeaderItems.vue';
import { icons, makeItem, presets, type HeaderItem } from './header/items';

const { t } = useI18n();
const strategies = ['balanced', 'labels', 'actions'] as const;
const preset = ref<keyof typeof presets>('plugins');
const view = ref<'compare' | typeof strategies[number]>('compare');
const visible = computed(() => strategies.filter(strategy => view.value === 'compare' || view.value === strategy));
function choices<T extends string>(values: readonly T[]) {
  return values.map(value => ({ value, label: t('headerLab.' + value) }));
}
const width = ref(706);
const tabs = ref<HeaderItem[]>([]);
const actions = ref<HeaderItem[]>([]);
const active = ref('');
const searchable = ref(true);
const query = ref('');
const last = ref('');
const layouts = ref<Record<string, string>>({});
const menu = ref('');
const anchor = ref<HTMLElement | null>(null);
function load(value: keyof typeof presets) {
  preset.value = value;
  const scenario = presets[value];
  tabs.value = scenario.tabs.map(kind => makeItem(kind));
  actions.value = scenario.actions.map((kind, index) => makeItem(kind, index === 0));
  active.value = tabs.value[value === 'plugins' ? 1 : 0].id;
  last.value = query.value = menu.value = '';
  searchable.value = true;
}
load('plugins');

function title(item: HeaderItem) {
  return item.title?.trim() || t('headerLab.' + item.kind);
}
function reset() {
  load('plugins');
  width.value = 706;
  view.value = 'compare';
}
const optional = computed(() => actions.value.filter(item => !item.pinned));
const entries = computed(() => optional.value.map(item => ({ id: item.id, label: title(item), icon: icons[item.icon] })));
const selected = computed(() => actions.value.find(item => item.id === last.value));
function toggleMenu(event: MouseEvent, strategy: string) {
  if (!(event.currentTarget instanceof HTMLElement)) return;
  anchor.value = event.currentTarget;
  menu.value = menu.value === strategy ? '' : strategy;
}
</script>

<template>
  <section class="header-lab">
    <div class="heading">
      <h1>{{ t('headerLab.title') }}</h1>
      <Button @click="reset">
        <template #icon><IconRefresh /></template>{{ t('headerLab.reset') }}
      </Button>
    </div>
    <p>{{ t('headerLab.intro') }}</p>
    <div class="settings">
      <Card>
        <div class="controls">
          <div class="choices">
            <div>
              <h2>{{ t('headerLab.scenario') }}</h2>
              <ComboBox :model-value="preset" :options="choices(['plugins', 'workspace', 'crowded'])"
                :aria-label="t('headerLab.scenario')" @update:model-value="load" />
            </div>
            <div>
              <h2>{{ t('headerLab.strategy') }}</h2>
              <ComboBox v-model="view" :options="choices(['compare', ...strategies])" :aria-label="t('headerLab.strategy')" />
            </div>
          </div>
          <div class="heading">
            <h2>{{ t('headerLab.width') }}</h2>
            <SpinBox v-model="width" :min="200" :max="1440" suffix="px" :aria-label="t('headerLab.width')" />
          </div>
          <Slider v-model="width" :min="200" :max="1440" :aria-label="t('headerLab.width')" />
          <div class="sizes">
            <Button v-for="size in [240, 320, 397, 550, 706, 782, 1080]" :key="size" size="sm"
              :variant="width === size ? 'primary' : 'default'" :pressed="width === size" @click="width = size">{{ size }}</Button>
          </div>
          <Switch v-model="searchable">{{ t('headerLab.showSearch') }}</Switch>
        </div>
      </Card>
      <Card>
        <HeaderItems v-model:tabs="tabs" v-model:actions="actions" v-model:active="active" />
      </Card>
    </div>
    <article v-for="strategy in visible" :key="strategy">
      <div class="heading">
        <h2>{{ t('headerLab.' + strategy) }}</h2>
        <small v-if="layouts[strategy]">{{ t('headerLab.' + layouts[strategy]) }} · {{ width }} px</small>
      </div>
      <p>{{ t('headerLab.' + strategy + 'Hint') }}</p>
      <div class="stage">
        <AdaptiveHeader :strategy="strategy" :style="{ width: width + 'px' }" @layout="layouts[strategy] = $event">
          <template #leading>
            <Button v-for="tab in tabs" :key="tab.id" :title="title(tab)" :pressed="active === tab.id"
              :variant="active === tab.id ? 'primary' : 'ghost'" @click="active = tab.id">
              <template #icon><component :is="icons[tab.icon]" /></template>
              <span :data-header-label="tab.id !== active ? '' : undefined">{{ title(tab) }}</span>
            </Button>
          </template>
          <template v-if="searchable" #default>
            <SearchInput v-model="query" :label="t('headerLab.find')" :placeholder="t('headerLab.find')" :clear-label="t('headerLab.clear')" />
          </template>
          <template v-if="actions.length" #actions="{ overflow }">
            <Button v-for="item in actions" :key="item.id" :aria-label="title(item)" :title="title(item)"
              :data-header-optional="item.pinned ? undefined : ''" @click="last = item.id">
              <template #icon><component :is="icons[item.icon]" /></template>
              <span data-header-caption>{{ title(item) }}</span>
            </Button>
            <IconButton v-if="optional.length" class="more" :label="t('headerLab.more')" aria-haspopup="menu"
              :aria-expanded="menu === strategy" @click="toggleMenu($event, strategy)">
              <IconMoreVertical />
            </IconButton>
            <Menu v-if="overflow" :open="menu === strategy" :anchor="anchor" :items="entries" placement="bottom-end"
              @update:open="menu = $event ? strategy : ''" @select="last = $event.id" />
          </template>
        </AdaptiveHeader>
      </div>
    </article>
    <output v-if="selected">{{ t('headerLab.executed', { name: title(selected) }) }}</output>
  </section>
</template>

<style scoped>
.header-lab { min-width: 0; display: grid; grid-template-columns: minmax(0, 1fr); gap: 18px; }
.heading, .sizes { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-3); }
.heading { justify-content: space-between; }
.header-lab h1, .header-lab h2 { margin: 0; }
.header-lab h2 { font-size: 14px; }
.header-lab p { color: var(--muted); margin: 4px 0 10px; }
.header-lab > p { margin: -10px 0 0; }
.header-lab small, output { color: var(--accent); font-size: var(--font-size-md); }
.settings, .choices { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(390px, 100%), 1fr)); gap: 14px; }
.choices { grid-template-columns: repeat(auto-fit, minmax(min(150px, 100%), 1fr)); }
.choices .base-combo-box { width: 100%; }
.stage .rm-header:not([data-header~="overflow"]) .more { display: none; }
.choices h2 { margin-bottom: var(--space-3); }
.controls { display: grid; gap: 14px; grid-template-columns: minmax(0, 1fr); }
.controls .base-spin-box { width: 105px; }
.stage { overflow: auto; padding: 12px; background: var(--stage); border-radius: var(--radius-md); }
.stage .rm-header { padding: 6px; background: var(--rail); border: 1px solid var(--line); border-radius: var(--radius-md); }
</style>
