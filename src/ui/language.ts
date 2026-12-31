import { LANGS, LANG_KEY, language, tr, type Lang } from '../i18n';
import { h } from './dom';

/** Teksty powstają przy starcie, więc zmiana języka wczytuje stronę od nowa. Dane i zaczęty wniosek są zapisane na bieżąco. */
export function setLanguage(l: Lang) {
  if (l === language()) return;
  try { localStorage.setItem(LANG_KEY, l); location.reload(); } catch { location.search = `?lang=${l}`; }
}
export function languageSelect(): HTMLElement {
  const box = h('select', { 'aria-label': `${tr('Język')} / Language`, onchange: () => setLanguage(box.value as Lang) }, ...LANGS.map(([l, name]) => h('option', { value: l, lang: l, title: name, selected: l === language() }, l === 'uk' ? 'УК' : l.toUpperCase())));
  return box;
}
