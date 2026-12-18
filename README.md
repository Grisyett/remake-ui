# Paquetes internos y constructor

Abre **Constructor** en la galería para editar la tarjeta de viaje de ejemplo o empezar en blanco desde **Opciones del proyecto**. Inserta bloques desde la biblioteca y reordénalos arrastrando o con `Alt` + `↑` / `↓` en **Capas**. **Propiedades** modifica el bloque seleccionado y **Lienzo** ajusta su distribución. Usa **Vista previa** para interactuar con el diseño sin los paneles de edición.

**Guardar** escribe el diseño en el navegador; hasta entonces los cambios se conservan al volver a la galería durante la sesión. **Exportar** ofrece JSON editable y un componente Vue con los bloques portables y los tokens de apariencia actuales. La importación valida los datos y no ejecuta HTML.

`packages/tokens`, `packages/icons`, `packages/themes` y `packages/devtools` son paquetes privados consumidos como fuente. El inspector necesita un adaptador Vue con controles, traducción, ruta y búsqueda de propiedades, además de estilos compatibles; la galería proporciona su adaptador de desarrollo.

# Componentes adicionales

La biblioteca incluye componentes portables de formularios, navegación, superposiciones, estados y datos, por ejemplo `Dropdown`, `Drawer`, `PasswordInput`, `DataTable`, `ColorPicker`, `Disclosure` y `Landscape`. Se exportan desde `@remakelive/ui`; sus estilos se incluyen en `@remakelive/ui/styles.css`. La galería conserva los ejemplos de TikTools que aún no se han migrado.

# Temas y laboratorio

`packages/themes` (`@remakelive/themes`, fuente privada TypeScript) valida, importa y genera tokens de apariencia. La galería guarda los ajustes y preajustes en el almacenamiento local cuando está disponible; el modo sistema sigue la preferencia del dispositivo. Los CSS importados deben proceder de la exportación de la propia galería y coincidir con sus tokens; no se ejecutan reglas arbitrarias. Los colores de superficie personalizados pueden requerir una revisión manual de contraste de los colores semánticos.

En la ficha de un componente, el laboratorio permite variar el ancho, comparar temas, consultar eventos sin valores, revisar posibles etiquetas ausentes y copiar ejemplos. Los ejemplos de componentes que aún pertenecen a TikTools no son portables y solo muestran las propiedades. La revisión de accesibilidad es orientativa y no sustituye una auditoría.

# Remake UI

A small, framework-native collection of Vue primitives extracted from TikTools.
The examples below use `Button`, `Alert`, `EmptyState`, `Notification`, `JsonEditor`, `Card`, `SearchInput`, and `NavigationList`.

```vue
<script setup>
import { ref } from 'vue';
import { Button, Alert, EmptyState, Notification, Card, SearchInput, NavigationList } from '@remakelive/ui';
import '@remakelive/ui/styles.css';
const query = ref('');
const section = ref('projects');
const items = [{ id: 'projects', label: 'Projects', count: 3 }, { id: 'shared', label: 'Shared' }];
</script>

<template>
  <div class="rm-theme">
    <Button variant="primary">Create project</Button>
    <Alert tone="info" title="Ready">Your workspace is ready.</Alert>
    <EmptyState title="Nothing here yet" description="Create your first item." />
    <Notification title="Saved" message="Your changes are ready." tone="ok" dismiss-label="Dismiss" />
    <SearchInput v-model="query" label="Search" clear-label="Clear search" placeholder="Search projects" />
    <NavigationList v-model="section" label="Sections" :items="items" />
    <Card><template #header>Project</template>Your work, in one place.<template #footer><Button>Open</Button></template></Card>
  </div>
</template>
```

The `.rm-theme` wrapper supplies the dark design tokens. Add `data-theme="light"`
to that wrapper for the light palette. Tokens are scoped to the wrapper, so the
package does not set theme variables or `color-scheme` on the document root.
The component recipes are also available as `@remakelive/ui/recipes.css`
and the theme tokens as `@remakelive/ui/tokens.css`.

For the local interactive gallery, run `bun install` and `bun run dev`.
Run `bun run build` to build the library and its Vue declarations.

The development gallery also requires a TikTools checkout with its dependencies
installed. The gallery's `node_modules` must resolve `pinia`, `vue-i18n`, and `vue-router`
alongside Vue and Vite; for local development it can be linked to that
checkout's `node_modules` instead of installing another copy. It uses
`../tt-remake-pilot/src/web` when available, otherwise
`../TikTools-app/src/web`. Set `TIKTOOLS_WEB_ROOT` to use another checkout.
The gallery uses that checkout's shared components and its Vue, Pinia, vue-i18n,
and vue-router development dependencies; they are not bundled into the UI library.
`bun run build:demo` builds the gallery separately into `dist-demo`.
Preview size metadata lets wide and full-width examples adapt to the gallery's
available space. The gallery's language selector is a local proposal: it changes
only its own sample sentence, not the catalog language.

The gallery's Apariencia controls customize gallery and preview tokens and save
local preferences. In development only, the design inspector can inspect presentation
props; the optional `presentationKey` adapter keeps the library independent of
TikTools. JSON example data, validation, and formatting controls are gallery-only;
`JsonEditor` itself exposes a raw text model and optional bounded highlighting.
The detail panel edits props locally for each preview and copies only changes as JSON.

MIT licensed. The pilot components and tokens originate in TikTools.
