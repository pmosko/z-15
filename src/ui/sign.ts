import { tr } from '../i18n';
import { activeRecords, samePayer } from '../domain/ledger';
import { usePayer } from '../domain/payers';
import { sharesDay } from '../domain/records';
import type { App } from './app';
import { isMissing, missingFields, titleOf } from './groups';
import { payerName, payersLeft } from './profiles';
import { PRINT, hashOf } from './router';
import { sessionFor } from './session';
import { check } from './check';
import { downloadAgain } from './create';
import { button, h, link, outside } from './dom';

export const ATTACHMENTS = [
  tr('chore dziecko lub inna chora osoba: nic, jeśli zwolnienie jest elektroniczne; przy zwolnieniu z zagranicy samo zaświadczenie'),
  tr('zamknięty żłobek, przedszkole lub szkoła: Twoje oświadczenie'),
  tr('chora niania lub dzienny opiekun: oświadczenie albo zaświadczenie lekarskie opiekuna'),
  tr('poród, choroba lub pobyt drugiego rodzica w szpitalu: zaświadczenie lekarskie'),
  tr('izolacja dziecka: decyzja'),
  tr('dziecko z orzeczeniem od 14 lat (zdrowe: od 8 lat): orzeczenie'),
];
export const MOBYWATEL = 'https://podpis.mobywatel.gov.pl';
const steps = (...items: (string | Node)[][]) => h('ol', {}, ...items.map((i) => h('li', {}, ...i)));

export const signing = () => h('div', { className: 'two' },
  h('section', { className: 'card', 'aria-labelledby': 'paper' }, h('h2', { id: 'paper' }, tr('Na papierze')), steps([tr('Wydrukuj wszystkie 5 stron.')], [tr('Podpisz się na stronie 5, na linii za miejscowością. Jeśli jej tam nie ma, dopisz ją odręcznie.')], [tr('Oddaj oryginał pracodawcy. Skan wystarczy, gdy zasiłek wypłaca pracodawca, czyli gdy zgłasza do ubezpieczenia ponad 20 osób. Gdy wypłaca ZUS, potrzebny jest oryginał. Jeśli nie wiesz, kto wypłaca, zapytaj w kadrach.')])),
  h('section', { className: 'card', 'aria-labelledby': 'mob' }, h('h2', { id: 'mob' }, tr('Elektronicznie w mObywatelu')),
    h('p', { className: 'muted' }, tr('W sprawach prywatnych podpiszesz za darmo do 5 plików w miesiącu. Potrzebujesz e-dowodu, numeru CAN (6 cyfr z przodu dowodu) i telefonu z NFC, czyli z płatnościami zbliżeniowymi, oraz aplikacji mObywatel.')),
    steps([tr('Na komputerze otwórz '), outside('podpis.mobywatel.gov.pl', MOBYWATEL), tr(' albo w telefonie: Usługi, Sprawy urzędowe, Podpis kwalifikowany.')], [tr('Wybierz pobrany PDF i dostawcę podpisu.')], [tr('W telefonie zeskanuj kod QR, wpisz numer CAN i przyłóż e-dowód.')], [tr('Pobierz podpisany plik i wyślij go pracodawcy bez drukowania.')]),
    h('p', { className: 'muted' }, tr('Pliku nie wyślemy za Ciebie. W mObywatelu wybierasz go samodzielnie.'))));
export const attachments = () => h('div', {}, h('ul', {}, ...ATTACHMENTS.map((a) => h('li', {}, a))), h('p', {}, tr('Gdy zasiłek wypłaca ZUS, pracodawca dołącza zaświadczenie Z-3.')));

/** Drugi obecny pracodawca potrzebuje takiego samego wniosku na te same dni. */
function twin(app: App): HTMLElement[] {
  const s = app.store.get(), ses = app.session!;
  if (ses.payer) return [];
  const left = payersLeft(s, (p) => activeRecords(s).some((r) => samePayer(r.payer, p) && sharesDay(r.draft, ses.draft)));
  return left.map(({ p, i }) => h('p', { className: 'note resume' }, h('span', {}, tr`Pracujesz też w: ${payerName(p)}. Ten pracodawca potrzebuje osobnego wniosku.`), button(tr('Zrób taki sam wniosek'), () => {
    const draft = { ...app.session!.draft, payerChange: null, previousPayerDays: null };
    if (!app.save((x) => usePayer(x, i))) return;
    app.setSession({ ...sessionFor(draft), step: PRINT, touched: true }); app.go({ page: 'step', step: PRINT });
  }, 'btn primary')));
}
export function renderSign(root: HTMLElement, app: App) {
  const ses = app.session!, record = app.store.get().applications.find((r) => r.id === ses.recordId);
  const now = check(app), empty = missingFields(now.warnings, now.answers), issues = now.warnings.filter((w) => w.level === 'warning' && !isMissing(w, now.answers)), wrong = issues.length;
  root.append(h('div', { className: 'done' }, h('h1', {}, empty.length ? tr('PDF gotowy, ale niepełny') : tr('PDF gotowy. Teraz go podpisz')),
    empty.length + wrong ? h('div', { className: 'note incomplete', role: 'group', 'aria-label': tr('Do poprawy przed podpisem') }, empty.length ? h('p', {}, h('strong', {}, tr('Uzupełnij przed podpisaniem: ')), `${empty.map((m) => titleOf(m.group, now.d.kind === 'relative')).join(', ')}.`) : null, wrong ? h('div', {}, h('p', {}, tr`Ostrzeżenia do sprawdzenia: ${wrong}.`), h('ul', {}, ...issues.map((w) => h('li', {}, w.message)))) : null, link(tr('Wróć do druku i popraw'), hashOf({ page: 'step', step: PRINT }), 'btn primary')) : null,
    h('p', { className: 'lead' }, tr('Plik jest w folderze z pobranymi plikami, a wniosek w „Dniach opieki”. Podpisz cały wniosek na papierze albo cały elektronicznie. Nie łącz obu sposobów.')),
    ses.corrects && h('p', { className: 'note' }, tr('Jeśli poprzednia wersja trafiła już do pracodawcy, daj mu znać o zmianie.')),
    ...twin(app),
    signing(),
    h('details', { className: 'card' }, h('summary', {}, tr('Jakie załączniki?')), attachments()),
    h('div', { className: 'actions' }, record && button(tr('Pobierz PDF jeszcze raz'), () => void downloadAgain(app, record)), empty.length + wrong ? null : link(tr('Wróć do druku'), hashOf({ page: 'step', step: PRINT }), 'btn'), link(tr('Wróć na start'), '#/', 'btn primary'))));
}
