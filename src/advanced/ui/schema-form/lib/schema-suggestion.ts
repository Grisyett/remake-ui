export interface SchemaSuggestion extends TemplateSuggestion {
  detail?: string;
}

/** The host authorizes and supplies only the latest sample for the current scope. */
export interface TemplateSuggestion {
  value: string;
  label: string;

  type?: string;
  sensitive?: boolean;
  example?: string | number | boolean | null;
  sample?: string | number | boolean | null;
  sampleAllowed?: boolean;
}
