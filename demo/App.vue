<script setup lang="ts">
import { computed, defineAsyncComponent, nextTick, onBeforeUnmount, onMounted, provide, reactive, ref, watch } from 'vue';
import { routeLocationKey, type RouteLocationNormalizedLoaded } from 'vue-router';
import { Button, Card, EmptyState, NavigationList, SearchInput } from '../src';
import Preview from './Preview.vue';
import { categories, entries } from './catalog';
import { packRows } from './packRows';
import AppearanceControls from './AppearanceControls.vue';
import { appearanceTokens, defaultAppearance } from './appearance';

const DesignDevtools = import.meta.env.DEV ? defineAsyncComponent(() => import('@/app/design-devtools/DesignDevtools.vue')) : null;

const search = ref('');
const category = ref('all');
const page = ref(1);
const theme = ref<'dark' | 'light'>('dark');
const mobileMenu = ref(false);
const isMobile = ref(matchMedia('(max-width: 700px)').matches);
const searchInput = ref<InstanceType<typeof SearchInput> | null>(null);
const menuButton = ref<InstanceType<typeof Button> | null>(null);
const heading = ref<HTMLElement | null>(null);
const content = ref<HTMLElement | null>(null);
const contentWidth = ref(0);
const columns = computed(() => Math.max(1, Math.floor((contentWidth.value + 15) / 285)));
const appearance = ref(defaultAppearance());
const previewStyle = computed(() => appearanceTokens(appearance.value));
let contentObserver: ResizeObserver | undefined;
function currentHash() {
  if (location.hash === '#/component/BaseCompactSelect') history.replaceState(null, '', '#/component/BaseComboBox');
  return location.hash;
}
const hash = ref(currentHash());
const resetKey = ref(0);
const counts = computed(() => Object.fromEntries(categories.map(item => [item.id, entries.filter(entry => entry.category === item.id).length])));
const navigation = computed(() => [{ id: 'all', label: 'Todos', count: entries.length }, ...categories.map(item => ({ id: item.id, label: item.label, count: counts.value[item.id] }))]);
const filtered = computed(() => {
  const query = search.value.trim().toLocaleLowerCase('es');
  return entries.filter(entry => (category.value === 'all' || entry.category === category.value)
    && (!query || `${entry.id} ${entry.label} ${entry.id.replace(/^Base/, '')}`.toLocaleLowerCase('es').includes(query)));
});
const pageSize = computed(() => category.value === 'icons' ? 36 : 12);
const pages = computed(() => Math.max(1, Math.ceil(filtered.value.length / pageSize.value)));
const visibleEntries = computed(() => filtered.value.slice((page.value - 1) * pageSize.value, page.value * pageSize.value));
const iconGrid = computed(() => visibleEntries.value.length > 0 && visibleEntries.value.every(entry => entry.category === 'icons'));
const packedEntries = computed(() => iconGrid.value
  ? visibleEntries.value.map(entry => ({ entry, span: 1 }))
  : packRows(visibleEntries.value, columns.value));
const selectedId = computed(() => hash.value.startsWith('#/component/') ? hash.value.slice('#/component/'.length) : '');
const selected = computed(() => entries.find(entry => entry.id === selectedId.value));
const neighbours = computed(() => {
  const source = filtered.value.some(entry => entry.id === selectedId.value) ? filtered.value : entries;
  const list = Array.from({ length: Math.ceil(source.length / pageSize.value) }, (_, pageIndex) => {
    const slice = source.slice(pageIndex * pageSize.value, (pageIndex + 1) * pageSize.value);
    return slice.every(entry => entry.category === 'icons') ? slice : packRows(slice, columns.value).map(item => item.entry);
  }).flat();
  const index = list.findIndex(entry => entry.id === selectedId.value);
  return { previous: list[index - 1], next: list[index + 1] };
});
const currentCategory = computed(() => categories.find(item => item.id === category.value)?.label ?? 'Componentes');
const route = reactive({ fullPath: '' });
provide(routeLocationKey, route as RouteLocationNormalizedLoaded);
watch([hash, category, page, search], () => { route.fullPath = `${hash.value}|${category.value}|${page.value}|${search.value}`; }, { immediate: true });

