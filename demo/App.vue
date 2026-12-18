<script setup lang="ts">
import { computed, defineAsyncComponent, nextTick, onBeforeUnmount, onMounted, provide, reactive, ref, watch } from 'vue';
import { routeLocationKey, type RouteLocationNormalizedLoaded } from 'vue-router';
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
const searchInput = ref<HTMLInputElement | null>(null);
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
const currentCategory = computed(() => categories.find(item => item.id === category.value)?.label ?? 'Todos');
const route = reactive({ fullPath: '' });
provide(routeLocationKey, route as RouteLocationNormalizedLoaded);
watch([hash, category, page, search], () => { route.fullPath = `${hash.value}|${category.value}|${page.value}|${search.value}`; }, { immediate: true });

function updateHash() { hash.value = currentHash(); resetKey.value = 0; }
async function onKey(event: KeyboardEvent) {
  if (event.key === 'Escape') mobileMenu.value = false;
  if (event.key === '/' && !(event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement)) {
    event.preventDefault();
    if (matchMedia('(max-width: 700px)').matches) mobileMenu.value = true;
    await nextTick();
    searchInput.value?.focus();
  }
}
function onResize() { mobileMenu.value = false; }
function selectCategory(id: string) {
  category.value = id;
  page.value = 1;
  mobileMenu.value = false;
  if (selectedId.value) location.hash = '#componentes';
}
function toggleTheme() { theme.value = theme.value === 'dark' ? 'light' : 'dark'; }
watch(theme, value => { document.documentElement.dataset.theme = value; }, { immediate: true });
watch(search, () => { page.value = 1; });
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
    <aside class="rail" :class="{ 'rail--open': mobileMenu }" aria-label="Navegación de componentes">
      <div class="rail__brand">
        <a href="#componentes" class="brand" aria-label="Remake UI, inicio">
          <svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M3 4h11l3 5 3-5h9v24h-9V16l-4 6-4-6v12H3V4Z" fill="currentColor" /><path d="M14 4h6l-3 5-3-5Z" fill="#A9BEFF" /></svg>
          <span>remake<span>ui</span></span>
        </a>
        <button class="rail__close" type="button" aria-label="Cerrar navegación" @click="mobileMenu = false">×</button>
      </div>
      <div class="rail__caption">BIBLIOTECA DE COMPONENTES</div>
      <label class="search">
        <span aria-hidden="true">⌕</span>
        <input ref="searchInput" v-model="search" type="search" placeholder="Buscar componente..." aria-label="Buscar componente" />
        <kbd>/</kbd>
      </label>
      <p class="rail__heading">EXPLORAR</p>
      <nav class="rail__nav">
        <button type="button" :class="{ active: category === 'all' }" @click="selectCategory('all')"><span class="nav-icon">◫</span>Todos <span class="nav-count">{{ entries.length }}</span></button>
        <button v-for="item in categories" :key="item.id" type="button" :class="{ active: category === item.id }" @click="selectCategory(item.id)">
          <span class="nav-icon">{{ item.icon }}</span>{{ item.label }} <span class="nav-count">{{ counts[item.id] }}</span>
        </button>
      </nav>
      <div class="rail__bottom"><span class="status-dot"></span> KIT DE INTERFAZ <span>v0.1.0-dev.0</span></div>
    </aside>
    <button v-if="mobileMenu" class="rail-backdrop" type="button" aria-label="Cerrar navegación" @click="mobileMenu = false"></button>

    <div class="catalog-workspace">
      <header class="topbar">
        <div class="breadcrumbs">
          <button class="mobile-menu" type="button" aria-label="Abrir navegación" @click="mobileMenu = true">☰</button>
          <a href="#componentes">Biblioteca</a><span>/</span>
          <span>{{ selected ? selected.id : currentCategory }}</span>
        </div>
        <div class="topbar__right"><span class="topbar__note"><i></i> SISTEMA DE DISEÑO</span>
          <component :is="DesignDevtools" v-if="DesignDevtools" />
          <AppearanceControls v-model="appearance" />
          <button class="theme-toggle" type="button" :aria-label="theme === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'" @click="toggleTheme">
            <span aria-hidden="true">{{ theme === 'dark' ? '☼' : '☾' }}</span>
          </button>
        </div>
      </header>

      <main ref="content" class="content">
        <template v-if="selected">
          <a class="back-link" href="#componentes">← &nbsp; Volver a componentes</a>
          <div class="detail-heading">
            <div><div class="section-kicker">COMPONENTE <span>/</span> {{ selected.category === 'icons' ? 'ICONO' : 'VISTA INDIVIDUAL' }}</div>
              <h1>{{ selected.label }}<span class="heading-dot">.</span></h1>
              <p><code>{{ selected.id }}</code> <span v-if="appearance.source" class="source-pill" :class="{ 'source-pill--remake': selected.source === 'Remake UI' }">{{ selected.source }}</span></p>
            </div>
            <button class="quiet-button" type="button" @click="resetKey++">↻ &nbsp; Reiniciar muestra</button>
          </div>
          <section class="detail-card" aria-label="Vista previa del componente">
            <div class="detail-card__bar"><span>VISTA PREVIA</span><span><i></i> INTERACTIVA</span></div>
          <div class="detail-stage" :data-dots="appearance.dots" :style="previewStyle"><Preview :key="`${selected.id}-${resetKey}`" :entry="selected" :data-size="selected.size" detail /></div>
          </section>
          <div class="detail-info"><span>01 / MUESTRA REAL</span><p>Interactúa con el componente para explorar su comportamiento.</p></div>
          <div class="detail-nav">
            <a v-if="neighbours.previous" :href="`#/component/${neighbours.previous.id}`">← &nbsp; {{ neighbours.previous.label }}</a><span v-else></span>
            <a v-if="neighbours.next" :href="`#/component/${neighbours.next.id}`">{{ neighbours.next.label }} &nbsp; →</a>
          </div>
        </template>
        <template v-else-if="selectedId">
          <h1>Componente no encontrado<span class="heading-dot">.</span></h1>
          <a class="back-link" href="#componentes">← Volver a componentes</a>
        </template>
        <template v-else>
          <div class="overview-heading"><div><div class="section-kicker">REMAKE UI <span>/</span> CATÁLOGO</div>
            <h1>Componentes<span class="heading-dot">.</span></h1>
            <p>Las piezas para crear experiencias, juntas en un solo lugar.</p></div>
            <div class="total-count"><strong>{{ entries.length }}</strong><span>COMPONENTES<br />EN LA BIBLIOTECA</span></div>
          </div>
          <div class="list-heading"><div><span class="section-indicator"></span><strong>{{ currentCategory }}</strong><span>{{ filtered.length }} resultados</span></div><span class="list-heading__hint">MUESTRAS INTERACTIVAS</span></div>
          <div v-if="visibleEntries.length" class="cards" :class="{ 'cards--icons': iconGrid }" :style="iconGrid ? undefined : { gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }">
            <article v-for="{ entry, span } in packedEntries" :key="entry.id" class="card" :data-size="entry.size" :style="iconGrid ? undefined : { gridColumn: `span ${span}` }">
              <div class="card-stage" :data-dots="appearance.dots" :style="previewStyle"><Preview :entry="entry" /></div>
              <div class="card-footer"><div><h2>{{ entry.label }}</h2><p>{{ entry.id }}</p></div>
                <span v-if="appearance.source" class="card-source" :class="{ 'card-source--remake': entry.source === 'Remake UI' }">{{ entry.source }}</span>
                <a :href="`#/component/${entry.id}`" :data-entry="entry.id" :aria-label="`Ver ${entry.label}`" class="card-link">↗</a>
              </div>
            </article>
          </div>
          <div v-else class="no-results">No hay componentes para «{{ search }}».</div>
          <div class="pagination"><span>Mostrando {{ visibleEntries.length }} de {{ filtered.length }}</span><div>
            <button type="button" :disabled="page <= 1" aria-label="Página anterior" @click="page--">←</button>
            <span>{{ page }} / {{ pages }}</span>
            <button type="button" :disabled="page >= pages" aria-label="Página siguiente" @click="page++">→</button>
          </div></div>
        </template>
      </main>
      <footer class="footer"><span>REMAKE UI <b> / </b> SISTEMA DE DISEÑO</span><span>HECHO PARA CONSTRUIR <b>✳</b></span></footer>
    </div>
  </div>
</template>
