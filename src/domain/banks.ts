import list from './banks.json' with { type: 'json' };

/** Początki numerów rozliczeniowych (cyfry 3–10 konta) z wykazu NBP; plik odświeża scripts/check-banks.mjs. Pasuje najdłuższy. */
const PREFIXES = new Map((list.banks as [string, string][]).flatMap(([name, all]) => all.split(' ').map((p) => [p, name] as const)));
/** Nazwa banku z samego numeru konta, bez pytania kogokolwiek; null = nie ma go na liście. */
export function bankOf(nrb: string): string | null {
  for (let n = 8; n > 0; n--) { const hit = PREFIXES.get(nrb.slice(2, 2 + n)); if (hit) return hit; }
  return null;
}
