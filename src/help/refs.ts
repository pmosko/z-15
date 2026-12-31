/** Akty i strony, na które powołują się odpowiedzi. Nazwy po polsku, bo tak nazywają się dokumenty. */
export interface Ref { name: string; url: string }
const REFS: (Ref & { cited: RegExp })[] = [
  { cited: /ustawy zasiłkowej/, name: 'Ustawa z 25 czerwca 1999 r. o świadczeniach pieniężnych z ubezpieczenia społecznego w razie choroby i macierzyństwa, Dz.U. 2026 poz. 854, tekst ujednolicony (PDF)', url: 'https://api.sejm.gov.pl/eli/acts/DU/2026/854/text/U/D20260854Lj.pdf' },
  { cited: /rozporządzenia Dz\.U\. 2026 poz\. 1316/, name: 'Rozporządzenie z 27 września 2026 r. w sprawie zakresu informacji i dokumentów do zasiłków, Dz.U. 2026 poz. 1316 (PDF)', url: 'https://api.sejm.gov.pl/eli/acts/DU/2026/1316/text/O/D20261316.pdf' },
  { cited: /Kodeksu cywilnego/, name: 'Kodeks cywilny, ustawa z 23 kwietnia 1964 r., tekst ujednolicony (PDF)', url: 'https://api.sejm.gov.pl/eli/acts/DU/1964/93/text/U/D19640093Lj.pdf' },
  { cited: /niezbędne dokumenty do zasiłku opiekuńczego/, name: 'ZUS: dokumenty do zasiłku opiekuńczego', url: 'https://www.zus.pl/swiadczenia/zasilki/zasilek-opiekunczy/niezbedne-dokumenty' },
  { cited: /druku? Z-15/, name: 'ZUS: druk Z-15 z informacją', url: 'https://www.zus.pl/-/oswiadczenie-zus-z-15' },
];
/** Tekst podstawy pocięty tak, żeby numer przypisu stał zaraz za nazwą aktu. */
export function cite(source: string): { parts: [text: string, note: number | null][]; refs: Ref[] } {
  const hits = REFS.map((r) => ({ r, m: r.cited.exec(source) })).filter((x) => x.m).map(({ r, m }) => ({ r, end: m!.index + m![0].length })).sort((a, b) => a.end - b.end);
  let at = 0;
  const parts: [string, number | null][] = hits.map(({ end }, i) => { const text = source.slice(at, end); at = end; return [text, i + 1]; });
  if (at < source.length) parts.push([source.slice(at), null]);
  return { parts, refs: hits.map(({ r: { name, url } }) => ({ name, url })) };
}
