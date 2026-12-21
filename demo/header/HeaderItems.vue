<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { Button, ComboBox, Switch, TextField } from '../../src';
import { IconButton, IconSelect, Segmented } from '../../src/advanced';
import { IconChevronDown, IconChevronUp, IconGrip, IconPlus, IconTrash } from '@remakelive/ui/icons';
import { icons, makeItem, type HeaderItem, type ItemKind } from './items';

const { t, locale } = useI18n();
const tabs = defineModel<HeaderItem[]>('tabs', { required: true });
const actions = defineModel<HeaderItem[]>('actions', { required: true });
const active = defineModel<string>('active', { required: true });
const group = ref<'tabs' | 'actions'>('tabs');
const items = computed(() => group.value === 'tabs' ? tabs.value : actions.value);
const groups = computed(() => [
  { value: 'tabs', label: t('headerLab.tabs') + ' · ' + tabs.value.length },
  { value: 'actions', label: t('headerLab.tools') + ' · ' + actions.value.length },
]);
const options = computed(() => (Object.keys(icons) as ItemKind[]).map(value => ({
  value, label: t('headerLab.' + value), icon: icons[value], short: '',
})));
const next = ref<Record<'tabs' | 'actions', ItemKind>>({ tabs: 'projects', actions: 'save' });
const dragged = ref('');
const over = ref('');
function title(item: HeaderItem) {
  return item.title?.trim() || t('headerLab.' + item.kind);
}
function move(from: number, to: number) {
  const list = items.value;
  if (from < 0 || to < 0 || from === to || to >= list.length) return;
  list.splice(to, 0, ...list.splice(from, 1));
}
function drop(index: number) {
  move(items.value.findIndex(item => item.id === dragged.value), index);
  dragged.value = over.value = '';
}
function remove(index: number) {
  const list = items.value;
  const [removed] = list.splice(index, 1);
  if (removed.id === active.value) active.value = list[Math.min(index, list.length - 1)].id;
}
function sort() {
  const collator = new Intl.Collator(locale.value, { numeric: true });
  items.value.sort((a, b) => collator.compare(title(a), title(b)));
}
</script>

<template>
  <div class="item-editor">
    <div class="line">
      <Segmented v-model="group" :options="groups" :aria-label="t('headerLab.edit')" size="sm" />
      <Button size="sm" :title="t('headerLab.sort')" :aria-label="t('headerLab.sort')" @click="sort">A–Z</Button>
    </div>
    <ol>
      <li v-for="(item, index) in items" :key="item.id" :class="{ target: over === item.id }"
        @dragover.prevent="over = item.id" @drop.prevent="drop(index)">
        <span class="grip" draggable="true" :title="t('headerLab.drag')"
          @dragstart="dragged = item.id" @dragend="dragged = over = ''"><IconGrip /></span>
        <IconSelect :model-value="item.icon" :label="t('headerLab.icon', { name: title(item) })"
          :options="options" @update:model-value="item.icon = $event as ItemKind" />
        <TextField size="sm" :model-value="item.title ?? t('headerLab.' + item.kind)"
          :placeholder="t('headerLab.' + item.kind)" :aria-label="t('headerLab.name', { number: index + 1 })"
          @update:model-value="item.title = $event" />
        <div class="row-tools">
          <Switch v-if="group === 'actions'" v-model="item.pinned" :aria-label="t('headerLab.pin', { name: title(item) })"
            :title="t('headerLab.pin', { name: title(item) })" />
          <IconButton size="sm" :disabled="index === 0" :label="t('headerLab.up', { name: title(item) })"
            @click="move(index, index - 1)"><IconChevronUp /></IconButton>
          <IconButton size="sm" :disabled="index === items.length - 1" :label="t('headerLab.down', { name: title(item) })"
            @click="move(index, index + 1)"><IconChevronDown /></IconButton>
          <IconButton size="sm" :disabled="group === 'tabs' && items.length === 1" :label="t('headerLab.remove', { name: title(item) })"
            @click="remove(index)"><IconTrash /></IconButton>
        </div>
      </li>
    </ol>
    <div class="line">
      <ComboBox v-model="next[group]" :options="options" :aria-label="t('headerLab.choose')" size="sm" />
      <Button size="sm" variant="primary" @click="items.push(makeItem(next[group]))">
        <template #icon><IconPlus /></template>{{ t('headerLab.add') }}
      </Button>
    </div>
    <small>{{ t(group === 'actions' ? 'headerLab.pinHint' : 'headerLab.drag') }}</small>
  </div>
</template>

<style scoped>
.item-editor { display: grid; gap: var(--space-3); min-width: 0; }
.line, li, .row-tools { display: flex; align-items: center; gap: var(--space-2); }
.line { flex-wrap: wrap; justify-content: space-between; }
.line .base-combo-box { flex: 1; min-width: 130px; }
li .base-text-field { flex: 1 0 110px; min-width: 0; }
.row-tools { margin-inline-start: auto; }
ol { margin: 0; padding: 0; max-height: 220px; overflow: auto; scrollbar-width: thin; }
li { flex-wrap: wrap; padding: var(--space-1) 0; border-bottom: 1px solid var(--line); }
.target { background: var(--stage); box-shadow: inset 0 0 0 1px var(--accent); }
.grip { cursor: grab; display: flex; color: var(--muted); }
small { color: var(--muted); font-size: var(--font-size-sm); }
</style>
