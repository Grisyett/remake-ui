<script setup lang="ts">
import { useComponentMotion } from '../../../component-motion';
const componentMotion = useComponentMotion();
import { computed, ref, useId } from 'vue';
import IconChevronDown from '../../../../packages/icons/icons/IconChevronDown.vue';
import IconChevronRight from '../../../../packages/icons/icons/IconChevronRight.vue';

const props = withDefaults(defineProps<{
  title?: string;
  count?: number;
  initiallyOpen?: boolean;
  open?: boolean;
  inline?: boolean;
  dense?: boolean;
  toggleClass?: string;
}>(), { title: '', count: undefined, open: undefined, initiallyOpen: false, inline: false, dense: false, toggleClass: '' });

const emit = defineEmits<{ 'update:open': [value: boolean] }>();
const localOpen = ref(props.initiallyOpen);
const expanded = computed({
  get: () => props.open ?? localOpen.value,
  set: (value: boolean) => {
    localOpen.value = value;
    emit('update:open', value);
  },
});
const id = useId();
const toggleId = `${id}-toggle`;
</script>

<template>
  <component
    :is="inline ? 'span' : 'section'"
    class="base-disclosure" :data-rm-motion="componentMotion"
    :class="{ 'base-disclosure--inline': inline, 'base-disclosure--dense': dense }"
  >
    <button
      :id="toggleId"
      class="base-disclosure__toggle"
      :class="toggleClass"
      type="button"
      :aria-expanded="expanded"
      :aria-controls="id"
      @click="expanded = !expanded"
    >
      <IconChevronDown
        v-if="expanded"
        aria-hidden="true"
      />
      <IconChevronRight
        v-else
        aria-hidden="true"
      />
      <span class="base-disclosure__label"><slot name="summary">{{ title }}</slot></span>
      <span
        v-if="count !== undefined"
        class="base-disclosure__count"
      >{{ count }}</span>
    </button>
    <div
      :id="id"
      class="base-disclosure__body"
      :class="{ 'base-disclosure__body--closed': !expanded }"
      role="region"
      :aria-labelledby="toggleId"
      :aria-hidden="!expanded"
      :inert="!expanded"
    >
      <div class="base-disclosure__inner">
        <slot />
      </div>
    </div>
  </component>
</template>
