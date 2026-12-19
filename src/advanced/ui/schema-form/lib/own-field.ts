/** Field names are arbitrary JSON keys, including "constructor" and "__proto__". */
export function ownField<T>(record: Readonly<Record<string, T>> | undefined, key: string): T | undefined {
  // Reading through a reactive proxy also tracks keys that have not been added yet.
  return record && key in record && Object.hasOwn(record, key) ? record[key] : undefined;
}
