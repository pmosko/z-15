export const SECTIONS = ['ty', 'dzieci', 'pracodawca', 'osoby', 'kopia'] as const;
export type Section = (typeof SECTIONS)[number];
/** Pytania kreatora w kolejności zadawania; ostatni jest gotowy druk. */
export const ORDER = ['kto', 'dni', 'dziecko', 'orzeczenie', 'domownik', 'gospodarstwo', 'rodzic', 'rodzic-zasilek', 'malzonek', 'krewni', 'ty', 'adres', 'konto', 'pracodawca', 'zmiana-pracodawcy', 'druk'] as const;
export type Step = (typeof ORDER)[number];
export const PRINT = 'druk';
/** Do wersji 1.6 kroki miały numery, a w 1.7 powód opieki był osobnym pytaniem. Karta otwarta przed zmianą ma nadal działać. */
const NUMBERED: readonly Step[] = ['dni', 'dziecko', 'ty', 'pracodawca', 'druk'];
export const stepOf = (v: unknown): Step | undefined => ORDER.find((x) => x === v) ?? (v === 'powod' ? 'kto' : undefined) ?? (/^[1-5]$/.test(String(v)) ? NUMBERED[Number(v) - 1] : undefined);
export type Route = { page: 'home' | 'sign' | 'settings' } | { page: 'care'; manual?: boolean } | { page: 'help'; entry?: string } | { page: 'step'; step: Step } | { page: 'data'; section: Section };
const PAGES = [['sign', 'podpis'], ['care', 'dni'], ['help', 'pomoc'], ['settings', 'ustawienia']] as const;

/** Adres nigdy nie zawiera danych z wniosku. */
export function hashOf(r: Route): string {
  if (r.page === 'step') return `#/wniosek/${r.step}`;
  if (r.page === 'data') return `#/dane/${r.section}`;
  if (r.page === 'care' && r.manual) return '#/dni/dopisane';
  if (r.page === 'help' && r.entry) return `#/pomoc/${r.entry}`;
  return `#/${PAGES.find(([p]) => p === r.page)?.[1] ?? ''}`;
}
export function parseRoute(hash: string): Route {
  const [first, second] = hash.replace(/^#\/?/, '').split('/');
  const page = PAGES.find(([, path]) => path === first)?.[0];
  if (page === 'help' && /^[a-z-]+$/.test(second ?? '')) return { page, entry: second };
  if (page === 'care' && second === 'dopisane') return { page, manual: true };
  if (page) return { page };
  const step = first === 'wniosek' ? stepOf(second) : undefined;
  if (step) return { page: 'step', step };
  if (first === 'dane' && SECTIONS.includes(second as Section)) return { page: 'data', section: second as Section };
  // Dawny adres, zanim wygląd przeniósł się do ustawień.
  if (hash === '#/dane/wyglad') return { page: 'settings' };
  return { page: 'home' };
}
