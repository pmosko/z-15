import type { PDFFont } from 'pdf-lib';

export interface Box { width: number; height: number }
export interface Fitted { text: string; size: number; dropped: string }
const MIN = 6, PADDING = 5, LEADING = 1.2;

export const supported = (ch: string, font: PDFFont): boolean => font.getCharacterSet().includes(ch.codePointAt(0)!);

/** Zmniejsza czcionkę do 6 pt, a potem odcina całe słowa. Nigdy nie ucina po cichu: reszta wraca w `dropped`. */
export function fit(text: string, font: PDFFont, box: Box, size: number, multiline: boolean): Fitted {
  const words = text.split(' ').filter(Boolean);
  for (let s = size; ; s = Math.max(MIN, s - 0.5)) {
    const width = (t: string) => font.widthOfTextAtSize(t, s);
    const room = box.width - PADDING, max = multiline ? Math.max(1, Math.floor((box.height - 2) / (font.heightAtSize(s) * LEADING))) : 1;
    const lines: string[] = [];
    let used = 0;
    for (; used < words.length; used++) {
      const w = words[used]!, joined = lines.length ? `${lines.at(-1)} ${w}` : w;
      if (lines.length && width(joined) <= room) lines[lines.length - 1] = joined;
      else if (lines.length < max && width(w) <= room) lines.push(w);
      else break;
    }
    if (used === words.length) return { text: lines.join('\n'), size: s, dropped: '' };
    if (s > MIN) continue;
    if (lines.length === 0) { // jedno słowo dłuższe niż pole
      let n = words[0]!.length;
      while (n > 1 && width(words[0]!.slice(0, n)) > room) n--;
      return { text: words[0]!.slice(0, n), size: s, dropped: [words[0]!.slice(n), ...words.slice(1)].join(' ') };
    }
    return { text: lines.join('\n'), size: s, dropped: words.slice(used).join(' ') };
  }
}
