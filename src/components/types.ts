export type Item = { id: string; label: string; disabled?: boolean };
export type NodeItem = Item & { children?: NodeItem[] };
