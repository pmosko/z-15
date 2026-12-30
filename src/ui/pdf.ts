import type { FormAnswers, Warning } from '../domain/types';
import fontUrl from '../assets/LiberationSans-Regular.ttf?url';
import templateUrl from '../assets/z15.pdf?url';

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
export function download(data: BlobPart, name: string, type: string) {
  const url = URL.createObjectURL(new Blob([data], { type })), a = document.createElement('a');
  a.href = url; a.download = name; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