function updateHash() { hash.value = currentHash(); resetKey.value = 0; }
async function openMenu() {
  mobileMenu.value = true;
  await nextTick();
  searchInput.value?.focus();
}
function closeMenu() {
  mobileMenu.value = false;
  void nextTick(() => menuButton.value?.$el.focus());
}
async function onKey(event: KeyboardEvent) {
  if (event.key === 'Escape' && !event.isComposing && mobileMenu.value) closeMenu();
  const target = event.target;
  if (event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey && !event.isComposing && !event.defaultPrevented
      && !(target instanceof Element && target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])'))) {
    event.preventDefault();
    if (isMobile.value) await openMenu();
    else searchInput.value?.focus();
  }
}
function onResize() {
  const mobile = matchMedia('(max-width: 700px)').matches;
  if (mobile !== isMobile.value) mobileMenu.value = false;
  isMobile.value = mobile;
}
function submitSearch(event: KeyboardEvent) {
  if (isMobile.value && !event.isComposing && event.target instanceof HTMLInputElement) {
    mobileMenu.value = false;
    void nextTick(() => heading.value?.focus());
  }
}
function selectCategory(id: string) {
  category.value = id;
  page.value = 1;
  mobileMenu.value = false;
  if (selectedId.value) location.hash = '#componentes';
}
function toggleTheme() { theme.value = theme.value === 'dark' ? 'light' : 'dark'; }
watch(theme, value => { document.documentElement.dataset.theme = value; }, { immediate: true });
watch(search, () => { page.value = 1; if (selectedId.value) location.hash = '#componentes'; });
watch(selectedId, id => {
  const index = filtered.value.findIndex(entry => entry.id === id);
  if (index >= 0) page.value = Math.floor(index / pageSize.value) + 1;
}, { immediate: true });
onMounted(() => {
  window.addEventListener('hashchange', updateHash); window.addEventListener('keydown', onKey); window.addEventListener('resize', onResize);
  if (content.value) {
    contentObserver = new ResizeObserver(items => { contentWidth.value = items[0]?.contentRect.width ?? 0; });
    contentObserver.observe(content.value);
  }
});
onBeforeUnmount(() => { window.removeEventListener('hashchange', updateHash); window.removeEventListener('keydown', onKey); window.removeEventListener('resize', onResize); contentObserver?.disconnect(); });
</script>

