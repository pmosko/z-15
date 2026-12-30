import map from './pola-z15.json' with { type: 'json' };
export interface FormField {
  key: string; page: number; pdfName: string; kind: 'text' | 'check'; maxLength: number | null; readOnly: boolean;
  rect: number[]; labelLeft: string; labelRight: string;
}
/** Nazwy pól ZUS bywają mylące (np. str. 2 „Nazwisko” = stopień pokrewieństwa); używaj tylko kluczy. */
export const FIELDS = map as FormField[];
export const FIELD = new Map(FIELDS.map((f) => [f.key, f]));
