import { hintsSwitch } from './consent';
import { choice, h, link, outside } from './dom';
import { readTheme, setTheme, type Theme } from './theme';
import { VERSION, commitUrl } from './version';

const card = (title: string, ...body: Node[]) => h('section', { className: 'card', 'aria-label': title }, h('h2', {}, title), ...body);
export function renderSettings(root: HTMLElement) {
  root.append(h('div', { className: 'narrow' }, h('h1', {}, 'Ustawienia'),
    card('Wygląd', choice<Theme>('Motyw', [['light', 'Jasny'], ['system', 'Jak w systemie'], ['dark', 'Ciemny']], readTheme(), setTheme).el),
    card('Podpowiedzi adresów', hintsSwitch(), h('p', { className: 'muted' }, 'Rejestr widzi też adres IP, tak jak każda strona. Nazwisko, PESEL, numer lokalu i dane dziecka nie są wysyłane.')),
    card('Dane i kopia', h('p', {}, 'Kopia, przenoszenie i usuwanie danych są w ', link('Danych', '#/dane/kopia'), '.')),
    card('Wersja', h('p', {}, VERSION.date, ' · ', outside(VERSION.hash, commitUrl), h('span', { className: 'muted' }, ' (zmiany w kodzie na GitHubie)')))));
}
