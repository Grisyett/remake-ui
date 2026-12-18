<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { Button, Drawer, JsonEditor } from '../../src';
import IconCode from '../../packages/icons/icons/IconCode.vue';
import IconCopy from '../../packages/icons/icons/IconCopy.vue';
import IconFile from '../../packages/icons/icons/IconFile.vue';
import { layoutCode, parseLayout, type Layout } from '../builder';
import type { Appearance } from '../appearance';

const { t } = useI18n();
const props = defineProps<{ layout: Layout; appearance: Appearance; theme: 'dark' | 'light' }>();
const emit = defineEmits<{ import: [layout: Layout] }>();
const open = defineModel<boolean>({ required: true });
const tab = ref<'vue' | 'json'>('vue');
const json = ref('');
const status = ref('');
const invalid = ref(false);
const code = computed(() => open.value ? layoutCode(props.layout, props.appearance, props.theme) : '');
watch(open, value => {
  if (value) { json.value = JSON.stringify(parseLayout(props.layout), null, 2); status.value = ''; invalid.value = false; }
});
function importJson() {
  try {
    if (json.value.length > 500_000) throw new Error();
    emit('import', parseLayout(JSON.parse(json.value)));
    invalid.value = false;
    status.value = t('builder.export.imported');
  } catch { invalid.value = true; status.value = t('builder.export.invalidJson'); }
}
async function copy() {
  try { await navigator.clipboard.writeText(tab.value === 'vue' ? code.value : json.value); status.value = t('builder.export.copied'); }
  catch { status.value = t('builder.export.copyFailed'); }
}
</script>

<template>
  <Drawer v-model="open" :title="$t('builder.export.title')" class="studio-drawer studio-drawer--export">
    <div class="studio-tabs" role="group" :aria-label="$t('builder.export.format')">
      <Button variant="ghost" :pressed="tab === 'vue'" @click="tab = 'vue'"><template #icon><IconCode /></template>Vue</Button>
      <Button variant="ghost" :pressed="tab === 'json'" @click="tab = 'json'"><template #icon><IconFile /></template>JSON</Button>
    </div>
    <div v-if="open" class="studio-export">
      <p class="studio-muted">{{ tab === 'vue' ? $t('builder.export.vueReady') : $t('builder.export.jsonHint') }}</p>
      <pre v-if="tab === 'vue'" tabindex="0" :aria-label="$t('builder.export.vueCode')">{{ code }}</pre>
      <JsonEditor v-else v-model="json" :label="$t('builder.export.jsonLabel')" :invalid="invalid" :rows="16" @update:model-value="invalid = false" />
      <div class="studio-export__actions"><Button variant="primary" @click="copy"><template #icon><IconCopy /></template>{{ tab === 'vue' ? $t('builder.export.copyVue') : $t('builder.export.copyJson') }}</Button><Button v-if="tab === 'json'" @click="importJson">{{ $t('builder.export.importDesign') }}</Button></div>
      <p role="status">{{ status }}</p>
    </div>
  </Drawer>
</template>
