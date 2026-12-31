import { LANG_KEY, pickLanguage, useWords, type Dictionary, type Lang } from './i18n';

/** Najpierw słownik, potem strona: jej teksty powstają w chwili wczytania modułów. */
const DICTIONARIES: Partial<Record<Lang, () => Promise<{ default: Dictionary }>>> = { en: () => import('./i18n/en'), uk: () => import('./i18n/uk') };
let saved: string | null = null;
try { saved = localStorage.getItem(LANG_KEY); } catch { /* pamięć zablokowana */ }
const asked = new URLSearchParams(location.search).get('lang');
const lang = pickLanguage(asked ?? saved, navigator.languages);
try {
  const words = await DICTIONARIES[lang]?.();
  if (words) useWords(lang, words.default);
  document.documentElement.lang = words ? lang : 'pl';
  if (asked) { try { localStorage.setItem(LANG_KEY, lang); } catch { /* wybór zostaje w adresie */ } history.replaceState(null, '', location.pathname + location.hash); }
} catch (e) { console.error(e); }
await import('./main');
