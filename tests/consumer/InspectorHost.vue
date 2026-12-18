<script setup lang="ts">
import { provide, reactive } from 'vue';
import { Button, ColorField, CompactSelect, Switch, TextField } from '@remakelive/ui';
import { IconButton, SpinBox, Tabs } from '@remakelive/ui/advanced';
import {
  IconArrowUpRight, IconChevronRight, IconClose, IconColumns, IconGrip, IconInspect,
  IconRedo, IconRefresh, IconRows, IconSliders, IconTree, IconUndo, IconSearch,
  IconLayers, IconCode, IconCopy, IconDistributeX, IconGrid, IconImage, IconPencil, IconResize,
} from '@remakelive/ui/icons';
import { DesignDevtools, designAdapterKey, designFields, type DesignAdapter } from '@remakelive/ui/devtools';
import '@remakelive/ui/devtools.css';
import Inspectable from './Inspectable.vue';

const messages: Record<string, string> = {
  'common.close': 'Close',
  'designDevtools.title': 'Design',
  'designDevtools.inspector': 'Design inspector',
  'designDevtools.pick': 'Inspect component',
  'designDevtools.fields.title': 'Title',
  'designDevtools.fields.variant': 'Variant',
};
const root = document.getElementById('root');
if (!root) throw new Error('Consumer root not found');
const adapter: DesignAdapter = {
  root,
  t: key => messages[key] ?? key,
  route: reactive({ fullPath: '/consumer' }),
  fields: designFields,
  components: {
    BaseButton: Button, BaseColorField: ColorField, BaseCompactSelect: CompactSelect,
    BaseIconButton: IconButton, BaseSpinBox: SpinBox, BaseSwitch: Switch, BaseTabs: Tabs, BaseTextField: TextField,
    IconArrowUpRight, IconChevronRight, IconClose, IconColumns, IconGrip, IconInspect,
    IconRedo, IconRefresh, IconRows, IconSliders, IconTree, IconUndo, IconSearch,
    IconLayers, IconCode, IconCopy, IconDistributeX, IconGrid, IconImage, IconPencil, IconResize,
  },
};
provide(designAdapterKey, adapter);
</script>

<template>
  <Inspectable title="Original title" />
  <DesignDevtools />
</template>