<template>
  <div class="rm-theme explorer" :data-theme="theme">
    <aside class="rail" :class="{ 'rail--open': mobileMenu }" :inert="isMobile && !mobileMenu" aria-label="Navegación de componentes">
      <div class="rail__brand">
        <a href="#componentes" class="brand" aria-label="Remake UI, inicio">
          <svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M3 4h11l3 5 3-5h9v24h-9V16l-4 6-4-6v12H3V4Z" fill="currentColor" /><path d="M14 4h6l-3 5-3-5Z" fill="#A9BEFF" /></svg>
          <span>remake<span>ui</span></span>
        </a>
        <Button class="rail__close" variant="ghost" aria-label="Cerrar navegación" @click="closeMenu"><template #icon><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15" /></svg></template></Button>
      </div>
      <SearchInput ref="searchInput" v-model="search" class="rail__search" label="Buscar componente" clear-label="Borrar búsqueda" placeholder="Buscar componente..." shortcut="/" @keydown.enter="submitSearch" />
      <NavigationList :model-value="category" class="rail__nav" :items="navigation" label="Categorías" @select="selectCategory" />
    </aside>
    <button v-if="mobileMenu" class="rail-backdrop" type="button" aria-label="Cerrar navegación" @click="closeMenu"></button>

    <div class="catalog-workspace">
      <header class="topbar">
        <div class="topbar__title">
          <Button ref="menuButton" class="mobile-menu" variant="ghost" aria-label="Abrir navegación" @click="openMenu"><template #icon><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M3 5h14M3 10h14M3 15h14" /></svg></template></Button>
          <h1 v-if="!selected && !selectedId" ref="heading" tabindex="-1">{{ currentCategory }}</h1><span v-else>{{ currentCategory }}</span>
          <span v-if="!selectedId" class="topbar__count">{{ filtered.length }}</span>
        </div>
        <div class="topbar__right">
          <span v-if="DesignDevtools" class="design-action"><component :is="DesignDevtools" /></span>
          <AppearanceControls v-model="appearance" />
          <Button class="theme-toggle" variant="ghost" :aria-label="theme === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'" @click="toggleTheme"><template #icon>
            <svg v-if="theme === 'dark'" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><circle cx="10" cy="10" r="3.5" /><path d="M10 1.5v2M10 16.5v2M1.5 10h2M16.5 10h2M4 4l1.4 1.4m9.2 9.2L16 16M16 4l-1.4 1.4M5.4 14.6 4 16" /></svg>
            <svg v-else viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16.8 12.4A7.2 7.2 0 0 1 7.6 3.2 7.2 7.2 0 1 0 16.8 12.4Z" /></svg>
          </template></Button>
        </div>
      </header>

      <main ref="content" class="content">
        <template v-if="selected">
          <a class="back-link" href="#componentes">← &nbsp; Volver a componentes</a>
          <div class="detail-heading">
            <div><h1>{{ selected.label }}</h1>
              <p><code>{{ selected.id }}</code> <span v-if="appearance.source" class="source-pill" :class="{ 'source-pill--remake': selected.source === 'Remake UI' }">{{ selected.source }}</span></p>
            </div>
            <Button class="quiet-button" size="sm" @click="resetKey++">Reiniciar muestra</Button>
          </div>
          <Card as="section" flush class="detail-card" aria-label="Vista previa del componente">
            <div class="detail-stage" :data-dots="appearance.dots" :style="previewStyle"><Preview :key="`${selected.id}-${resetKey}`" :entry="selected" :data-size="selected.size" detail /></div>
          </Card>
          <div class="detail-nav">
            <a v-if="neighbours.previous" :href="`#/component/${neighbours.previous.id}`">← &nbsp; {{ neighbours.previous.label }}</a><span v-else></span>
            <a v-if="neighbours.next" :href="`#/component/${neighbours.next.id}`">{{ neighbours.next.label }} &nbsp; →</a>
          </div>
        </template>
        <template v-else-if="selectedId">
          <h1>Componente no encontrado</h1>
          <a class="back-link" href="#componentes">← Volver a componentes</a>
        </template>
        <template v-else>
          <div v-if="visibleEntries.length" class="cards" :class="{ 'cards--icons': iconGrid }" :style="iconGrid ? undefined : { gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }">
            <Card v-for="{ entry, span } in packedEntries" :key="entry.id" flush class="card" :data-size="entry.size" :style="iconGrid ? undefined : { gridColumn: `span ${span}` }">
              <div class="card-stage" :data-dots="appearance.dots" :style="previewStyle"><Preview :entry="entry" /></div>
              <template #footer>
                <a :href="`#/component/${entry.id}`" :data-entry="entry.id" :aria-label="`Ver ${entry.label}`" class="card-link">
                  <span class="card-link__copy"><strong>{{ entry.label }}</strong><small>{{ entry.id }}</small></span>
                  <span v-if="appearance.source" class="card-source" :class="{ 'card-source--remake': entry.source === 'Remake UI' }">{{ entry.source }}</span>
                  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 15 15 5M7 5h8v8" /></svg>
                </a>
              </template>
            </Card>
          </div>
          <EmptyState v-else class="no-results" title="Sin resultados" :description="`No hay componentes para «${search}».`" />
          <div class="pagination"><span>Mostrando {{ visibleEntries.length }} de {{ filtered.length }}</span><div>
            <Button size="sm" :disabled="page <= 1" aria-label="Página anterior" @click="page--"><template #icon><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 5-5 5 5 5" /></svg></template></Button>
            <span>{{ page }} / {{ pages }}</span>
            <Button size="sm" :disabled="page >= pages" aria-label="Página siguiente" @click="page++"><template #icon><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m8 5 5 5-5 5" /></svg></template></Button>
          </div></div>
        </template>
      </main>
    </div>
  </div>
</template>
