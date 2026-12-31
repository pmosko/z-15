import { tr } from '../i18n';
import type { PDFFont } from 'pdf-lib';
import type { FieldKey, FormAnswers, Warning } from '../domain/types';
import { FIELD } from './fields';
import { fit, supported } from './fit';

/** Tekst w takiej postaci, w jakiej stanie na druku; wiersze rozdziela \n. */
export interface Placed { key: FieldKey; text: string; size: number }
export const isMultiline = (key: FieldKey) => ['period', 'decl.household.days', 'notes'].includes(key);

/** Wspólne dla PDF i podglądu na ekranie, żeby oba zawsze pokazywały to samo. */
export function placeAnswers(font: PDFFont, a: FormAnswers): { placed: Placed[]; warnings: Warning[] } {
  const warnings: Warning[] = [];
  const placed = Object.entries(a.text).map(([key, value]): Placed => {
    const meta = FIELD.get(key);
    if (!meta) throw new Error(`Nieznane pole druku: ${key}`);
    const warn = (code: string, message: string) => warnings.push({ code, level: 'warning', field: key, message });
    const text = [...value].map((c) => (supported(c, font) ? c : '?')).join('');
    if (text !== value) warn('glyph-missing', tr`Pole „${meta.labelLeft || 'tekst'}” zawiera znak, którego nie da się wydrukować. Zastąpił go znak zapytania.`);
    if (meta.maxLength !== null) {
      if (text.length > meta.maxLength) warn('text-too-long', tr`Pole „${meta.labelLeft}” mieści ${meta.maxLength} znaków. Reszta została pominięta.`);
      return { key, text: text.slice(0, meta.maxLength), size: 10 };
    }
    const [x0, y0, x1, y1] = meta.rect as [number, number, number, number], multi = isMultiline(key);
    const r = fit(text, font, { width: x1 - x0, height: y1 - y0 }, multi ? 9 : 10, multi);
    if (r.dropped) warn('text-too-long', tr`Tekst nie mieści się na druku. Pominięto: „${r.dropped.length > 60 ? `${r.dropped.slice(0, 60)}…` : r.dropped}”.`);
    return { key, text: r.text, size: r.size };
  });
  return { placed, warnings };
}
