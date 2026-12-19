import { clipJsonText, jsonLimit } from './json-limits';
import {
  DEFAULT_MAX_CHARS,
  DEFAULT_MAX_LINE_CHARS,
  jsonChildren,
  resolveJsonValue,
  type JsonChild,
  type JsonContainer,
  type Resolved,
  type JsonToken,
} from './json-tokens';

/**
 * Pure model for the collapsible tree view: a flat list of visible rows derived from a value and the set
 * of expanded node ids. Ids are index paths ("$", "$/0", "$/0/3") so they are cheap and stable for the
 * same value. Everything is bounded (depth, children per node, total rows).
 */

export interface TreeOptions {
  /** Ids of expanded containers. */
  expanded: ReadonlySet<string>;
  /** Containers deeper than this are shown as a non-expandable summary. Default 8. */
  maxDepth?: number;
  /** Children rendered per container before a "more" row. Default 500. */
  maxChildren?: number;
  /** Total rows rendered. Default 2000. */
  maxRows?: number;
  /** Maximum number of characters in visible JSON labels and values. Default 1,000,000. */
  maxChars?: number;
  sortKeys?: boolean;
}

export interface TreeRow {
  id: string;
  depth: number;
  /** `node` is a value (leaf or container head), `close` the closing bracket, `more` an elision marker. */
  kind: 'node' | 'close' | 'more';
  /** Property name as JSON text (quoted) or the array index; null for the root and closing rows. */
  label: string | null;
  labelKind: 'key' | 'index' | null;
  tokens: JsonToken[];
  expandable: boolean;
  open: boolean;
  array: boolean;
  /** Number of members of a container; the number of omitted members for `more` rows. */
  count: number;
}

export interface TreeModel {
  rows: TreeRow[];
  truncated: boolean;
}

export const ROOT_ID = '$';
export const DEFAULT_TREE_DEPTH = 8;
const DEFAULT_MAX_CHILDREN = 500;
const DEFAULT_MAX_ROWS = 2000;

const brackets = (array: boolean): [string, string] => (array ? ['[', ']'] : ['{', '}']);

interface TreeFrame {
  id: string;
  container: JsonContainer;
  children: JsonChild[];
  count: number;
  index: number;
}

/** Both rendering and Expand all follow the same visible paths, including holes and skipped keys. */
function* treeRows(value: unknown, options: Omit<TreeOptions, 'expanded'>, expanded?: ReadonlySet<string>): Generator<TreeRow> {
  const maxDepth = jsonLimit(options.maxDepth, DEFAULT_TREE_DEPTH);
  const maxRows = jsonLimit(options.maxRows, DEFAULT_MAX_ROWS);
  const maxChildren = Math.min(jsonLimit(options.maxChildren, DEFAULT_MAX_CHILDREN), Math.max(0, maxRows - 1));
  const stack: TreeFrame[] = [];
  const ancestors = new Set<object>();

  function node(resolved: Resolved, id: string, label: string | null, labelKind: TreeRow['labelKind']): TreeRow {
    const depth = stack.length;
    const base = { id, depth, label, labelKind, kind: 'node' } as const;
    if (resolved.type !== 'container' || ancestors.has(resolved.source)) {
      const token: JsonToken = resolved.type === 'leaf'
        ? { kind: resolved.kind, text: resolved.text }
        : { kind: 'string', text: '"[Circular]"' };
      return { ...base, tokens: [token], expandable: false, open: false, array: false, count: 0 };
    }

    const { array, source } = resolved;
    const shouldOpen = depth < maxDepth && (!expanded || expanded.has(id));
    // Array length is exact without evaluating a single item. Object counts exclude unsupported properties.
    const arrayLength = array ? (source as unknown[]).length : undefined;
    const limit = array && !shouldOpen ? 0 : maxChildren;
    const children = jsonChildren(resolved, options.sortKeys, array ? limit : Infinity);
    const count = arrayLength ?? children.length;
    const expandable = count > 0 && depth < maxDepth;
    const open = expandable && shouldOpen;
    if (open) {
      ancestors.add(source);
      stack.push({ id, container: resolved, children, count, index: 0 });
    }
    const [start, end] = brackets(array);
    const text = open ? start : count ? `${start}${count}${end}` : `${start}${end}`;
    return { ...base, tokens: [{ kind: 'punct', text }], expandable, open, array, count };
  }

  const root = resolveJsonValue(value);
  if (root.type === 'skip') return;
  yield node(root, ROOT_ID, null, null);
  while (stack.length) {
    const frame = stack.at(-1);
    if (!frame) break;
    const { id, container, count, index } = frame;
    if (index < Math.min(count, maxChildren)) {
      const child = frame.children[index];
      frame.index += 1;
      const label = child.key === null ? String(index) : JSON.stringify(child.key);
      yield node(child.value, `${id}/${index}`, label, child.key === null ? 'index' : 'key');
      continue;
    }
    stack.pop();
    ancestors.delete(container.source);
    const closed = { label: null, labelKind: null, expandable: false, open: false };
    if (count > index) {
      yield { ...closed, id: `${id}:more`, depth: stack.length + 1, kind: 'more', tokens: [], array: false, count: count - index };
    }
    const text = container.array ? ']' : '}';
    yield { ...closed, id: `${id}:close`, depth: stack.length, kind: 'close', tokens: [{ kind: 'punct', text }], array: container.array, count: 0 };
  }
}

export function buildTree(value: unknown, options: TreeOptions): TreeModel {
  const maxRows = jsonLimit(options.maxRows, DEFAULT_MAX_ROWS);
  let remaining = jsonLimit(options.maxChars, DEFAULT_MAX_CHARS);
  const rows: TreeRow[] = [];
  let truncated = false;
  function clip(text: string): string {
    const kept = clipJsonText(text, Math.min(remaining, DEFAULT_MAX_LINE_CHARS));
    if (kept !== text) truncated = true;
    remaining -= kept.length;
    return kept;
  }
  for (const row of treeRows(value, options, options.expanded)) {
    if (rows.length >= maxRows || remaining <= 0) { truncated = true; break; }
    if (row.kind === 'more') truncated = true;
    if (row.label !== null) row.label = clip(row.label);
    for (const token of row.tokens) token.text = clip(token.text);
    rows.push(row);
  }
  return { rows, truncated };
}

/** Ids of every container that can be expanded within the depth and count limits (for "expand all"). */
export function expandableIds(value: unknown, options: Pick<TreeOptions, 'maxDepth' | 'maxChildren' | 'maxRows' | 'sortKeys'> & { maxNodes?: number } = {}): Set<string> {
  const maxNodes = jsonLimit(options.maxNodes, 5000);
  const maxRows = jsonLimit(options.maxRows, DEFAULT_MAX_ROWS);
  const ids = new Set<string>();
  let seen = 0;
  for (const row of treeRows(value, options)) {
    if (seen >= maxRows || ids.size >= maxNodes) break;
    if (row.expandable) ids.add(row.id);
    seen += 1;
  }
  return ids;
}
