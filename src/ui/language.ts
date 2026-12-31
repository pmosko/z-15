import { LANGS, LANG_KEY, language, tr, type Lang } from '../i18n';
import { ask } from './dialog';
import { h, uid } from './dom';
import { flag } from './icons';

/** Teksty powstają przy starcie, więc zmiana języka wczytuje stronę od nowa. Dane i zaczęty wniosek są zapisane na bieżąco. */
export async function setLanguage(l: Lang): Promise<boolean> {
  if (l === language()) return true;
  try { localStorage.setItem(LANG_KEY, l); location.reload(); return true; } catch { /* bez pamięci dane są tylko na ekranie */ }
  const go = await ask(tr('Zmienić język?'), tr('Przeglądarka nie pozwala zapisać danych, więc wszystko, co tu wpisano, zniknie.'), [[tr('Zostań'), false], [tr('Zmień i wyczyść'), true]]);
  if (go) location.search = `?lang=${l}`;
  return !!go;
}
/** Flaga w nagłówku, a po kliknięciu lista: flaga i nazwa. Nazwa jest zawsze we własnym języku, żeby dało się trafić z powrotem. */
export function languageMenu(): HTMLElement {
  const id = uid('jezyk'), now = LANGS.find(([l]) => l === language())!;
  const list = h('ul', { id, className: 'langs', hidden: true }, ...LANGS.map(([l, name]) => h('li', {}, h('button', { type: 'button', lang: l, 'aria-current': l === language() ? 'true' : null, onclick: () => { show(false); void setLanguage(l); } }, flag(l), h('span', {}, name)))));
  const b = h('button', { type: 'button', className: 'icon', 'aria-label': `${tr('Język')} / Language: ${now[1]}`, 'aria-expanded': 'false', 'aria-controls': id, onclick: () => show(!!list.hidden) }, flag(language()));
  const items = [...list.querySelectorAll('button')], box = h('div', { className: 'lang' }, b, list);
  function show(on: boolean) { list.hidden = !on; b.setAttribute('aria-expanded', String(on)); if (on) (items.find((x) => x.lang === language()) ?? items[0])?.focus(); }
  box.addEventListener('keydown', (e) => {
    if (list.hidden) return;
    if (e.key === 'Escape') { show(false); b.focus(); }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const at = items.indexOf(document.activeElement as HTMLButtonElement); items[(at + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]!.focus(); }
  });
  box.addEventListener('focusout', (e) => { if (e.relatedTarget && !box.contains(e.relatedTarget as Node)) show(false); });
  addEventListener('pointerdown', (e) => { if (!list.hidden && !box.contains(e.target as Node)) show(false); });
  return box;
}
