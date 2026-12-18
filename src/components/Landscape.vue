<script setup lang="ts">
import { computed, useId } from 'vue';

const props = withDefaults(defineProps<{ palette?: 'mountain' | 'sunset' | 'forest'; label?: string }>(), { palette: 'mountain', label: 'Montañas al amanecer' });
const id = useId();
const palettes = {
  mountain: ['#35467f', '#8ab6c4', '#f4cfab', '#ffe0a5', '#a0bec9', '#688da6', '#436883', '#235166', '#153449'],
  sunset: ['#50385e', '#be7491', '#f4b68b', '#ffdd92', '#ca91a7', '#a76692', '#794d77', '#553e66', '#332a4d'],
  forest: ['#294a54', '#84aaa1', '#d5d9af', '#f8e6a4', '#9cbab0', '#699789', '#447c70', '#305c55', '#1e3e40'],
} as const;
const colors = computed(() => palettes[props.palette] ?? palettes.mountain);
</script>

<template>
  <svg class="rm-landscape" viewBox="0 0 700 200" xmlns="http://www.w3.org/2000/svg" :role="label ? 'img' : undefined" :aria-label="label || undefined" :aria-hidden="label ? undefined : true">
    <defs>
      <linearGradient :id="`${id}-sky`" x2="0" y2="1"><stop :stop-color="colors[0]" /><stop offset=".65" :stop-color="colors[1]" /><stop offset="1" :stop-color="colors[2]" /></linearGradient>
      <radialGradient :id="`${id}-glow`"><stop :stop-color="colors[3]" stop-opacity=".7" /><stop offset="1" :stop-color="colors[3]" stop-opacity="0" /></radialGradient>
      <linearGradient :id="`${id}-mist`" x2="1" y2="0"><stop :stop-color="colors[2]" stop-opacity="0" /><stop offset=".44" :stop-color="colors[2]" stop-opacity=".42" /><stop offset="1" :stop-color="colors[2]" stop-opacity="0" /></linearGradient>
    </defs>
    <path :fill="`url(#${id}-sky)`" d="M0 0h700v200H0z" />
    <ellipse cx="480" cy="69" rx="104" ry="70" :fill="`url(#${id}-glow)`" />
    <circle cx="480" cy="72" r="25" :fill="colors[3]" />
    <path :fill="colors[4]" d="m0 126 55-13 35-16 36 5 72-48 27 22 25 8 43 40 52-19 35-26 42 31 49 7 56 10 82-39 44 28 47-10v94H0Z" />
    <path fill="#fff" opacity=".24" d="m136 97 62-43 27 22 25 8 21 20-38-10-13-3-22 4 8-14-26 10-22 2Z" />
    <path :fill="colors[5]" d="m0 113 53 17 60 12 48-20 26 13 25 3 42 18 42-9 73-25 32 14 63 15 36-5 72-30 41 4 42 15 45 1v64H0Z" />
    <path :fill="`url(#${id}-mist)`" d="M0 145q158-18 340 7t360-8v12q-182 14-364 4t-336 0Z" />
    <path :fill="colors[6]" d="m0 133 52 12 65 29 58 4 47-17 79 9 45-8 69 12 59-4 52-10 61-6 48-21 65 2v65H0Z" />
    <path :fill="colors[7]" d="M0 154q40 2 80 23t132 9q76 10 137 3t142-4q63 0 126-27 39-14 83-4v46H0Z" />
    <path :fill="colors[8]" d="M0 180q67-8 153 13t182 7H0Zm700-12q-49-4-94 17t-127 15h221Z" />
    <path :fill="colors[8]" d="m33 181 8-17h-4l6-11h-3l7-13 7 13h-3l6 11h-4l8 17h-12v10h-4v-10Zm593 7 5-12h-3l5-9h-3l7-13 7 13h-3l5 9h-3l5 12Z" />
    <path d="M554 58q5-4 9 1 4-4 9-1m-28 14q3-3 6 1 3-3 6-1m29-30q3-3 6 1 3-3 6-1" fill="none" :stroke="colors[0]" stroke-width="1.35" stroke-linecap="round" opacity=".8" />
  </svg>
</template>
