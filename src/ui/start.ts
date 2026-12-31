import type { App } from './app';
import { h, link } from './dom';
import { whoPicker } from './profiles';
import { ensureSession, stepForm } from './steps';

export const HOW: [string, string][] = [
  ['Dni', 'Pytamy tylko o to, co jest na druku, i podpowiadamy, co zwykle się zaznacza.'],
  ['Dane podajesz raz', 'Ty, dziecko, drugi rodzic i pracodawca. Prosimy o nie dopiero wtedy, gdy trafiają na druk.'],
  ['Sprawdzasz druk', 'Widzisz gotowy wniosek. Klikasz pole, które chcesz zmienić.'],
  ['Podpisujesz', 'Na papierze albo za darmo w mObywatelu. Pokażemy, jak to zrobić.'],
];
export const howItWorks = () => h('ol', { className: 'how' }, ...HOW.map(([t, d]) => h('li', {}, h('h3', {}, t), h('p', {}, d))));

/** Pierwsza wizyta: najpierw wyjaśnienie i pytanie o dni, nic o danych osobowych. */
export function renderStart(root: HTMLElement, app: App) {
  ensureSession(app);
  root.append(...[whoPicker(app)].filter((x) => x !== null), h('div', { className: 'start' },
    h('div', { className: 'pitch' }, h('h1', {}, 'Dziecko chore? Wniosek ', h('span', { className: 'nowrap' }, 'Z-15'), ' zrobisz tutaj'),
      h('p', { className: 'big' }, 'Odpowiadasz na kilka pytań i pobierasz gotowy druk ZUS do podpisu. Za drugim razem wystarczy podać dni.'),
      h('p', {}, h('strong', {}, 'Dane zostają w tej przeglądarce.'), ' Wyjątek: szukanie firmy i podpowiedzi adresów, jeśli ich użyjesz. ', link('Jak to działa', '#/pomoc')),
      h('p', {}, link('Mam już dane, wczytaj plik', '#/dane/kopia')),
      app.store.get().applications.length ? h('p', {}, link(`Utworzone wnioski: ${app.store.get().applications.length}`, '#/dni')) : null),
    h('section', { className: 'card first', 'aria-labelledby': 'first' }, h('h2', { id: 'first' }, 'Kiedy zajmujesz się dzieckiem?'), stepForm(app, 1))),
  h('section', { className: 'band' }, h('h2', {}, 'Cztery kroki do druku'), howItWorks()));
}
