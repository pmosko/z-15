import { LANGS, language, tr, type Lang } from '../i18n';
import { setLanguage } from './language';
import { hintsSwitch } from './consent';
import { choice, h, link, outside } from './dom';
import { readTheme, setTheme, type Theme } from './theme';
import { VERSION, releaseUrl } from './version';

const card = (title: string, ...body: Node[]) => h('section', { className: 'card', 'aria-label': title }, h('h2', {}, title), ...body);
function languageChoice(): HTMLElement {
  const q = choice<Lang>(tr('Język strony'), LANGS, language(), (l) => void setLanguage(l).then((ok) => { if (!ok) q.set(language()); }));
  return q.el;
}
export function renderSettings(root: HTMLElement) {
  root.append(h('div', { className: 'narrow' }, h('h1', {}, tr('Ustawienia')),
    card(tr('Wygląd'), choice<Theme>(tr('Motyw'), [['light', tr('Jasny')], ['system', tr('Jak w systemie')], ['dark', tr('Ciemny')]], readTheme(), setTheme).el),
    card(tr('Język'), languageChoice(), h('p', { className: 'muted' }, tr('Druk i PDF są zawsze po polsku, bo czyta je polski urząd.'))),
    card(tr('Podpowiedzi adresów'), hintsSwitch(), h('p', { className: 'muted' }, tr('Rejestr widzi też Twój adres IP, tak jak każda odwiedzana strona. Nazwisko, PESEL, numer lokalu i dane dziecka nie są wysyłane.'))),
    card(tr('Dane i kopia'), h('p', {}, tr('Kopię, przenoszenie i usuwanie danych znajdziesz w dziale '), link(tr('Dane'), '#/dane/kopia'), '.')),
    card(tr('Wersja'), h('p', {}, outside(VERSION.number, releaseUrl), ` (${VERSION.date})`))));
}
