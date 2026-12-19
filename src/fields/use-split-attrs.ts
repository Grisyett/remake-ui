import { computed, useAttrs } from 'vue';

export function useSplitAttrs() {
  const attrs = useAttrs();
  const rootAttrs = computed(() => ({ class: attrs.class, style: attrs.style }));
  const controlAttrs = computed(() => {
    // Reading a key tracks Vue's attrs proxy even when the first render has no attributes.
    const { class: _class, style: _style, ...control } = attrs;
    return control;
  });
  return { rootAttrs, controlAttrs };
}
