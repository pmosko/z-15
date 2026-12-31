import { describe, expect, test } from 'vitest';
import { buildAnswers, newDraft, resolve, reuse, spouseSection } from '../../src/domain/answers';
import { FIELD } from '../../src/pdf/fields';
import type { Applicant, Draft, FormAnswers, Payer, State } from '../../src/domain/types';
import { ACCOUNT, NIP, NIP2, PESEL, baseState, child, draft, manual, period, record } from '../helpers/state';
import { makePesel, makeRegon14 } from '../helpers/ids';

const A01: FormAnswers = {
  text: {
    'me.pesel': PESEL.me, 'me.firstName': 'ADAM', 'me.lastName': 'KOWALSKI', 'me.street': 'LIPOWA', 'me.house': '3', 'me.postcode': '00-950', 'me.city': 'WARSZAWA',
    'payer.nip': NIP, 'payer.name': 'FIRMA TESTOWA SP. Z O.O.', account: ACCOUNT, period: '07.01.2027',
    'child.pesel': PESEL.ola, 'child.firstName': 'OLA', 'child.lastName': 'KOWALSKA', 'child.relationship': 'CÓRKA',
    'parent.pesel': PESEL.parent, 'parent.firstName': 'EWA', 'parent.lastName': 'KOWALSKA', date: '07012027', 'date.place': 'WARSZAWA',
  },
  checks: ['child.disability.no', 'decl.household.no', 'decl.shared.no', 'decl.payer.unchanged', 'parent.received.no'],
};
const run = (s: Partial<State> = {}, d: Partial<Draft> = {}) => buildAnswers(baseState(s), draft({ shared: null, payerChange: null, ...d }));
/** Różnice względem A-01: '' = pole ma być puste; checks w całości, gdy podane. */
function differs(got: FormAnswers, text: Record<string, string>, swap: Record<string, string | string[]> = {}) {
  const want = { ...A01.text, ...text };
  for (const k of Object.keys(want)) if (want[k] === '') delete want[k];
  expect(got.text).toEqual(want);
  expect([...got.checks].sort()).toEqual(A01.checks.flatMap((c) => swap[c] ?? c).sort());
}
const me = (o: Partial<Applicant>): Partial<State> => ({ applicant: { ...baseState().applicant, ...o } });
const payer = (o: Partial<Payer>): Partial<State> => ({ payer: { nip: '', regon: '', pesel: '', document: '', name: 'Firma Testowa sp. z o.o.', ...o } });
const noPesel = { pesel: '', birthDate: '2021-06-01', document: 'paszport ab 123' };
const teen = (o = {}) => child({ identity: { pesel: makePesel('2012-01-10'), birthDate: '', document: '' }, ...o });
const teenPesel = makePesel('2012-01-10');

test('A-01 wzór bazowy', () => expect(run()).toEqual(A01));
test('wszystkie klucze istnieją w mapie pól', () => { for (const k of [...Object.keys(A01.text), ...A01.checks]) expect(FIELD.has(k), k).toBe(true); });

