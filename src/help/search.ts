import type { Entry, Words } from './index';

const clean = (s: string) => s.toLowerCase().replaceAll('ł', 'l').normalize('NFD').replace(/\p{M}/gu, '');
/** Słowa od trzech liter, liczby i krótkie symbole z cyfrą, np. L4. */
const split = (s: string) => clean(s).replace(/(?<=\p{L})-(?=\d)/gu, '').match(/[\p{L}\d]+/gu)?.filter((w) => w.length > 2 || /\d/.test(w)) ?? [];
/** Słowa, które są w prawie każdym pytaniu, nie mówią, czego ktoś szuka. */
const COMMON = new Set(split('czy jak jest się może mogę dla ale albo lub oraz przy jeśli gdy kiedy gdzie też tylko być mam mnie moje swoje tego what how can the and for does with when where which чи як коли для або якщо що мій моя'));

/** Liczba literówek między słowami. */
function typos(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) row = row.reduce<number[]>((next, up, j) => [...next, j ? Math.min(up + 1, next[j - 1]! + 1, row[j - 1]! + Number(a[i - 1] !== b[j - 1])) : i], []);
  return row[b.length]!;
}
function hit(q: string, w: string): number {
  if (q === w) return 4;
  if (/\d/.test(q)) return 0;
  const short = Math.min(q.length, w.length), stem = Math.max(4, short - 2);
  if (short >= 4 && Math.max(q.length, w.length) - stem <= 4 && q.slice(0, stem) === w.slice(0, stem)) return 3;
  const allowed = q.length >= 9 ? 2 : q.length >= 6 ? 1 : 0;
  return allowed && Math.abs(q.length - w.length) <= allowed && typos(q, w) <= allowed ? 1 : 0;
}
/** Szuka w pytaniach, słowach kluczowych i odpowiedziach. Nic nie wychodzi z przeglądarki. */
export function search(query: string, entries: readonly Entry[], words: Record<string, Words>): string[] {
  const all = split(query), rare = all.filter((w) => !COMMON.has(w)), asked = [...new Set(rare)];
  if (!asked.length) return [];
  const docs = entries.map((e) => { const w = words[e.id]!; return { id: e.id, parts: [[split(w.q), 3], [split(w.find), 2], [split(w.a), 1]] as [string[], number][] }; });
  const best = asked.map((q) => docs.map((d) => Math.max(0, ...d.parts.flatMap(([ws, weight]) => ws.map((w) => hit(q, w) * weight)))));
  // Słowo z jednej odpowiedzi mówi więcej niż „dziecko”, które jest prawie wszędzie.
  const weight = best.map((row) => Math.log(1 + docs.length / (1 + row.filter((x) => x > 0).length)));
  return docs.map((d, i) => ({ id: d.id, i, top: !!entries[i]!.top, found: best.filter((row) => row[i]! > 0).length, score: best.reduce((sum, row, k) => sum + row[i]! * weight[k]!, 0) }))
    .filter((d) => d.found > 0 && d.found * 2 >= asked.length).sort((a, b) => b.score - a.score || Number(b.top) - Number(a.top) || a.i - b.i).map((d) => d.id);
}
