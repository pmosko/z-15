import fontkit from '@pdf-lib/fontkit';
import { PDFArray, PDFDocument, PDFName, TextAlignment } from 'pdf-lib';
import type { FormAnswers, IsoDate, Warning } from '../domain/types';
import { FIELD, type FormField } from './fields';
import { fit, supported } from './fit';

export const FORM_PAGES = 5;
const isDays = (f: FormField) => f.kind === 'text' && f.maxLength === 2;
const isMultiline = (key: string) => ['period', 'decl.household.days', 'notes'].includes(key);

export async function fillForm(template: Uint8Array, fontBytes: Uint8Array, a: FormAnswers): Promise<{ pdf: Uint8Array; warnings: Warning[] }> {
  const doc = await PDFDocument.load(template, { updateMetadata: false });
  doc.registerFontkit(fontkit);
  const font = await doc.embedFont(fontBytes, { subset: true });
  const form = doc.getForm(), warnings: Warning[] = [];
  form.deleteXFA();

  for (const [key, value] of Object.entries(a.text)) {
    const meta = FIELD.get(key);
    if (!meta) throw new Error(`Nieznane pole druku: ${key}`);
    const field = form.getTextField(meta.pdfName), warn = (code: string, message: string) => warnings.push({ code, level: 'warning', field: key, message });
    let text = [...value].map((c) => (supported(c, font) ? c : '?')).join('');
    if (text !== value) warn('glyph-missing', `Pole „${meta.labelLeft || 'tekst'}” zawiera znak, którego nie da się wydrukować. Zastąpił go znak zapytania.`);
    if (isDays(meta)) {
      // Ramka na druku jest szersza niż pole; dwie wąskie kratki ścisnęłyby cyfry.
      const [x0, y0, , y1] = meta.rect as [number, number, number, number];
      field.disableCombing();
      field.acroField.getWidgets()[0]!.setRectangle({ x: x0 - 12, y: y0, width: 51, height: y1 - y0 });
      field.setAlignment(TextAlignment.Center);
    }
    if (meta.maxLength !== null) {
      if (text.length > meta.maxLength) { warn('text-too-long', `Pole „${meta.labelLeft}” mieści ${meta.maxLength} znaków. Reszta została pominięta.`); text = text.slice(0, meta.maxLength); }
      field.setText(text); field.setFontSize(10);
    } else {
      const [x0, y0, x1, y1] = meta.rect as [number, number, number, number], multi = isMultiline(key);
      const r = fit(text, font, { width: x1 - x0, height: y1 - y0 }, multi ? 9 : 10, multi);
      if (r.dropped) warn('text-too-long', `Tekst nie mieści się na druku. Pominięto: „${r.dropped.length > 60 ? `${r.dropped.slice(0, 60)}…` : r.dropped}”.`);
      field.setText(r.text); field.setFontSize(r.size);
    }
  }
  for (const key of a.checks) form.getCheckBox(FIELD.get(key)!.pdfName).check();

  form.updateFieldAppearances(font);
  form.flatten({ updateFieldAppearances: false });
  for (let i = doc.getPageCount() - 1; i >= FORM_PAGES; i--) doc.removePage(i);
  // Bez formularza, skryptów i podpisu uprawnień Adobe, który po zmianie pliku jest nieważny.
  for (const k of ['AcroForm', 'Perms', 'Names', 'Outlines', 'StructTreeRoot', 'MarkInfo', 'OpenAction', 'AA']) doc.catalog.delete(PDFName.of(k));
  dropLinksToRemovedPages(doc);
  return { pdf: await compact(doc), warnings };
}
function dropLinksToRemovedPages(doc: PDFDocument) {
  for (const p of doc.getPages()) {
    p.node.delete(PDFName.of('StructParents'));
    const annots = p.node.lookupMaybe(PDFName.of('Annots'), PDFArray);
    if (annots && annots.size() === 0) p.node.delete(PDFName.of('Annots'));
  }
}
/** Kopia do nowego dokumentu zostawia tylko obiekty, których używa 5 stron. */
async function compact(doc: PDFDocument): Promise<Uint8Array> {
  const out = await PDFDocument.create();
  for (const p of await out.copyPages(doc, doc.getPageIndices())) out.addPage(p);
  out.setTitle('Z-15 Wniosek o zasiłek opiekuńczy'); out.setLanguage('pl');
  return out.save();
}

export function fileName(firstDay: IsoDate, firstName: string): string {
  const name = firstName.replaceAll('ł', 'l').replaceAll('Ł', 'L').normalize('NFD').replace(/\p{M}/gu, '').toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_|_$/g, '');
  return `${[firstDay.replaceAll('-', ''), 'Z-15', name].filter(Boolean).join('_')}.pdf`;
}
