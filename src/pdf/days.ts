import type { FormField } from './fields';
/** Pola na liczbę dni: ramka na druku jest szersza niż pole. */
export const isDays = (f: FormField) => f.kind === 'text' && f.maxLength === 2;
