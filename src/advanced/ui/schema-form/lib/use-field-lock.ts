import { computed } from 'vue';
import type { SchemaFieldControlProps } from './schema-control-props';

/** Every exported control can be mounted independently of SchemaFieldRows. */
export function useFieldLock(props: Readonly<Pick<SchemaFieldControlProps, 'disabled' | 'field'>>) {
  return computed(() => Boolean(props.disabled || props.field.readOnly));
}