describe('osoby i płatnik', () => {
  test('A-04 wnioskodawca bez PESEL', () => differs(run(me({ identity: { ...noPesel, birthDate: '1990-05-17' } })), { 'me.pesel': '', 'me.birthDate': '17051990', 'me.document': 'PASZPORT AB 123' }));
  test('A-05 dziecko bez PESEL', () => differs(run({ children: [child({ identity: noPesel })] }), { 'child.pesel': '', 'child.birthDate': '01062021', 'child.document': 'PASZPORT AB 123' }));
  test('A-06 drugi rodzic bez PESEL', () => differs(run({ parents: [{ ...baseState().parents[0]!, identity: noPesel }] }), { 'parent.pesel': '', 'parent.birthDate': '01062021', 'parent.document': 'PASZPORT AB 123' }));
  test('A-07 PESEL wypiera zapisany dokument', () => differs(run(me({ identity: { ...noPesel, pesel: PESEL.me } })), {}));
  test('A-09 płatnik z REGON', () => { const r = makeRegon14('1234567851234'); differs(run(payer({ regon: r })), { 'payer.nip': '', 'payer.regon': r }); });
  test('A-10 płatnik z PESEL', () => differs(run(payer({ pesel: PESEL.me })), { 'payer.nip': '', 'payer.pesel': PESEL.me }));
  test('A-11 płatnik z dokumentem', () => differs(run(payer({ document: 'dowód x1' })), { 'payer.nip': '', 'payer.document': 'DOWÓD X1' }));
  test('NIP wypiera niższe identyfikatory płatnika', () => differs(run(payer({ nip: NIP, regon: '123456785', pesel: PESEL.me, document: 'x' })), {}));
  test('A-13 konto z PL i spacjami', () => differs(run(me({ account: 'PL ' + ACCOUNT.replace(/(....)/g, '$1 ') })), {}));
  test('A-15 brak konta', () => differs(run(me({ account: '' })), { account: '' }));
  test('A-17 adres za granicą', () => differs(run(me({ address: { ...baseState().applicant.address, postcode: '10115', city: 'Berlin', country: 'Niemcy' } })), { 'me.postcode': '10115', 'date.place': 'BERLIN', 'me.city': 'BERLIN', 'me.country': 'NIEMCY' }));
  test('A-19 kraj „Polska” zostaje pusty', () => differs(run(me({ address: { ...baseState().applicant.address, country: ' Polska ' } })), {}));
  test('A-21 lokal i telefon', () => differs(run(me({ phone: '600 100 200', address: { ...baseState().applicant.address, flat: '12a' } })), { 'me.flat': '12A', 'me.phone': '600 100 200' }));
  test('A-24 uwagi', () => differs(run({}, { notes: 'Płatnik drugiego rodzica: X' }), { notes: 'PŁATNIK DRUGIEGO RODZICA: X' }));
  test('A-26 nowe dane nie zmieniają zapisanego wniosku', () => {
    const r = record({}, { answers: run() });
    const s = baseState({ applications: [r], ...me({ phone: '1', account: '' }) });
    expect(s.applications[0]!.answers).toEqual(A01); expect(buildAnswers(s, draft()).text.account).toBeUndefined();
  });
});

describe('okres i data', () => {
  const p = (...periods: Draft['periods']) => run({}, { periods }).text.period;
  test('B-01 jeden dzień', () => expect(p(period('2027-01-07'))).toBe('07.01.2027'));
  test('B-02 okres', () => expect(p(period('2027-01-07', '2027-01-13'))).toBe('07.01.2027–13.01.2027'));
  test('B-03 dwa okresy (interpretacja zapisu)', () => expect(p(period('2027-01-07'), period('2027-01-14', '2027-01-15'))).toBe('07.01.2027; 14.01.2027–15.01.2027'));
  test('B-04 numer zwolnienia', () => expect(p(period('2027-01-07', '2027-01-07', 'ab 1234567'))).toBe('07.01.2027 (ZLA AB 1234567)'));
  test('B-11 podpis przed końcem opieki (interpretacja)', () => expect(run({}, { periods: [period('2027-01-07', '2027-01-13')], date: '2027-01-08' }).text.date).toBe('08012027'));
  test('W-11 zamknięte przedszkole: druk jak zwykle, bez numeru zwolnienia', () => differs(run({}, { kind: 'healthy' }), {}));
});

