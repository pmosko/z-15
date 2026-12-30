import frames from './kratki.json' with { type: 'json' };
import map from './pola-z15.json' with { type: 'json' };
export interface FormField {
  key: string; page: number; pdfName: string; kind: 'text' | 'check'; maxLength: number | null; readOnly: boolean;
  rect: number[]; labelLeft: string; labelRight: string;
}
/** Na druku jest tylko linia „Miejscowość i podpis”, bez pola. Tekst stoi na jej początku, a reszta zostaje na podpis. */
const PLACE: FormField = { key: 'date.place', page: 5, pdfName: '', kind: 'text', maxLength: null, readOnly: false, rect: [257, 146.5, 385, 162.4], labelLeft: 'Miejscowość podpisania', labelRight: '' };
/** Nazwy pól ZUS bywają mylące (np. str. 2 „Nazwisko” = stopień pokrewieństwa); używaj tylko kluczy. */
export const FIELDS = [...(map as FormField[]), PLACE];
type Rect = [number, number, number, number];
/** Ramka narysowana na druku. Pole formularza w pliku ZUS leży zwykle trochę obok niej. */
export const frameOf = (f: FormField): Rect => ((frames as Record<string, number[]>)[f.key] ?? f.rect) as Rect;
export const FIELD = new Map(FIELDS.map((f) => [f.key, f]));
