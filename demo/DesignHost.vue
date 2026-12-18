<script setup lang="ts">
import { provide } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute } from 'vue-router';
import { designFields as externalFields } from '@/shared/lib/design-props.ts';
import BaseButton from '@/shared/ui/button/BaseButton.vue';
import BaseIconButton from '@/shared/ui/button/BaseIconButton.vue';
import BaseCompactSelect from '@/shared/ui/combo-box/BaseCompactSelect.vue';
import BaseColorField from '@/shared/ui/color-field/BaseColorField.vue';
import BaseSpinBox from '@/shared/ui/spin-box/BaseSpinBox.vue';
import BaseSwitch from '@/shared/ui/switch/BaseSwitch.vue';
import BaseTabs from '@/shared/ui/tabs/BaseTabs.vue';
import BaseTextField from '@/shared/ui/text-field/BaseTextField.vue';
import IconArrowUpRight from '../packages/icons/icons/IconArrowUpRight.vue';
import IconChevronRight from '../packages/icons/icons/IconChevronRight.vue';
import IconClose from '../packages/icons/icons/IconClose.vue';
import IconColumns from '../packages/icons/icons/IconColumns.vue';
import IconGrip from '../packages/icons/icons/IconGrip.vue';
import IconInspect from '../packages/icons/icons/IconInspect.vue';
import IconRedo from '../packages/icons/icons/IconRedo.vue';
import IconRefresh from '../packages/icons/icons/IconRefresh.vue';
import IconRows from '../packages/icons/icons/IconRows.vue';
import IconSliders from '../packages/icons/icons/IconSliders.vue';
import IconTree from '../packages/icons/icons/IconTree.vue';
import IconUndo from '../packages/icons/icons/IconUndo.vue';
import IconSearch from '../packages/icons/icons/IconSearch.vue';
import IconLayers from '../packages/icons/icons/IconLayers.vue';
import IconCode from '../packages/icons/icons/IconCode.vue';
import IconCopy from '../packages/icons/icons/IconCopy.vue';
import IconDistributeX from '../packages/icons/icons/IconDistributeX.vue';
import IconGrid from '../packages/icons/icons/IconGrid.vue';
import IconImage from '../packages/icons/icons/IconImage.vue';
import IconPencil from '../packages/icons/icons/IconPencil.vue';
import IconResize from '../packages/icons/icons/IconResize.vue';
import { DesignDevtools, designAdapterKey, designFields } from '../packages/devtools';

const { t } = useI18n();
const route = useRoute();
provide(designAdapterKey, {
  t: key => t(key), route,
  fields: owner => { const local = designFields(owner); return local.length ? local : externalFields(owner); },
  components: {
    BaseButton, BaseIconButton, BaseCompactSelect, BaseColorField, BaseSpinBox, BaseSwitch, BaseTabs, BaseTextField,
    IconArrowUpRight, IconChevronRight, IconClose, IconColumns, IconGrip, IconInspect, IconRedo, IconRefresh,
    IconRows, IconSliders, IconTree, IconUndo, IconSearch, IconLayers, IconCode, IconCopy, IconDistributeX,
    IconGrid, IconImage, IconPencil, IconResize,
  },
});
</script>
<template><DesignDevtools /></template>
