<script setup lang="ts">
import { computed, ref } from 'vue';
import { WorkspaceNavigation, Switch } from '@remakelive/ui';
import { IconChat, IconChart, IconPuzzle, IconGear } from '@remakelive/ui/icons';
import { useUiLocale } from '@remakelive/ui/advanced';

const { localizedText } = useUiLocale();
const text = (key: string, fallback: string) => localizedText({ i18key: 'workspace.' + key, default: fallback });
const current = ref('feed');
const collapsed = ref(false);
const sections = computed(() => [{ id: 'workspace', label: text('navigation', 'Workspace'), items: [
  { id: 'feed', label: text('feed', 'Live feed'), icon: IconChat },
  { id: 'analytics', label: text('analytics', 'Analytics'), icon: IconChart },
  { id: 'plugins', label: 'Plugins', icon: IconPuzzle },
  { id: 'settings', label: text('settings', 'Settings'), icon: IconGear },
] }]);
</script>

<template>
  <div style="display:grid;gap:var(--space-4)">
    <Switch v-model="collapsed">{{ text('collapse', 'Icons only') }}</Switch>
    <WorkspaceNavigation :label="text('navigation', 'Workspace')" :sections="sections" :collapsed="collapsed"
      :current="current" @select="current = $event" :style="{ width: collapsed ? '56px' : '208px' }" />
  </div>
</template>
