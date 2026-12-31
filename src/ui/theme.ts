export type Theme = 'system' | 'light' | 'dark';
/** Motyw zmienia się w nagłówku i w Danych; oba miejsca mają pokazywać to samo. */
export const THEME_EVENT = 'z15-motyw';
export const THEME_KEY = 'z15.theme';
export function readTheme(): Theme {
  try { const t = localStorage.getItem(THEME_KEY); return t === 'light' || t === 'dark' ? t : 'system'; } catch { return (document.documentElement.dataset.theme as Theme | undefined) ?? 'system'; }
}
export function setTheme(t: Theme): void {
  if (t === 'system') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = t;
  try { if (t === 'system') localStorage.removeItem(THEME_KEY); else localStorage.setItem(THEME_KEY, t); } catch { /* wybór działa do zamknięcia karty */ }
  dispatchEvent(new Event(THEME_EVENT));
}
/** Od ustawień systemu najpierw na przeciwny, żeby pierwsze kliknięcie było widać, a potem przez drugi z powrotem. */
export function nextTheme(now: Theme, systemDark: boolean): Theme {
  const same: Theme = systemDark ? 'dark' : 'light';
  return now === 'system' ? (systemDark ? 'light' : 'dark') : now === same ? 'system' : same;
}