describe('lata', () => {
  const dec = manual({ year: 2026, period: period('2026-12-07', '2026-12-11') });
  test('C-01 grudniowe dni rodzica nie przechodzą na styczeń (interpretacja)', () => differs(run({ manual: [dec] }), {}));
  test('C-02 jeden wniosek przez Nowy Rok: odpowiedzi za rok początku (interpretacja)', () => {
    const a = run({ manual: [dec] }, { periods: [period('2026-12-28', '2027-01-03')], date: '2027-01-04' });
    expect(a.checks).toContain('parent.received.yes'); expect(a.text['parent.days.a']).toBe('5');
  });
  test('C-03 dwa wnioski: każdy ze swoim rokiem (interpretacja)', () => {
    expect(run({ manual: [dec] }, { periods: [period('2026-12-28', '2026-12-31')], date: '2027-01-04' }).checks).toContain('parent.received.yes');
    expect(run({ manual: [dec] }, { periods: [period('2027-01-01', '2027-01-03')], date: '2027-01-04' }).checks).toContain('parent.received.no');
  });
  test('B-13 wniosek po czasie: odpowiedzi za rok opieki (interpretacja)', () => {
    const a = run({ manual: [dec] }, { periods: [period('2026-07-01', '2026-07-08')], date: '2027-01-05' });
    expect(a.text['parent.days.a']).toBe('5');
  });
  test('C-05 zmiana pracodawcy w poprzednim roku', () => expect(run({ payerChange: { year: 2026, answer: 'yes' } }).checks).toContain('decl.payer.unchanged'));
  test('C-06 zmiana pamiętana do końca roku (interpretacja)', () => expect(run({ payerChange: { year: 2027, answer: 'no' } }, { periods: [period('2027-07-01')] }).checks).toContain('decl.payer.no'));
});

describe('oświadczenia', () => {
  test('W-04 15 lat we wspólnym gospodarstwie', () => differs(run({ children: [teen()] }), { 'child.pesel': teenPesel }, { 'decl.shared.no': 'decl.shared.yes' }));
  test('W-05 15 lat bez wspólnego gospodarstwa', () => differs(run({ children: [teen({ sharedHousehold: false })] }), { 'child.pesel': teenPesel }));
  test('W-08 15 lat z orzeczeniem', () => differs(run({ children: [teen()] }, { disability: 'yes' }), { 'child.pesel': teenPesel }, { 'decl.shared.no': 'decl.shared.yes', 'child.disability.no': 'child.disability.yes' }));
  test('W-03 pkt 2 wynika z dni po 14. urodzinach', () => expect(run({ children: [child({ identity: { ...noPesel, birthDate: '2013-03-15' } })] }, { periods: [period('2027-03-12', '2027-03-18')] }).checks).toContain('decl.shared.yes'));
  test('E-01 domownik nie może', () => differs(run({}, { household: 'no', householdDays: '' }), {}));
  test('E-02 domownik może 9 stycznia', () => differs(run({}, { household: 'yes', householdDays: '09.01.2027' }), { 'decl.household.days': '09.01.2027' }, { 'decl.household.no': 'decl.household.yes' }));
  test('E-05 po zmianie na NIE daty znikają', () => differs(run({}, { household: 'no', householdDays: '09.01.2027' }), {}));
  test('E-09 nie zmieniałem płatnika, zapisane dni nie trafiają na druk', () => differs(run({}, { payerChange: 'unchanged', previousPayerDays: { a: 4, b: 0, c: 0 } }), {}));
  test('E-10 zmiana bez zasiłku', () => differs(run({}, { payerChange: 'no' }), {}, { 'decl.payer.unchanged': 'decl.payer.no' }));
  test('E-11 zmiana, a 4', () => differs(run({}, { payerChange: 'yes', previousPayerDays: { a: 4, b: 0, c: 0 } }), { 'decl.payer.days.a': '4' }, { 'decl.payer.unchanged': ['decl.payer.yes', 'decl.payer.row.a'] }));
  test('E-12 zmiana, a 4 i b 2', () => differs(run({}, { payerChange: 'yes', previousPayerDays: { a: 4, b: 2, c: 0 } }), { 'decl.payer.days.a': '4', 'decl.payer.days.b': '2' }, { 'decl.payer.unchanged': ['decl.payer.yes', 'decl.payer.row.a', 'decl.payer.row.b'] }));
  test('E-24 zmiana, wiersz c oraz a+b+c', () => {
    expect(run({}, { payerChange: 'yes', previousPayerDays: { a: 0, b: 0, c: 3 } }).checks).toContain('decl.payer.row.c');
    const a = run({}, { payerChange: 'yes', previousPayerDays: { a: 1, b: 2, c: 3 } });
    expect([a.text['decl.payer.days.a'], a.text['decl.payer.days.b'], a.text['decl.payer.days.c']]).toEqual(['1', '2', '3']);
  });
  test('E-14 dni u poprzedniego płatnika podpowiadane z historii (interpretacja)', () => {
    const s = { payerChange: { year: 2027, answer: 'yes' as const }, applications: [record({ periods: [period('2027-01-02', '2027-01-05')] }, { payer: { ...baseState().payer, nip: NIP2, name: 'Inna Firma' } })] };
    expect(run(s).text['decl.payer.days.a']).toBe('4');
  });
  test('E-18 orzeczenie puste: oba pola puste', () => differs(run({}, { disability: null }), {}, { 'child.disability.no': [] }));
  test('E-23 puste odpowiedzi nie powodują błędu', () => expect(run({}, { household: null }).checks).not.toContain('decl.household.no'));
});

