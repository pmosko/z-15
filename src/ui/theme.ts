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
