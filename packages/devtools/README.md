# @remakelive/devtools

Private Vue 3 source package adapted from TikTools (MIT; see LICENSE). Provide `designAdapterKey` with UI components, a translation function, a reactive route object and a component-field lookup. The host must also load compatible design utility styles. The package does not depend on TikTools, Vue Router or an i18n implementation.

Library consumers can register `useDesignProps` through their presentation adapter. The demo host falls back to TikTools field lookup for components still owned by TikTools. This inspector relies on Vue development component metadata and is intended for development only.
