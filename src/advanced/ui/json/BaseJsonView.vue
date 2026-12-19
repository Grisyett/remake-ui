<script setup lang="ts">
import { computed, isReactive, shallowRef, toRaw, watch } from 'vue';
import { useUiLocale } from '../../locale';
import BaseIconButton from '../button/BaseIconButton.vue';
import IconCheck from '../../../../packages/icons/icons/IconCheck.vue';
import IconCode from '../../../../packages/icons/icons/IconCode.vue';
import IconCollapseAll from '../../../../packages/icons/icons/IconCollapseAll.vue';
import IconCopy from '../../../../packages/icons/icons/IconCopy.vue';
import IconExpandAll from '../../../../packages/icons/icons/IconExpandAll.vue';
import IconTree from '../../../../packages/icons/icons/IconTree.vue';
import IconWrapText from '../../../../packages/icons/icons/IconWrapText.vue';
import { buildTree, DEFAULT_TREE_DEPTH, expandableIds, ROOT_ID } from './json-tree';
import { DEFAULT_MAX_CHARS, plainTextLines, prettyJson, tokenizeJson, type JsonLines } from './json-tokens';
import JsonTreeView from './JsonTreeView.vue';
import { useJsonCopy } from './use-json-copy';
import { parseJsonInput } from './json-input';

const props = withDefaults(
  defineProps<{
    /** Any JSON-serializable value. Ignored when `source` is given. */
    value?: unknown;
    /** Raw JSON text, copied verbatim unless sorting keys. Invalid JSON displays as plain text. */
    source?: string;
    /** Accessible name of the scrollable region. Defaults to a generic "JSON document". */
    label?: string;
    lineNumbers?: boolean;
    /** Show the code / tree switch. */
    switchable?: boolean;
    /** Show the copy button. */
    copyable?: boolean;
    /** CSS length (or pixels) after which the area scrolls. */
    maxHeight?: string | number;
    /** Lines kept before the output is cut with a notice. Defaults to 5000 code lines or 2000 tree rows. */
    maxLines?: number;
    maxChars?: number;
    /** Print object keys in code order so equal documents look identical. */
    sortKeys?: boolean;
    /** Deepest level the tree can expand; deeper containers stay summaries. */
    treeDepth?: number;
  }>(),
  {
    value: undefined,
    source: undefined,
    label: undefined,
    copyable: true,
    maxHeight: undefined,
    maxLines: undefined,
    maxChars: DEFAULT_MAX_CHARS,
    treeDepth: DEFAULT_TREE_DEPTH,
  },
);

const emit = defineEmits<{ copy: [text: string] }>();
const mode = defineModel<'code' | 'tree'>('mode', { default: 'code' });
const wrap = defineModel<boolean>('wrap', { default: true });
const { t } = useUiLocale();

const parsed = computed<{ ok: true; value: unknown } | { ok: false }>(() => {
  if (props.source === undefined) return { ok: true, value: props.value };
  const input = parseJsonInput(props.source);
  return input.error ? { ok: false } : { ok: true, value: input.value };
});
const limits = computed(() => ({ maxLines: props.maxLines, maxChars: props.maxChars, sortKeys: props.sortKeys }));
const shownMode = computed(() => (mode.value === 'tree' && parsed.value.ok ? 'tree' : 'code'));

// Tokenized only while the code view is on screen, and memoized by the computed cache.
const code = computed<JsonLines>(() => {
  if (shownMode.value !== 'code') return { lines: [], truncated: false, plain: false };
  return parsed.value.ok ? tokenizeJson(parsed.value.value, limits.value) : plainTextLines(props.source ?? '', limits.value);
});

const expanded = shallowRef<ReadonlySet<string>>(new Set([ROOT_ID]));
// Each document starts with just its root expanded.
watch([parsed, () => props.sortKeys], () => { expanded.value = new Set([ROOT_ID]); });
const identities = new WeakMap<object, number>();
let nextIdentity = 0;

function branchIdentity(source: object, parent: object, key: string): object | undefined {
  if (isReactive(source)) return toRaw(source);
  if (!isReactive(parent)) return;
  // Shallow collections and markRaw keep unproxied children. Use the original
  // data property without reading a getter or calling toJSON a second time.
  const stored = Object.getOwnPropertyDescriptor(toRaw(parent), key)?.value;
  if (stored && (typeof stored === 'object' || typeof stored === 'function')) return stored;
}

