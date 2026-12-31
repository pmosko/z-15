import { LANGS, LANG_KEY, language, tr, type Lang } from '../i18n';
import { ask } from './dialog';
import { h } from './dom';

/** Teksty powstają przy starcie, więc zmiana języka wczytuje stronę od nowa. Dane i zaczęty wniosek są zapisane na bieżąco. */
export async function setLanguage(l: Lang): Promise<boolean> {
  if (l === language()) return true;
  try { localStorage.setItem(LANG_KEY, l); location.reload(); return true; } catch { /* bez pamięci dane są tylko na ekranie */ }
  const go = await ask(tr('Zmienić język?'), tr('Przeglądarka nie pozwala zapisać danych, więc wszystko, co tu wpisano, zniknie.'), [[tr('Zostań'), false], [tr('Zmień i wyczyść'), true]]);
  if (go) location.search = `?lang=${l}`;
  return !!go;
}
export function languageSelect(): HTMLElement {
  const box = h('select', { 'aria-label': `${tr('Język')} / Language`, onchange: () => void setLanguage(box.value as Lang).then((ok) => { if (!ok) box.value = language(); }) }, ...LANGS.map(([l, name]) => h('option', { value: l, lang: l, title: name, selected: l === language() }, l === 'uk' ? 'УК' : l.toUpperCase())));
  return box;
}
