# Remake UI

A small, framework-native collection of Vue primitives extracted from TikTools.
This pilot includes `Button`, `Alert`, `EmptyState`, `Notification`, `JsonEditor`, `Card`, `SearchInput`, and `NavigationList`.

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

The gallery's Apariencia controls customize preview tokens without persisting
changes. In development only, TikTools Design Tools can inspect presentation
props; the optional `presentationKey` adapter keeps the library independent of
TikTools. JSON example data, validation, and formatting controls are gallery-only;
`JsonEditor` itself exposes a raw text model and optional bounded highlighting.

MIT licensed. The pilot components and tokens originate in TikTools.
