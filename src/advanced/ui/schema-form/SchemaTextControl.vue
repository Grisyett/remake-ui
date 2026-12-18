<script setup lang="ts">
import type { Ref } from 'vue';
import { useUiLocale } from '../../locale';
import type { JsonValue } from '../../types';
import BaseTextArea from '../../../fields/TextArea.vue';
import BaseTextField from '../../../fields/TextField.vue';
import BaseIconButton from '../button/BaseIconButton.vue';
import BaseMenu from '../menu/BaseMenu.vue';
import type { MenuAction, MenuEntry } from '../menu/menu-types';
import IconPlus from '../../../../packages/icons/icons/IconPlus.vue';
import { parseJsonField } from './lib/schema-fields';
import type { SchemaFieldControlProps } from './lib/schema-control-props';
defineProps<Pick<SchemaFieldControlProps, 'field' | 'controlId' | 'invalid' | 'disabled' | 'icon'> & {
  text: string;
  variableItems: MenuEntry[];
  showVariables: boolean;
  variablesOpen: boolean;
  anchor: Ref<HTMLElement | null>;
}>();
const emit = defineEmits<{ update: [value: JsonValue]; variablesOpen: [value: boolean]; variable: [action: MenuAction] }>();
const { t } = useUiLocale();
</script>

<template>
  <span
    class="schema-control__text"
  >
    <BaseTextArea
      v-if="field.kind === 'json' || field.kind === 'textarea'"
      :id="controlId"
      class="schema-control__grow"
      :model-value="text"
      :rows="field.monospace ? 8 : 5"
      :monospace="field.monospace"
      :max-length="field.maxLength"
      :placeholder="field.placeholder"
      :invalid="invalid"
      :disabled="disabled"
      @update:model-value="emit('update', field.kind === 'json' ? parseJsonField($event, field) : $event)"
    />
    <BaseTextField
      v-else
      :id="controlId"
      class="schema-control__grow"
      :model-value="text"
      :placeholder="field.placeholder"
      :invalid="invalid"
      :disabled="disabled"
      @update:model-value="emit('update', $event)"
    >
      <template
        v-if="icon"
        #prefix
      >
        <component
          :is="icon"
          :size="14"
        />
      </template>
    </BaseTextField>
    <span
      v-if="showVariables"
      :ref="anchor"
    >
      <BaseIconButton
        :label="t('schemaForm.insertVariable')"
        variant="default"
        :disabled="disabled"
        @click="emit('variablesOpen', !variablesOpen)"
      >
        <IconPlus />
      </BaseIconButton>
    </span>
    <BaseMenu
      v-if="showVariables"
      :open="variablesOpen"
      :items="variableItems"
      :anchor="anchor.value"
      placement="bottom-end"
      @update:open="emit('variablesOpen', $event)"
      @select="emit('variable', $event)"
    />
  </span>
</template>
