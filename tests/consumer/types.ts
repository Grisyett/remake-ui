import { Dialog, SchemaForm, Table, Tabs, type JsonObject, type TableColumn } from '@remakelive/ui/advanced';
import { IconClose } from '@remakelive/ui/icons';
import {
  DesignChanges, DesignDevtools, DesignEditor, DesignFinder, DesignPropsEditor,
  DesignResizeHandles, DesignStyles, DesignValueEditor, designAdapterKey,
  designFields, designProperties, designTargets, useDesignHistory, useDesignProps,
  type DesignField, type DesignValue,
} from '@remakelive/ui/devtools';
import { type PresentationAdapter } from '@remakelive/ui';
import type { DesignTarget } from '@remakelive/ui/devtools';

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
const presentation: PresentationAdapter = useDesignProps;
const designValue: DesignValue = 'sample';
const field: DesignField = { name: 'title', kind: 'text', original: () => designValue, preview: () => {} };
const checkTarget = (target: DesignTarget) => target.element;
void [table, invalidTable, tabs, invalidTabs, schema, Dialog, SchemaForm, IconClose, presentation, field,
  DesignChanges, DesignDevtools, DesignEditor, DesignFinder, DesignPropsEditor, DesignResizeHandles,
  DesignStyles, DesignValueEditor, designAdapterKey, designFields, designProperties, designTargets, useDesignHistory, checkTarget];
