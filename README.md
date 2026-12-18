# Remake UI

Remake UI is a Vue 3 component library extracted from TikTools. It provides accessible, themeable controls, layout primitives, overlays, feedback components and data displays. The gallery also includes a visual constructor for composing portable components.

## Install

The current development prerelease is available from [GitHub Releases](https://github.com/RemakeLive/remake-ui/releases/tag/v0.1.0-dev.0); it is not yet published to the npm registry.

```sh
npm install https://github.com/RemakeLive/remake-ui/releases/download/v0.1.0-dev.0/remakelive-ui-0.1.0-dev.0.tgz
```

The release tarball's SHA-256 is `a8cc13e6f314b97ab0fbc3fa6b59abaea98e9ed54ec6d7da1aa668c3ebdf5da3`. Vue `^3.5.0` is a peer dependency.

## Usage

Import the component stylesheet and wrap your interface in `.rm-theme`. Add `data-theme="light"` for the light palette; dark is the default.

```vue
<script setup>
import { ref } from 'vue';
import { Button, SearchInput, Card } from '@remakelive/ui';
import '@remakelive/ui/styles.css';

const query = ref('');
</script>

<template>
  <div class="rm-theme" data-theme="light">
    <Card>
      <template #header>Projects</template>
      <SearchInput v-model="query" label="Search projects" clear-label="Clear search" />
      <Button variant="primary">Create project</Button>
    </Card>
  </div>
</template>
```

The public package exports components such as `Button`, `Disclosure`, `Landscape`, `Dropdown`, `Drawer`, `DataTable`, and `ColorPicker`. Recipes and tokens can also be imported separately as `@remakelive/ui/recipes.css` and `@remakelive/ui/tokens.css`.

## Gallery and constructor

Explore the [gallery](https://remakelive.github.io/remake-ui/) or open the [visual builder](https://remakelive.github.io/remake-ui/#/builder).

Run `bun run dev` to explore the gallery locally. It requires a TikTools checkout and looks for `../tt-remake-pilot/src/web`, then `../TikTools-app/src/web`. Set `TIKTOOLS_WEB_ROOT` to choose another checkout. TikTools components used by the gallery are not bundled into the public UI library.

GitHub Pages builds the full gallery against TikTools commit `0d1634de59212e3a715e7bf0c47fe03a68d91277`. This pin keeps deployments reproducible; update it deliberately when the gallery is ready for a newer TikTools revision. To reproduce the Pages build, provide that revision under `.gallery-source/src/web` and run:

```sh
TIKTOOLS_WEB_ROOT="$PWD/.gallery-source/src/web" bun run build:demo --base=/remake-ui/
```

The base path applies only to the Pages build, not the library or local development.

Open the builder in the gallery to edit the travel card or start with a blank canvas from project options. Insert blocks, rearrange them by drag and drop or with `Alt` + arrow keys in Layers, and edit the selected block or canvas. Preview mode enables interaction without editing controls. Save stores a design locally; an unsaved draft is retained while navigating within the current session. Export produces validated JSON or a Vue component with the current appearance tokens. Imported JSON cannot execute HTML.

The gallery's Appearance panel stores local theme preferences. Its component playground supports property edits, theme comparison, code generation, event inspection and an advisory accessibility check. Examples still provided by TikTools are not portable.

`packages/tokens`, `packages/icons`, `packages/themes` and `packages/devtools` are private source packages used by this repository; they are not separate published npm packages. The development inspector needs an adapter for UI controls, translations, routes and property lookup; the gallery provides one.

## Development

```sh
bun install
bun test tests
bun run build
```

`bun run build` builds the standalone library and TypeScript declarations. `bun run build:demo` builds the gallery separately and requires the TikTools checkout described above.

## License

[MIT](LICENSE). The original components and tokens were extracted from TikTools.
