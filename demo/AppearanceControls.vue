<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { appearanceTokens, defaultAppearance, type Appearance } from './appearance';

const settings = defineModel<Appearance>({ required: true });
const root = ref<HTMLElement | null>(null);
const trigger = ref<HTMLButtonElement | null>(null);
const open = ref(false);
const copied = ref('');
const tokens = computed(() => Object.entries(appearanceTokens(settings.value)).map(([key, value]) => `${key}: ${value};`).join('\n'));
watch(settings, () => { copied.value = ''; }, { deep: true });
function reset() { settings.value = defaultAppearance(); }
async function copyTokens() {
  try { await navigator.clipboard.writeText(tokens.value); copied.value = 'Tokens copiados'; }
  catch { copied.value = 'No se pudo copiar'; }
}
function outside(event: PointerEvent) { if (root.value && !root.value.contains(event.target as Node)) open.value = false; }
function key(event: KeyboardEvent) {
  if (event.key === 'Escape' && open.value) { open.value = false; trigger.value?.focus(); }
}
onMounted(() => { document.addEventListener('pointerdown', outside); document.addEventListener('keydown', key); });
onBeforeUnmount(() => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', key); });
</script>

<template>
  <div ref="root" class="appearance">
    <button ref="trigger" class="appearance__trigger" type="button" :aria-expanded="open" aria-controls="appearance-panel" @click="open = !open">◈ <span>Apariencia</span></button>
    <section v-if="open" id="appearance-panel" class="appearance__panel" aria-label="Apariencia de las muestras">
      <div class="appearance__heading"><strong>Apariencia</strong><button type="button" @click="reset">Restablecer</button></div>
      <p>Personaliza las muestras sin modificar los componentes.</p>
      <label>Densidad<select v-model="settings.density"><option value="compact">Compacta</option><option value="normal">Normal</option><option value="spacious">Amplia</option></select></label>
      <label>Radio <span>{{ settings.radius }} px</span><input v-model.number="settings.radius" type="range" min="0" max="20" /></label>
      <label class="appearance__color">Color de acento<input v-model="settings.accent" type="color" aria-label="Color de acento" /></label>
      <label class="appearance__check"><input v-model="settings.dots" type="checkbox" /> Fondo de puntos</label>
      <label class="appearance__check"><input v-model="settings.source" type="checkbox" /> Mostrar origen</label>
      <button class="appearance__copy" type="button" @click="copyTokens">Copiar tokens CSS</button><span class="appearance__copied" role="status">{{ copied }}</span>
    </section>
  </div>
</template>
