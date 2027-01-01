import { tr } from '../i18n';
import templateUrl from '../assets/z15.pdf?url';
import { ZUS_PAGE } from './app';
import { h, link, outside } from './dom';
import { helpSearch } from './helpSearch';
import { attachments } from './attachments';
import { signing } from './sign';
import { howItWorks } from './start';

const part = (title: string, ...body: Node[]) => h('section', { className: 'card' }, h('h2', {}, title), ...body);
const p = (...x: (string | Node)[]) => h('p', {}, ...x);
export function renderHelp(root: HTMLElement, entry?: string) {
  root.append(h('div', { className: 'narrow' }, h('h1', {}, tr('Pomoc')),
    h('p', { className: 'lead' }, tr('Z-15 to wniosek o zasiłek opiekuńczy na dziecko albo inną chorą osobę z rodziny. Składasz go u pracodawcy, gdy zamiast pracować opiekujesz się bliskim. Ta strona wypełnia druk ZUS, a Ty go sprawdzasz i podpisujesz.')),
    helpSearch(entry),
    h('h2', {}, tr('Jak to działa')), howItWorks(),
    part(tr('Gdzie są moje dane?'), p(tr('Tylko w tej przeglądarce. Strona nie ma kont ani serwera z danymi. Dane nie są zaszyfrowane, więc na wspólnym komputerze użyj osobnego profilu przeglądarki albo usuń je, gdy skończysz.')),
      p(tr('Są dwa wyjątki i oba zależą od Ciebie. „Szukaj” przy pracodawcy wysyła wpisaną nazwę lub NIP do publicznych rejestrów: GLEIF, KRS i wykazu podatników VAT. Podpowiedzi adresów wysyłają miejscowość, ulicę i numer domu do państwowego rejestru GUGiK, gdy wpisujesz swój adres; wyłączysz je w Ustawieniach. Te rejestry widzą też Twój adres IP, jak każda odwiedzana strona.')),
      p(tr('Przeglądarka może kiedyś wyczyścić dane, dlatego warto mieć '), link(tr('zaszyfrowaną kopię'), '#/dane/kopia'), tr('. Tym samym plikiem przeniesiesz dane na telefon.'))),
    h('h2', {}, tr('Jak podpisać?')), signing(),
    part(tr('Jakie załączniki?'), attachments()),
    part(tr('Czego ta strona nie robi?'), p(tr('Nie jest stroną ZUS i nie wysyła wniosku. Nie jest też poradą prawną. Oryginalny druk znajdziesz na '), outside(tr('stronie ZUS'), ZUS_PAGE), '.'), p(outside(tr('Cały pusty druk z informacją ZUS (PDF, 9 stron)'), templateUrl)))));
}
