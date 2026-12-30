import templateUrl from '../assets/z15.pdf?url';
import { ZUS_PAGE } from './app';
import { h, link, outside } from './dom';
import { attachments, signing } from './sign';
import { howItWorks } from './start';

const part = (title: string, ...body: Node[]) => h('section', { className: 'card' }, h('h2', {}, title), ...body);
const p = (...x: (string | Node)[]) => h('p', {}, ...x);
export function renderHelp(root: HTMLElement) {
  root.append(h('div', { className: 'narrow' }, h('h1', {}, 'Jak to działa'),
    h('p', { className: 'lead' }, 'Z-15 to wniosek o zasiłek opiekuńczy na dziecko. Składasz go u pracodawcy, gdy zamiast pracować zajmujesz się dzieckiem. Ta strona wypełnia druk ZUS, a Ty go sprawdzasz i podpisujesz.'),
    howItWorks(),
    part('Gdzie są moje dane?', p('Tylko w tej przeglądarce. Strona nie ma konta ani serwera z danymi. Nie są zaszyfrowane, więc na wspólnym komputerze użyj osobnego profilu przeglądarki albo usuń dane po pracy.'),
      p('Są dwa wyjątki i oba zależą od Ciebie. „Szukaj” przy pracodawcy wysyła wpisaną nazwę lub NIP do publicznych rejestrów: GLEIF, KRS i wykazu podatników VAT. Podpowiedzi adresów, gdy je włączysz, wysyłają miejscowość, ulicę i numer domu do rejestru GUGiK. Te rejestry widzą też adres IP, jak każda strona.'),
      p('Przeglądarka może kiedyś wyczyścić dane, dlatego warto mieć ', link('zaszyfrowaną kopię', '#/dane/kopia'), '. Tym samym plikiem przeniesiesz dane na telefon.')),
    part('Ile dni przysługuje?', p('W roku kalendarzowym rodzina ma łącznie 60 dni, niezależnie od liczby dzieci i opiekunów. W tym mieści się:'),
      h('ul', {}, h('li', {}, 'do 60 dni na chore dziecko do 14 lat albo zdrowe do 8 lat, np. gdy zamknięto przedszkole,'), h('li', {}, 'do 30 dni na dziecko z orzeczeniem w sytuacjach z trzeciego wiersza druku,'), h('li', {}, 'do 14 dni na dziecko od 14 lat albo innego chorego członka rodziny.')),
      p('To dni kalendarzowe, a nie robocze: zasiłek przysługuje też za soboty, niedziele i święta, jeśli mieszczą się w okresie opieki.'),
      p('Licznik uwzględnia też dni drugiego rodzica, jeśli dopiszesz je w ', link('Dniach opieki', '#/dni'), '. Ostatecznie dni liczy ZUS.')),
    part('Skąd ostrzeżenia?', p('Strona sprawdza daty, numery i limity. Ostrzeżenie nigdy nie blokuje pobrania PDF, decyzja należy do Ciebie.')),
    h('h2', {}, 'Jak podpisać?'), signing(),
    part('Jakie załączniki?', attachments()),
    part('Czego ta strona nie robi?', p('Nie jest stroną ZUS i nie wysyła wniosku. Nie jest też poradą prawną. Oryginalny druk znajdziesz na ', outside('stronie ZUS', ZUS_PAGE), '.'), p(outside('Cały pusty druk z informacją ZUS (PDF, 9 stron)', templateUrl)))));
}
