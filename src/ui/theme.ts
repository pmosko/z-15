export type Theme = 'system' | 'light' | 'dark';
export const THEME_KEY = 'z15.theme';
export function readTheme(): Theme {
  try { const t = localStorage.getItem(THEME_KEY); return t === 'light' || t === 'dark' ? t : 'system'; } catch { return (document.documentElement.dataset.theme as Theme | undefined) ?? 'system'; }
}
export function setTheme(t: Theme): void {
  if (t === 'system') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = t;
  try { if (t === 'system') localStorage.removeItem(THEME_KEY); else localStorage.setItem(THEME_KEY, t); } catch { /* wybór działa do zamknięcia karty */ }
}
export const isDark = () => { const t = document.documentElement.dataset.theme; return t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches; };