describe('drugi rodzic i małżonek', () => {
  const p = (o: Partial<Parameters<typeof manual>[0]>) => run({ manual: [manual(o)] });
  test('F-01 małżonek jest rodzicem: sekcja małżonka pusta', () => { expect(spouseSection(baseState(), child())).toBe('isParent'); expect([...Object.keys(run().text), ...run().checks].filter((k) => k.startsWith('spouse'))).toEqual([]); });
  test('F-02 bez ślubu (interpretacja)', () => { const a = run(me({ marital: 'single', spouseId: null })); expect(a.text).toEqual(A01.text); expect(a.checks.sort()).toEqual([...A01.checks, 'spouse.none'].sort()); });
  test('F-03 drugi rodzic nieznany (interpretacja małżonka)', () => {
    const a = run({ ...me({ marital: 'single', spouseId: null }), children: [child({ otherParentUnknown: true, otherParentId: null })] });
    expect(Object.keys(a.text).filter((k) => k.startsWith('parent'))).toEqual([]);
    expect(a.checks.filter((k) => /parent|spouse/.test(k)).sort()).toEqual(['parent.unknown', 'spouse.none']);
  });
  test('F-04 nieznany wypiera zapisane dane i dni', () => {
    const a = run({ children: [child({ otherParentUnknown: true })], manual: [manual({ days: { a: 3, b: 0, c: 0 } })] }, { parentReceived: 'yes' });
    expect([...Object.keys(a.text), ...a.checks].filter((k) => k.startsWith('parent'))).toEqual(['parent.unknown']);
  });
  test('F-08 rodzic nie brał', () => differs(run(), {}));
  test('F-09 brał 3 dni', () => differs(p({ days: { a: 3, b: 0, c: 0 } }), { 'parent.days.a': '3' }, { 'parent.received.no': ['parent.received.yes', 'parent.row.a'] }));
  test('F-10 dni na wszystkie dzieci razem', () => expect(run({ manual: [manual({ days: { a: 3, b: 0, c: 0 } }), manual({ days: { a: 5, b: 0, c: 0 } })] }).text['parent.days.a']).toBe('8'));
  test('F-11 wiersze a i b', () => expect(p({ days: { a: 3, b: 2, c: 0 } }).text).toMatchObject({ 'parent.days.a': '3', 'parent.days.b': '2' }));
  test('F-21 wiersze a i c', () => expect(p({ days: { a: 1, b: 0, c: 2 } }).checks).toEqual(expect.arrayContaining(['parent.row.a', 'parent.row.c'])));
  test('F-12 odpowiedź użytkownika ma pierwszeństwo', () => differs(run({ manual: [manual({ days: { a: 3, b: 0, c: 0 } })] }, { parentReceived: 'no' }), {}));
  test('dni innego rodzica nie trafiają na druk tego dziecka', () => differs(p({ personId: 'ktoś', days: { a: 3, b: 0, c: 0 } }), {}));
  test('F-20 brak wskazanego rodzica: sekcja pusta, bez zgadywania (interpretacja)', () => expect([...Object.keys(run({ children: [child({ otherParentId: null })] }).text), ...run({ children: [child({ otherParentId: null })] }).checks].filter((k) => k.startsWith('parent'))).toEqual([]));
  test('F-05 małżonek spoza rodziców', () => expect(spouseSection(baseState(me({ spouseId: null })), child())).toBe('notParent'));
  test('brak odpowiedzi o małżeństwie', () => expect(spouseSection(baseState(me({ marital: null })), child())).toBe('unanswered'));
});

