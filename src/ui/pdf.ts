import type { FormAnswers, Warning } from '../domain/types';
import fontUrl from '../assets/LiberationSans-Regular.ttf?url';
import templateUrl from '../assets/z15.pdf?url';
import type { Placed } from '../pdf/place';
import type { PDFFont } from 'pdf-lib';

const load = async (url: string) => {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`Nie udało się wczytać ${url}`);
  return new Uint8Array(await r.arrayBuffer());
};
let assets: Promise<[Uint8Array, Uint8Array]> | null = null;
export async function makePdf(a: FormAnswers): Promise<{ pdf: Uint8Array; warnings: Warning[] }> {
  assets ??= Promise.all([load(templateUrl), load(fontUrl)]);
  try {
    const [[t, f], { fillForm }] = await Promise.all([assets, import('../pdf/fill')]);
    return await fillForm(t, f, a);
  } catch (e) { assets = null; throw e; }
}
let previewFont: Promise<PDFFont> | null = null;
/** Tekst na podgląd: ta sama czcionka i to samo dopasowanie co w PDF. */
export async function preview(a: FormAnswers): Promise<{ placed: Placed[]; warnings: Warning[] }> {
  previewFont ??= (async () => {
    const [bytes, { fontFor }] = await Promise.all([load(fontUrl), import('../pdf/fill')]);
    return fontFor(bytes);
  })();
  try {
    const [font, { placeAnswers }] = await Promise.all([previewFont, import('../pdf/fill')]);
    return placeAnswers(font, a);
  } catch (e) { previewFont = null; throw e; }
}
export function download(data: BlobPart, name: string, type: string) {
  const url = URL.createObjectURL(new Blob([data], { type })), a = document.createElement('a');
  a.href = url; a.download = name; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
