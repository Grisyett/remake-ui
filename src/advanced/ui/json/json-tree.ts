import { childrenOf } from './json-children';
import { clipJsonText, jsonLimit } from './json-limits';
import {
  DEFAULT_MAX_CHARS,
  DEFAULT_MAX_LINE_CHARS,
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
  /** Maximum characters in visible JSON labels, separators and values. Default 1,000,000. */
  maxChars?: number;
  sortKeys?: boolean;
  /** Optionally distinguish mutable branches that have occupied the same index path. */
  containerId?: (path: string, source: object, parent: object, key: string) => string;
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
  row: TreeRow;
  container: JsonContainer;
  children: Generator<JsonChild>;
  first?: JsonChild;
  index: number;
}

type ExpansionOptions = Omit<TreeOptions, 'expanded'> & { maxNodes?: number };

/** Share a single bounded traversal. Check capacity before asking for the next child,
 * since even a skipped row can invoke getters or an expensive toJSON method. */
function walkTree(
  value: unknown,
  options: ExpansionOptions,
  visit: (row: TreeRow) => void,
  expanded?: ReadonlySet<string>,
): boolean {
  const maxDepth = jsonLimit(options.maxDepth, DEFAULT_TREE_DEPTH);
  const maxChildren = jsonLimit(options.maxChildren, DEFAULT_MAX_CHILDREN);
  let rowsLeft = jsonLimit(options.maxRows, DEFAULT_MAX_ROWS);
  let charsLeft = jsonLimit(options.maxChars, DEFAULT_MAX_CHARS);
  let nodesLeft = expanded ? Infinity : jsonLimit(options.maxNodes, Infinity);
  const stack: TreeFrame[] = [];
  const ancestors = new Set<object>();
  let truncated = false;

  function clip(text: string, reserve = 0): string {
    const kept = clipJsonText(text, Math.min(charsLeft - reserve, DEFAULT_MAX_LINE_CHARS));
    if (kept !== text) truncated = true;
    charsLeft -= kept.length;
    return kept;
  }

  function append(row: TreeRow): void {
    for (const token of row.tokens) token.text = clip(token.text);
    rowsLeft--;
    if (row.expandable) nodesLeft--;
    visit(row);
  }

  function node(resolved: Resolved, path: string, key: string | null, labelKind: TreeRow['labelKind']): void {
    const depth = stack.length;
    let label = key;
    if (label !== null) {
      charsLeft -= 2; // Both the leaf and disclosure templates print ": ".
      label = clip(labelKind === 'key' ? JSON.stringify(label) : label, 1);
    }
    const base = { id: path, depth, label, labelKind, kind: 'node' } as const;
    if (resolved.type !== 'container' || ancestors.has(resolved.source)) {
      const token: JsonToken = resolved.type === 'leaf'
        ? { kind: resolved.kind, text: resolved.text }
        : { kind: 'string', text: '"[Circular]"' };
      append({ ...base, tokens: [token], expandable: false, open: false, array: false, count: 0 });
      return;
    }

    const { array, source } = resolved;
    const id = key === null ? ROOT_ID : options.containerId?.(path, source, stack[depth - 1].container.source, key) ?? path;
    const shouldOpen = depth < maxDepth && (!expanded || expanded.has(id));
    const children = childrenOf(resolved, options.sortKeys);
    // A labeled row requires one character each for the label and value, plus ": ".
    const canReadChild = rowsLeft > 1 && charsLeft >= 5 && nodesLeft > 1;
    let count: number;
    let first: JsonChild | undefined;
    if (array) {
      count = (source as unknown[]).length;
    } else if ((!shouldOpen || !maxChildren) && canReadChild) {
      // Object summaries omit undefined properties, functions and failed getters.
      count = 0;
      for (const _ of children) count++;
    } else {
      count = Object.keys(source).length;
      if (count && canReadChild) {
        first = children.next().value;
        if (!first) count = 0;
      }
    }
    const expandable = count > 0 && depth < maxDepth;
    const open = expandable && shouldOpen;
    const [start, end] = brackets(array);
    const text = open ? start : count ? `${start}${count}${end}` : `${start}${end}`;
    const row: TreeRow = { ...base, id, tokens: [{ kind: 'punct', text }], expandable, open, array, count };
    append(row);
    if (open) {
      ancestors.add(source);
      stack.push({ row, container: resolved, children, first, index: 0 });
    }
  }

  if (!rowsLeft || !charsLeft || !nodesLeft) return value !== undefined;
  const root = resolveJsonValue(value);
  if (root.type === 'skip') return false;
  node(root, ROOT_ID, null, null);
  while (stack.length) {
    if (!rowsLeft || !charsLeft || !nodesLeft) return true;
    const frame = stack[stack.length - 1];
    const { row, container, index } = frame;
    if (index < Math.min(row.count, maxChildren)) {
      // Arrays have an exact length. Objects may have only skipped properties
      // left, in which case the final bracket can still fit in one character.
      if (charsLeft < 4 && container.array) return true;
      const child = frame.first ?? frame.children.next().value;
      frame.first = undefined;
      if (child) {
        if (charsLeft < 4) return true;
        frame.index++;
        node(child.value, `${row.id}/${index}`, child.key ?? String(index), child.key === null ? 'index' : 'key');
        continue;
      }
      row.count = index;
    } else if (!container.array && index && row.count > index) {
      // The "more" row counts serializable members, not the raw object keys.
      row.count = index;
      for (const _ of frame.children) row.count++;
    }
    stack.pop();
    ancestors.delete(container.source);
    const closed = { label: null, labelKind: null, expandable: false, open: false };
    if (row.count > index) {
      truncated = true;
      append({ ...closed, id: `${row.id}:more`, depth: row.depth + 1, kind: 'more', tokens: [], array: false, count: row.count - index });
      if (!rowsLeft) return true;
    }
    const text = container.array ? ']' : '}';
    append({ ...closed, id: `${row.id}:close`, depth: row.depth, kind: 'close', tokens: [{ kind: 'punct', text }], array: container.array, count: 0 });
  }
  return truncated;
}

export function buildTree(value: unknown, options: TreeOptions): TreeModel {
  const rows: TreeRow[] = [];
  const truncated = walkTree(value, options, row => rows.push(row), options.expanded);
  return { rows, truncated };
}

/** Expand every visible branch within the same limits as buildTree. maxNodes is an optional extra cap. */
export function expandableIds(value: unknown, options: ExpansionOptions = {}): Set<string> {
  const ids = new Set<string>();
  walkTree(value, options, row => {
    if (row.expandable) ids.add(row.id);
  });
  return ids;
}
