export type JsonPrimitive = null | boolean | number | string;
export type JsonValue = JsonPrimitive | JsonObject | JsonArray;
export type JsonObject = { [key: string]: JsonValue | undefined };
export type JsonArray = JsonValue[];

export type MediaKind = 'audio' | 'video' | 'image' | 'other';
export type MediaPickerMode = 'file' | 'directory';
export type MediaPickerOptions = {
  mode?: MediaPickerMode;
  kind?: MediaKind;
  title?: string;
  initialDirectory?: string;
  extensions?: string[];
};
export type MediaFileRef = {
  referenceVersion: number;
  path: string;
  directory: string;
  name: string;
  extension: string;
  kind?: MediaKind;
  sizeBytes: number;
  modifiedAt?: number;
  mimeType?: string;
};
export type MediaDirectoryRef = { referenceVersion: number; path: string; name: string };
export type MediaSelection =
  | { type: 'file'; file: MediaFileRef }
  | { type: 'directory'; directory: MediaDirectoryRef };
export type MediaSelectionHandler = (selection: MediaSelection | null, error?: string) => void;
export type OpenMediaPicker = (options: MediaPickerOptions, onSelected: MediaSelectionHandler) => void;
