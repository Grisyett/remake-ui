<script setup lang="ts">
import { ref } from 'vue';
import { Badge, CatalogRow, ComboBox, Switch } from '@remakelive/ui';
import { IconChevronRight } from '@remakelive/ui/icons';
import { useUiLocale } from '@remakelive/ui/advanced';

const { localizedText } = useUiLocale();
const text = (key: string, fallback: string) => localizedText({ i18key: 'collections.' + key, default: fallback });
const selected = ref('');
const channel = ref('stable');
const plugins = ref([
  { name: 'Process Audio', version: '0.1.0', enabled: true },
  { name: 'GlobalHotkeys', version: '0.2.0', enabled: false },
  { name: 'Twitch Live', version: '0.2.0', enabled: true },
]);
</script>

<template>
  <div style="width:100%; min-width:0">
    <ul style="padding:0; margin:0; list-style:none">
      <CatalogRow v-for="item in plugins" :key="item.name" :title="item.name" openable
        :description="text('package', 'Plugin package') + ' · ' + item.version"
        :muted="!item.enabled" @open="selected = selected === item.name ? '' : item.name">
        <template #leading><Switch v-model="item.enabled" :aria-label="item.name" /></template>
        <template #metadata>
          <Badge v-if="selected === item.name" tone="ok">{{ text('selected', 'Selected') }}</Badge>
          <ComboBox v-if="item.name === 'Twitch Live'" v-model="channel" :aria-label="text('channel', 'Update channel')" style="width: 8rem"
            :options="[{ value: 'stable', label: text('stable', 'Stable') }, { value: 'beta', label: 'Beta' }]" />
        </template>
        <template #trailing><IconChevronRight /></template>
      </CatalogRow>
    </ul>
  </div>
</template>
