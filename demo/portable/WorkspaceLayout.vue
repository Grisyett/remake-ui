<script setup lang="ts">
import { computed, ref } from 'vue';
import { Button, StatusBar, ConnectionStatus, WorkspaceLayout, WorkspaceNavigation, CatalogRow, Switch, ProfileHeader } from '@remakelive/ui';
import { IconChat, IconPuzzle } from '@remakelive/ui/icons';
import { useUiLocale } from '@remakelive/ui/advanced';

const { localizedText } = useUiLocale();
const text = (key: string, fallback: string) => localizedText({ i18key: 'workspace.' + key, default: fallback });
const current = ref('plugins');
const collapsed = ref(true);
const sections = computed(() => [{ id: 'workspace', label: text('navigation', 'Workspace'), items: [
  { id: 'feed', label: text('feed', 'Live feed'), icon: IconChat },
  { id: 'plugins', label: 'Plugins', icon: IconPuzzle },
] }]);
const plugins = ref([{ name: 'Process Audio', enabled: true }, { name: 'GlobalHotkeys', enabled: true }]);
</script>

<template>
  <WorkspaceLayout content-as="div" :close-label="text('collapse', 'Icons only')" style="width:100%;height:300px">
    <template #header>
      <Button size="sm" style="align-self:start" :pressed="collapsed" @click="collapsed = !collapsed">{{ text('collapse', 'Icons only') }}</Button>
    </template>
    <template #navigation>
      <WorkspaceNavigation :sections="sections" :current="current" :label="text('navigation', 'Workspace')" :collapsed="collapsed"
        :style="{ width: collapsed ? '52px' : 'min(180px, 42%)', flex: 'none' }" @select="current = $event" />
    </template>
    <ul v-if="current === 'plugins'" style="list-style:none;padding:0;margin:0;min-width:0;flex:1;overflow:auto">
      <CatalogRow v-for="plugin in plugins" :key="plugin.name" :title="plugin.name" :muted="!plugin.enabled">
        <template #leading><Switch v-model="plugin.enabled" :aria-label="plugin.name" /></template>
      </CatalogRow>
    </ul>
    <ProfileHeader v-else name="SonicBoom" handle="@sonicboom" style="align-self:start" />
    <template #footer><StatusBar><template #leading><ConnectionStatus tone="online" label="TikTok LIVE" /></template></StatusBar></template>
  </WorkspaceLayout>
</template>
