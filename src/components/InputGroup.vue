<template>
  <div class="rm-input-group"><span v-if="$slots.prefix" class="rm-input-group__addon"><slot name="prefix" /></span><slot /><span v-if="$slots.suffix" class="rm-input-group__addon"><slot name="suffix" /></span></div>
</template>