test('G-12 liczba spoza 0–99 zostawia puste pole', () => {
  const a = run({}, { parentReceived: 'yes', parentDays: { a: 120, b: -1, c: 2.5 } });
  expect(Object.keys(a.text).filter((k) => k.startsWith('parent.days'))).toEqual([]);
});
test('G-13 przekroczony limit nie zmienia druku (interpretacja)', () => {
  const a = run({ manual: [manual({ days: { a: 58, b: 0, c: 0 } })] }, { periods: [period('2027-01-07', '2027-01-11')] });
  expect(a.text).toMatchObject({ period: '07.01.2027–11.01.2027', 'parent.days.a': '58' });
});

describe('nowy wniosek', () => {
  test('E-15 pierwszy wniosek na dziecko: orzeczenie puste', () => expect(newDraft(baseState({ children: [child({ lastDisabilityAnswer: null })] }), 'ola', '2027-01-07').disability).toBeNull());
  test('E-16 kolejny: ostatnia odpowiedź', () => expect(newDraft(baseState({ children: [child({ lastDisabilityAnswer: 'yes' })] }), 'ola', '2027-01-07').disability).toBe('yes'));
  test('H-03 użyj ponownie', () => {
    const r = record({ household: 'yes', householdDays: '01.01.2027', kind: 'healthy', parentReceived: 'yes', parentDays: { a: 9, b: 0, c: 0 }, notes: 'x' }, { id: 'q' });
    expect(reuse(baseState({ applications: [r] }), 'q', '2027-02-01')).toEqual({ ...newDraft(baseState(), 'ola', '2027-02-01'), household: 'yes', kind: 'healthy' });
  });
  test('resolve zapisuje wyliczone odpowiedzi', () => expect(resolve(baseState(), draft({ shared: null, payerChange: null }))).toMatchObject({ shared: 'no', payerChange: 'unchanged', parentReceived: 'no', parentDays: { a: 0, b: 0, c: 0 } }));
});

describe('H-47 podpowiedź o domowniku', () => {
  test('pierwszy wniosek nie ma odpowiedzi', () => expect(newDraft(baseState({ children: [child({ lastHouseholdAnswer: null })] }), 'ola', '2027-02-01').household).toBeNull());
  test('kolejny podpowiada ostatnią', () => expect(newDraft(baseState({ children: [child({ lastHouseholdAnswer: 'yes' })] }), 'ola', '2027-02-01').household).toBe('yes'));
  test('ze starszych danych bierze ostatni wniosek na to dziecko', () => {
    const kid = child(); delete kid.lastHouseholdAnswer;
    const s = baseState({ children: [kid], applications: [record({ household: 'yes', date: '2027-01-20' }, { id: 'b' }), record({ household: 'no', date: '2027-01-02' }, { id: 'a' })] });
    expect(newDraft(s, 'ola', '2027-02-01').household).toBe('yes');
  });
});
