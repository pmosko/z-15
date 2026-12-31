import { activeRecords, samePayer } from '../domain/ledger';
import { usePayer } from '../domain/payers';
import { sharesDay } from '../domain/records';
import type { App } from './app';
import { payerName, payersLeft } from './profiles';
import { sessionFor } from './session';
import { downloadAgain } from './create';
import { button, h, link, outside } from './dom';

export const ATTACHMENTS = [
  'chore dziecko: nic, jeśli zwolnienie jest elektroniczne; przy zwolnieniu z zagranicy samo zaświadczenie',
  'zamknięty żłobek, przedszkole lub szkoła: Twoje oświadczenie',
  'chora niania lub dzienny opiekun: oświadczenie albo zaświadczenie lekarskie opiekuna',
  'poród, choroba lub szpital drugiego rodzica: zaświadczenie lekarskie',
  'izolacja dziecka: decyzja',
  'dziecko z orzeczeniem od 14 lat (zdrowe: od 8 lat): orzeczenie',
];
export const MOBYWATEL = 'https://podpis.mobywatel.gov.pl';
const steps = (...items: (string | Node)[][]) => h('ol', {}, ...items.map((i) => h('li', {}, ...i)));

export const signing = () => h('div', { className: 'two' },
  h('section', { className: 'card', 'aria-labelledby': 'paper' }, h('h2', { id: 'paper' }, 'Na papierze'), steps(['Wydrukuj wszystkie 5 stron.'], ['Podpisz się na stronie 5, na linii za miejscowością. Jeśli jej tam nie ma, dopisz ją odręcznie.'], ['Zeskanuj wszystkie strony i wyślij pracodawcy albo oddaj oryginał.'])),
  h('section', { className: 'card', 'aria-labelledby': 'mob' }, h('h2', { id: 'mob' }, 'Elektronicznie w mObywatelu'),
    h('p', { className: 'muted' }, 'Za darmo do 5 plików w miesiącu, w sprawach prywatnych. Potrzebujesz e-dowodu, numeru CAN z jego awersu i telefonu z NFC z aplikacją mObywatel.'),
    steps(['Na komputerze otwórz ', outside('podpis.mobywatel.gov.pl', MOBYWATEL), ' albo w telefonie: Usługi, Sprawy urzędowe, Podpis kwalifikowany.'], ['Wybierz pobrany PDF i dostawcę podpisu.'], ['Potwierdź w telefonie: kod QR, kod CAN i przyłożenie e-dowodu.'], ['Pobierz podpisany plik i wyślij go pracodawcy bez drukowania.']),
    h('p', { className: 'muted' }, 'Pliku nie wyślemy tam za Ciebie: wybierasz go samodzielnie.')));
export const attachments = () => h('div', {}, h('ul', {}, ...ATTACHMENTS.map((a) => h('li', {}, a))), h('p', {}, 'Gdy zasiłek wypłaca ZUS, pracodawca dołącza zaświadczenie Z-3.'));

/** Drugi obecny pracodawca potrzebuje takiego samego wniosku na te same dni. */
function twin(app: App): HTMLElement[] {
  const s = app.store.get(), ses = app.session!;
  if (ses.payer) return [];
  const left = payersLeft(s, (p) => activeRecords(s).some((r) => samePayer(r.payer, p) && sharesDay(r.draft, ses.draft)));
  return left.map(({ p, i }) => h('p', { className: 'note resume' }, h('span', {}, `Pracujesz też w: ${payerName(p)}. Ten pracodawca potrzebuje osobnego wniosku.`), button('Zrób taki sam wniosek', () => {
    const draft = { ...app.session!.draft, payerChange: null, previousPayerDays: null };
    if (!app.save((x) => usePayer(x, i))) return;
    app.setSession({ ...sessionFor(draft), step: 4, touched: true }); app.go({ page: 'step', step: 4 });
  }, 'btn primary')));
}
export function renderSign(root: HTMLElement, app: App) {
  const ses = app.session!, record = app.store.get().applications.find((r) => r.id === ses.recordId);
  root.append(h('div', { className: 'done' }, h('h1', {}, 'PDF gotowy. Teraz podpis'), h('p', { className: 'lead' }, 'Plik jest w pobranych, a wniosek w historii. Podpisz go w jeden z dwóch sposobów i nie mieszaj ich: albo cały na papierze, albo cały elektronicznie.'),
    ses.corrects && h('p', { className: 'note' }, 'Jeśli poprzednia wersja trafiła już do pracodawcy, daj mu znać o zmianie.'),
    ...twin(app),
    signing(),
    h('details', { className: 'card' }, h('summary', {}, 'Jakie załączniki?'), attachments()),
    h('div', { className: 'actions' }, record && button('Pobierz PDF jeszcze raz', () => void downloadAgain(app, record)), link('Wróć do druku', '#/wniosek/4', 'btn'), link('Gotowe, na start', '#/', 'btn primary'))));
}
