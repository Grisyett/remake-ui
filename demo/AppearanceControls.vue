<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { Button, Disclosure } from '../src';
import { defaultAppearance, exportAppearanceCss, importAppearanceCss, parseAppearance, type Appearance } from './appearance';

const settings = defineModel<Appearance>({ required: true });
const props = defineProps<{ theme: 'dark' | 'light' }>();
const root = ref<HTMLElement | null>(null);
const trigger = ref<InstanceType<typeof Button> | null>(null);
const open = ref(false);
const copied = ref('');
const transfer = ref('');
const presetName = ref('');
const presets = ref<{ name: string; settings: Appearance }[]>([]);
const swatches = ['#6d8cf0', '#7c3aed', '#eab308', '#10b981', '#e45565'];
const surfaceLabels = { app: 'Aplicación', panel: 'Panel', card: 'Tarjeta', control: 'Control' } as const;
const builtins: { name: string; settings: Appearance }[] = [
  { name: 'Predeterminado', settings: defaultAppearance() },
  { name: 'Claro', settings: { ...defaultAppearance(), mode: 'light', accent: '#5b52d6' } },
  { name: 'Compacto', settings: { ...defaultAppearance(), density: 'compact' } },
];
watch(settings, () => { copied.value = ''; }, { deep: true, flush: 'sync' });
watch(() => props.theme, () => { copied.value = ''; }, { flush: 'sync' });
function reset() { settings.value = defaultAppearance(); }
async function copyTokens() {
  try { await navigator.clipboard.writeText(exportAppearanceCss(settings.value, props.theme)); copied.value = 'Tokens copiados'; }
  catch { copied.value = 'No se pudo copiar'; }
}
function persistPresets() {
  try { localStorage.setItem('remake-ui:appearance-presets:v1', JSON.stringify(presets.value)); }
  catch { copied.value = 'No se pudieron guardar los ajustes'; }
}
function savePreset() {
  const name = presetName.value.trim().slice(0, 60);
  if (!name) { copied.value = 'Escribe un nombre'; return; }
  presets.value = [...presets.value.filter(item => item.name !== name), { name, settings: parseAppearance(settings.value) }];
  persistPresets();
  presetName.value = '';
  copied.value = 'Ajuste guardado';
}
function applyPreset(preset: Appearance) { settings.value = parseAppearance(preset); }
function deletePreset(name: string) { presets.value = presets.value.filter(item => item.name !== name); persistPresets(); }
function exportJson() { transfer.value = JSON.stringify(settings.value, null, 2); copied.value = 'JSON preparado'; }
function importText() {
  try {
    settings.value = transfer.value.trimStart().startsWith('/*') ? importAppearanceCss(transfer.value.trim()) : parseAppearance(JSON.parse(transfer.value));
    copied.value = 'Apariencia importada';
  } catch { copied.value = 'No se pudo importar: formato o valores inválidos'; }
}
async function importFile(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0];
  if (!file) return;
  if (file.size > 100_000) { copied.value = 'El archivo es demasiado grande'; return; }
  try { transfer.value = await file.text(); importText(); } catch { copied.value = 'No se pudo leer el archivo'; }
  (event.target as HTMLInputElement).value = '';
}
function outside(event: PointerEvent) { if (root.value && !root.value.contains(event.target as Node)) open.value = false; }
function key(event: KeyboardEvent) {
  if (event.key === 'Escape' && open.value) { open.value = false; trigger.value?.$el.focus(); }
}
onMounted(() => {
  document.addEventListener('pointerdown', outside); document.addEventListener('keydown', key);
  try {
    const saved: unknown = JSON.parse(localStorage.getItem('remake-ui:appearance-presets:v1') ?? '[]');
    if (Array.isArray(saved)) presets.value = saved.slice(0, 50).map(item => {
      if (typeof item?.name !== 'string' || !item.name.trim() || item.name.length > 60) throw new Error();
      return { name: item.name, settings: parseAppearance(item.settings) };
    });
  } catch { presets.value = []; }
});
onBeforeUnmount(() => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', key); });
</script>

<template>
  <div ref="root" class="appearance">
    <Button ref="trigger" class="appearance__trigger" size="sm" :aria-expanded="open" aria-controls="appearance-panel" @click="open = !open">Apariencia</Button>
    <section v-if="open" id="appearance-panel" class="appearance__panel" aria-label="Apariencia de la galería">
      <div class="appearance__heading"><strong>Apariencia</strong><Button size="sm" variant="ghost" @click="reset">Restablecer</Button></div>
      <p>Personaliza la galería y sus muestras sin modificar los componentes.</p>
      <label>Tema<select v-model="settings.mode"><option value="dark">Oscuro</option><option value="light">Claro</option><option value="system">Sistema</option></select></label>
      <label>Densidad<select v-model="settings.density"><option value="compact">Compacta</option><option value="normal">Normal</option><option value="spacious">Amplia</option><option value="custom">Personalizada</option></select></label>
      <label v-if="settings.density === 'custom'">Altura <span>{{ settings.height }} px</span><input v-model.number="settings.height" type="range" min="24" max="48" /></label>
      <label>Radio <span>{{ settings.radius }} px</span><input v-model.number="settings.radius" type="range" min="0" max="24" /></label>
      <label class="appearance__color">Color de acento<input v-model="settings.accent" type="color" aria-label="Color de acento" /></label>
      <div class="appearance__swatches" aria-label="Colores de acento"><button v-for="color in swatches" :key="color" type="button" :style="{ background: color }" :aria-label="`Acento ${color}`" :aria-pressed="settings.accent === color" @click="settings.accent = color"></button></div>
      <label class="appearance__check"><input v-model="settings.dots" type="checkbox" /> Fondo de puntos</label>
      <label class="appearance__check"><input v-model="settings.source" type="checkbox" /> Mostrar origen</label>
      <Disclosure title="Superficies" dense><div v-for="(label, key) in surfaceLabels" :key="key" class="appearance__surface"><label>{{ label }}<input :value="settings.surfaces[key] ?? (theme === 'dark' ? '#24272e' : '#ffffff')" type="color" @input="settings.surfaces[key] = ($event.target as HTMLInputElement).value" /></label><Button size="sm" variant="ghost" :aria-label="`Restablecer ${label}`" @click="delete settings.surfaces[key]">Automático</Button></div></Disclosure>
      <Disclosure title="Tipografía" dense>
        <label>Familia<select v-model="settings.font"><option value="sans">Sans</option><option value="mono">Monoespaciada</option><option value="serif">Serif</option></select></label>
        <label>Tamaño {{ settings.fontSize }} px<input v-model.number="settings.fontSize" type="range" min="12" max="18" /></label>
        <label>Peso<select v-model.number="settings.weight"><option :value="400">Normal</option><option :value="500">Medio</option><option :value="600">Seminegrita</option></select></label>
      </Disclosure>
      <Disclosure title="Bordes, sombra y movimiento" dense>
        <label>Grosor {{ settings.borderWidth }} px<input v-model.number="settings.borderWidth" type="range" min="0" max="3" /></label>
        <label>Color de borde<input :value="settings.borderColor || '#888888'" type="color" @input="settings.borderColor = ($event.target as HTMLInputElement).value" /></label>
        <Button size="sm" variant="ghost" @click="settings.borderColor = ''">Color automático</Button>
        <label>Opacidad {{ settings.borderOpacity }} %<input v-model.number="settings.borderOpacity" type="range" min="0" max="100" /></label>
        <label>Sombra<select v-model="settings.shadow"><option value="none">Ninguna</option><option value="soft">Suave</option><option value="medium">Media</option><option value="raised">Elevada</option></select></label>
        <label>Movimiento<select v-model="settings.motion"><option value="none">Ninguno</option><option value="fast">Rápido</option><option value="normal">Normal</option></select></label>
      </Disclosure>
      <Disclosure title="Preajustes" dense>
        <div v-for="preset in builtins" :key="preset.name" class="appearance__preset"><span>{{ preset.name }}</span><Button size="sm" @click="applyPreset(preset.settings)">Aplicar</Button></div>
        <div v-for="preset in presets" :key="preset.name" class="appearance__preset"><span>{{ preset.name }}</span><Button size="sm" @click="applyPreset(preset.settings)">Aplicar</Button><Button size="sm" variant="ghost" :aria-label="`Eliminar ${preset.name}`" @click="deletePreset(preset.name)">Eliminar</Button></div>
        <label>Nombre<input v-model="presetName" maxlength="60" /></label><Button size="sm" @click="savePreset">Guardar ajuste</Button>
      </Disclosure>
      <Disclosure title="Importar o exportar" dense>
        <label>JSON o CSS<textarea v-model="transfer" rows="5" spellcheck="false"></textarea></label>
        <div class="appearance__actions"><Button size="sm" @click="exportJson">Exportar JSON</Button><Button size="sm" @click="importText">Importar texto</Button><Button size="sm" @click="copyTokens">Copiar tokens CSS</Button></div>
        <label>Importar archivo<input type="file" accept=".json,.css,application/json,text/css" @change="importFile" /></label>
      </Disclosure>
      <span class="appearance__copied" role="status">{{ copied }}</span>
    </section>
  </div>
</template>
