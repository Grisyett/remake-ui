import { Dialog, SchemaForm, Table, Tabs, type JsonObject, type TableColumn } from '@remakelive/ui/advanced';
import { IconClose } from '@remakelive/ui/icons';

type Row = { id: string; count: number };
type TableProps = Parameters<typeof Table<Row, string>>[0];
const columns: TableColumn[] = [{ key: 'count', label: 'Count' }];
const table: TableProps = { columns, rows: [{ id: 'a', count: 2 }], rowKey: row => row.id };
// @ts-expect-error Row keys are strings.
const invalidTable: TableProps = { columns, rows: [{ id: 'a', count: 2 }], rowKey: row => row.count };
type TabsProps = Parameters<typeof Tabs<'first' | 'second'>>[0];
const tabs: TabsProps = { modelValue: 'first', tabs: [{ value: 'first', label: 'First' }] };
// @ts-expect-error The model must match the option value type.
const invalidTabs: TabsProps = { modelValue: 'other', tabs: [{ value: 'first', label: 'First' }] };
const schema: JsonObject = { type: 'object', properties: { name: { type: 'string' } } };
void [table, invalidTable, tabs, invalidTabs, schema, Dialog, SchemaForm, IconClose];
