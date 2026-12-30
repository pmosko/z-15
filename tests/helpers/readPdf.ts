import { OPS, getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
export interface Piece { page: number; text: string; x: number; y: number; w: number; h: number }
export async function readPdf(data: Uint8Array): Promise<{ pages: number; pieces: Piece[]; text: string }> {
  const doc = await getDocument({ data: data.slice(), verbosity: 0 }).promise, pieces: Piece[] = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const c = await (await doc.getPage(n)).getTextContent();
    for (const i of c.items) if ('str' in i && i.str.trim()) pieces.push({ page: n, text: i.str, x: i.transform[4], y: i.transform[5], w: i.width, h: Math.abs(i.transform[3]) });
  }
  return { pages: doc.numPages, pieces, text: pieces.map((p) => p.text).join(' ') };
}
/** Liczba operacji rysowania w każdym spłaszczonym polu, według strony i lewego dolnego rogu. */
export async function marks(data: Uint8Array): Promise<Map<string, number>> {
  const doc = await getDocument({ data: data.slice(), verbosity: 0 }).promise, out = new Map<string, number>();
  for (let n = 1; n <= doc.numPages; n++) {
    const { fnArray, argsArray } = await (await doc.getPage(n)).getOperatorList();
    let m = [1, 0, 0, 1, 0, 0]; const stack: number[][] = [], open: { key: string; n: number }[] = [];
    fnArray.forEach((fn: number, i: number) => {
      open.forEach((o) => o.n++);
      if (fn === OPS.save) stack.push(m);
      else if (fn === OPS.restore) m = stack.pop() ?? m;
      else if (fn === OPS.transform) { const [a, b, c, d, e, f] = argsArray[i]; m = [m[0]! * a + m[2]! * b, m[1]! * a + m[3]! * b, m[0]! * c + m[2]! * d, m[1]! * c + m[3]! * d, m[0]! * e + m[2]! * f + m[4]!, m[1]! * e + m[3]! * f + m[5]!]; }
      else if (fn === OPS.paintFormXObjectBegin) open.push({ key: `${n}|${Math.round(m[4]!)}|${Math.round(m[5]!)}`, n: 0 });
      else if (fn === OPS.paintFormXObjectEnd) { const o = open.pop()!; out.set(o.key, o.n); }
    });
  }
  return out;
}
