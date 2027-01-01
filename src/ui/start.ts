import { tr } from '../i18n';
import type { App } from './app';
import { h, link } from './dom';
import { whoPicker } from './profiles';
import { ensureSession, stepForm } from './steps';

export const HOW: [string, string][] = [
  [tr('Podajesz dni'), tr('Pytamy tylko o to, co jest na druku, i podpowiadamy, co zwykle się zaznacza.')],
  [tr('Dane podajesz raz'), tr('Ty, osoba pod opieką, rodzina i pracodawca. Prosimy o nie dopiero wtedy, gdy trafiają na druk.')],
  [tr('Sprawdzasz druk'), tr('Widzisz gotowy wniosek. Klikasz pole, które chcesz zmienić.')],
  [tr('Podpisujesz'), tr('Na papierze albo za darmo w mObywatelu. Pokażemy, jak to zrobić.')],
];
export const howItWorks = () => h('ol', { className: 'how' }, ...HOW.map(([t, d]) => h('li', {}, h('h3', {}, t), h('p', {}, d))));

/** Pierwsza wizyta: najpierw wyjaśnienie i pytanie o dni, nic o danych osobowych. */
export function renderStart(root: HTMLElement, app: App) {
  ensureSession(app);
  root.append(...[whoPicker(app)].filter((x) => x !== null), h('div', { className: 'start' },
    h('div', { className: 'pitch' }, h('h1', {}, tr('Dziecko chore? Wniosek '), h('span', { className: 'nowrap' }, 'Z-15'), tr(' zrobisz tutaj')),
      h('p', { className: 'big' }, tr('Odpowiadasz na kilka pytań i pobierasz gotowy druk ZUS do podpisu. Za drugim razem wystarczy podać dni.')),
      h('p', {}, tr('Za pierwszym razem przygotuj numery PESEL: swój, dziecka i drugiego rodzica. Wniosek zrobisz też na męża, żonę, rodzica, dorosłe dziecko lub wnuka.')),
      h('p', {}, h('strong', {}, tr('Dane zostają w tej przeglądarce.')), tr(' Wyjątek: szukanie firmy i podpowiedzi adresów pytają publiczne rejestry. '), link(tr('Co dzieje się z danymi'), '#/pomoc/gdzie-dane')),
      h('p', {}, link(tr('Mam już dane, wczytaj plik'), '#/dane/kopia')),
      app.store.get().applications.length ? h('p', {}, link(tr`Utworzone wnioski: ${app.store.get().applications.length}`, '#/dni')) : null),
    h('section', { className: 'card first', 'aria-labelledby': 'first' }, h('h2', { id: 'first' }, tr('Kiedy sprawujesz opiekę?')), stepForm(app, 'dni'))),
  h('section', { className: 'band' }, h('h2', {}, tr('Jak to działa')), howItWorks()));
}
