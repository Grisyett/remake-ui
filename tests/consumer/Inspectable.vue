<script setup lang="ts">
import { useDesignProps } from '@remakelive/ui/devtools';

const props = defineProps<{ title: string }>();
const visual = useDesignProps(props, { title: 'text' });
</script>

<template>
  <button type="button" data-testid="inspect-target">{{ visual.title }}</button>
</template>