function treeOptions() {
  // Count occurrences afresh for each walk. Moving a branch within its parent
  // preserves expansion, while repeated references have independent controls.
  const occurrences = new Map<string, number>();
  function containerId(path: string, source: object, parent: object, key: string): string {
    const identity = branchIdentity(source, parent, key);
    if (!identity) return path;
    if (!identities.has(identity)) identities.set(identity, ++nextIdentity);
    const id = `${path.slice(0, path.lastIndexOf('/'))}/@${identities.get(identity)}`;
    const index = occurrences.get(id) ?? 0;
    occurrences.set(id, index + 1);
    return index ? `${id}#${index}` : id;
  }
  return { maxDepth: props.treeDepth, maxRows: props.maxLines, maxChars: props.maxChars, sortKeys: props.sortKeys, containerId };
}
const tree = computed(() => (shownMode.value === 'tree' && parsed.value.ok
  ? buildTree(parsed.value.value, { ...treeOptions(), expanded: expanded.value })
  : { rows: [], truncated: false }));
const truncated = computed(() => (shownMode.value === 'code' ? code.value.truncated : tree.value.truncated));
const digits = computed(() => String(Math.max(code.value.lines.length, 1)).length);
const maxHeightStyle = computed(() => (props.maxHeight === undefined ? undefined : { '--base-json-max-height': typeof props.maxHeight === 'number' ? `${props.maxHeight}px` : props.maxHeight }));

function toggle(id: string): void {
  const next = new Set(expanded.value);
  if (!next.delete(id)) next.add(id);
  expanded.value = next;
}
function expandAll(): void {
  if (parsed.value.ok) expanded.value = expandableIds(parsed.value.value, treeOptions());
}
function collapseAll(): void {
  expanded.value = new Set();
}

const { copied, failed, copy } = useJsonCopy(
  () => {
    if (props.source !== undefined && !props.sortKeys) return props.source;
    return parsed.value.ok ? prettyJson(parsed.value.value, { sortKeys: props.sortKeys }) : (props.source ?? '');
  },
  (text) => emit('copy', text),
);

</script>

<template>
  <div class="base-json">
    <div class="base-json__toolbar">
      <template v-if="switchable && parsed.ok">
        <BaseIconButton
          :label="t('jsonView.code')"
          size="sm"
          :pressed="shownMode === 'code'"
          @click="mode = 'code'"
        >
          <IconCode />
        </BaseIconButton>
        <BaseIconButton
          :label="t('jsonView.tree')"
          size="sm"
          :pressed="shownMode === 'tree'"
          @click="mode = 'tree'"
        >
          <IconTree />
        </BaseIconButton>
        <span class="base-json__divider" />
      </template>
      <template v-if="shownMode === 'tree'">
        <BaseIconButton
          :label="t('jsonView.expandAll')"
          :disabled="!tree.rows.some(row => row.expandable && !row.open)"
          size="sm"
          @click="expandAll"
        >
          <IconExpandAll />
        </BaseIconButton>
        <BaseIconButton
          :label="t('jsonView.collapseAll')"
          :disabled="!tree.rows.some(row => row.open)"
          size="sm"
          @click="collapseAll"
        >
          <IconCollapseAll />
        </BaseIconButton>
      </template>
      <BaseIconButton
        :label="t('jsonView.wrap')"
        size="sm"
        :pressed="wrap"
        @click="wrap = !wrap"
      >
        <IconWrapText />
      </BaseIconButton>
      <BaseIconButton
        v-if="copyable"
        :label="copied ? t('jsonView.copied') : t('jsonView.copy')"
        size="sm"
        @click="copy"
      >
        <IconCheck v-if="copied" />
        <IconCopy v-else />
      </BaseIconButton>
    </div>
    <p
      v-if="copyable"
      :class="failed ? 'base-json__notice base-json__notice--error' : 'base-json__status'"
      role="status"
    >{{ failed ? t('jsonView.copyFailed') : copied ? t('jsonView.copied') : '' }}</p>
    <div
      class="base-json__scroll"
      role="region"
      tabindex="0"
      :aria-label="label ?? t('jsonView.region')"
      :style="maxHeightStyle"
    >
      <pre
        v-if="shownMode === 'code'"
        class="base-json__code"
        :class="{ 'base-json__code--wrap': wrap, 'base-json__code--numbers': lineNumbers }"
        :style="{ '--json-digits': digits }"
      ><span
        v-for="(line, index) in code.lines"
        :key="index"
        class="base-json__line"
        :data-line="index + 1"
      ><template
        v-for="(token, at) in line"
        :key="at"
      ><span
        v-if="token.kind !== 'ws' && token.kind !== 'text'"
        :class="`json-token--${token.kind}`"
      >{{ token.text }}</span><template v-else>{{ token.text }}</template></template>{{ index < code.lines.length - 1 ? '\n' : '' }}</span></pre>
      <JsonTreeView
        v-else
        :rows="tree.rows"
        :wrap="wrap"
        @toggle="toggle"
      />
    </div>
    <p
      v-if="truncated"
      class="base-json__notice"
      role="status"
    >
      {{ t('jsonView.truncated') }}
    </p>
  </div>
</template>
