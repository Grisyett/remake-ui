import { childrenOf, createJsonScanBudget, type JsonObjectCursor, type JsonScanBudget } from './json-children';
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
  /** Confirmed members, or confirmed omitted members for `more` rows. */
  count: number;
  /** The exact total would require reading hidden values or exceeding the scan budget. */
  countUnknown?: boolean;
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
  cursor?: JsonObjectCursor;
  index: number;
}

type MemberCount = Pick<TreeRow, 'count' | 'countUnknown'>;

/** A descriptor can identify ordinary JSON data without invoking an accessor or toJSON. */
function hiddenMembers(source: object, cursor: JsonObjectCursor, budget: JsonScanBudget): MemberCount {
  let count = 0;
  let uncertain = false;
  for (let at = cursor.index; at < cursor.keys.length; at++) {
    if (!budget.remaining) return { count, countUnknown: true };
    budget.remaining--;
    try {
      const key = cursor.keys[at];
      // Vue proxies track membership checks, but not descriptor reads.
      if (!(key in source)) continue;
      const descriptor = Object.getOwnPropertyDescriptor(source, key);
      if (!descriptor) continue;
      if (descriptor.get) {
        uncertain = true;
        continue;
      }
      const value: unknown = descriptor.value;
      if (value === undefined || typeof value === 'symbol') continue;
      if (value !== null && (typeof value === 'object' || typeof value === 'function') && 'toJSON' in value) {
        // A data property named "toJSON" need not be a serializer.
        const serializer = Object.getOwnPropertyDescriptor(value, 'toJSON');
        if (!serializer || serializer.get || typeof serializer.value === 'function') {
          uncertain = true;
          continue;
        }
      }
      if (typeof value !== 'function') count++;
    } catch {
      uncertain = true;
    }
  }
  return uncertain ? { count, countUnknown: true } : { count };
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
  const scan = createJsonScanBudget(rowsLeft, charsLeft);
  const scanPerObject = createJsonScanBudget(maxChildren, charsLeft).remaining;
  // Hidden counts must never consume the budget for visible values.
  const descriptors = createJsonScanBudget(rowsLeft, charsLeft);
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
    const cursor = array ? undefined : { keys: Object.keys(source), index: 0, limit: scanPerObject };
    const children = childrenOf(resolved, options.sortKeys, scan, cursor);
    // A labeled row requires one character each for the label and value, plus ": ".
    const canReadChild = shouldOpen && maxChildren > 0 && rowsLeft > 1 && charsLeft >= 5 && nodesLeft > 1;
    let members: MemberCount;
    let first: JsonChild | undefined;
    if (!cursor) {
      members = { count: (source as unknown[]).length };
    } else if (!canReadChild) {
      members = hiddenMembers(source, cursor, descriptors);
    } else {
      if (options.sortKeys) cursor.keys.sort();
      first = children.next().value;
      members = first ? { count: 1 } : hiddenMembers(source, cursor, descriptors);
    }
    const nonempty = members.count > 0 || !!members.countUnknown;
    const expandable = nonempty && depth < maxDepth;
    const open = expandable && shouldOpen;
    const [start, end] = brackets(array);
    const summary = members.countUnknown ? '…' : members.count || '';
    const text = open ? start : `${start}${summary}${end}`;
    const row: TreeRow = { ...base, id, tokens: [{ kind: 'punct', text }], expandable, open, array, ...members };
    append(row);
    if (open) {
      ancestors.add(source);
      stack.push({ row, container: resolved, children, first, cursor: first ? cursor : undefined, index: 0 });
    }
  }

  function finishCount(frame: TreeFrame): void {
    if (!frame.cursor) return;
    const rest = hiddenMembers(frame.container.source, frame.cursor, descriptors);
    frame.row.count = frame.index + rest.count;
    if (rest.countUnknown) frame.row.countUnknown = true;
  }

  if (!rowsLeft || !charsLeft || !nodesLeft) return value !== undefined;
  const root = resolveJsonValue(value);
  if (root.type === 'skip') return false;
  node(root, ROOT_ID, null, null);
  while (stack.length && rowsLeft && charsLeft && nodesLeft) {
    const frame = stack[stack.length - 1];
    const { row, container, index } = frame;
    if (!scan.truncated && index < maxChildren && charsLeft >= 4) {
      const child = frame.first ?? frame.children.next().value;
      frame.first = undefined;
      if (child) {
        frame.index++;
        node(child.value, `${row.id}/${index}`, child.key ?? String(index), child.key === null ? 'index' : 'key');
        continue;
      }
    }
    stack.pop();
    ancestors.delete(container.source);
    finishCount(frame);
    const closed = { label: null, labelKind: null, expandable: false, open: false };
    if (row.count > index || row.countUnknown) {
      truncated = true;
      if (index < maxChildren && charsLeft < 4) break;
      append({
        ...closed, id: `${row.id}:more`, depth: row.depth + 1, kind: 'more', tokens: [], array: false,
        count: row.count - index, countUnknown: row.countUnknown,
      });
      if (!rowsLeft) break;
    }
    const text = container.array ? ']' : '}';
    append({ ...closed, id: `${row.id}:close`, depth: row.depth, kind: 'close', tokens: [{ kind: 'punct', text }], array: container.array, count: 0 });
  }
  // Even a truncated traversal must report truthful counts for open ancestors.
  for (const frame of stack) finishCount(frame);
  return truncated || stack.length > 0 || scan.truncated;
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
