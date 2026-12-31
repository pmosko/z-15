export const SECTIONS = ['ty', 'dzieci', 'pracodawca', 'osoby', 'kopia'] as const;
export type Section = (typeof SECTIONS)[number];
export type Step = 1 | 2 | 3 | 4 | 5;
/** Ostatni krok, wspólny dla wszystkich ścieżek: gotowy druk. */
export const PRINT = 5;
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
  if (first === 'wniosek' && /^[1-5]$/.test(second ?? '')) return { page: 'step', step: Number(second) as Step };
  if (first === 'dane' && SECTIONS.includes(second as Section)) return { page: 'data', section: second as Section };
  // Dawny adres, zanim wygląd przeniósł się do ustawień.
  if (hash === '#/dane/wyglad') return { page: 'settings' };
  return { page: 'home' };
}
