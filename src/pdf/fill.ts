import fontkit from '@pdf-lib/fontkit';
import { PDFArray, PDFDocument, PDFName, TextAlignment, type PDFFont } from 'pdf-lib';
import type { FormAnswers, Warning } from '../domain/types';
import { isDays } from './days';
import { FIELD, frameOf } from './fields';
import { placeAnswers } from './place';

export { placeAnswers };
export const FORM_PAGES = 5;
export async function fontFor(bytes: Uint8Array): Promise<PDFFont> {
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  return doc.embedFont(bytes);
}

export async function fillForm(template: Uint8Array, fontBytes: Uint8Array, a: FormAnswers): Promise<{ pdf: Uint8Array; warnings: Warning[] }> {
  const doc = await PDFDocument.load(template, { updateMetadata: false });
  doc.registerFontkit(fontkit);
  const font = await doc.embedFont(fontBytes, { subset: true });
  const form = doc.getForm(), { placed, warnings } = placeAnswers(font, a);
  form.deleteXFA();

  for (const { key, text, size } of placed) {
    const meta = FIELD.get(key)!;
    if (!meta.pdfName) { doc.getPage(meta.page - 1).drawText(text, { x: meta.rect[0]! + 2, y: meta.rect[1]! + 3, size, font }); continue; }
    const field = form.getTextField(meta.pdfName);
    if (isDays(meta)) {
      // Ramka na druku jest szersza niż pole; dwie wąskie kratki ścisnęłyby cyfry.
      const [x0, y0, x1, y1] = frameOf(meta);
      field.disableCombing();
      field.acroField.getWidgets()[0]!.setRectangle({ x: x0, y: y0, width: x1 - x0, height: y1 - y0 });
      field.setAlignment(TextAlignment.Center);
    }
    field.setText(text); field.setFontSize(size);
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
