import { describe, expect, test } from 'vitest';
import { buildAnswers } from '../../src/domain/answers';
import { setExtraReceived, setExtraText } from '../../src/domain/extra';
import { validate, runAll } from '../../src/validators/index';
import type { Applicant, Draft, State } from '../../src/domain/types';
import { ACCOUNT, NIP2, PESEL, baseState, child, draft, manual, period, record } from '../helpers/state';
import { breakLast, makePesel } from '../helpers/ids';

const full = (s: Partial<State> = {}, d: Partial<Draft> = {}, today = d.date ?? '2027-01-07', replacesId: string | null = null) => {
  const state = baseState(s), dr = draft({ shared: null, payerChange: null, ...d });
  return validate({ state, draft: dr, answers: buildAnswers(state, dr), today, replacesId });
};
const codes = (...a: Parameters<typeof full>) => full(...a).map((w) => w.code);
const me = (o: Partial<Applicant>): Partial<State> => ({ applicant: { ...baseState().applicant, ...o } });
const adr = (o: object) => me({ address: { ...baseState().applicant.address, ...o } });
const born = (d: string, o = {}) => ({ children: [child({ identity: { pesel: makePesel(d), birthDate: '', document: '' }, ...o })] });
const days = (from: string, to: string, date = to): Partial<Draft> => ({ periods: [period(from, to)], date });

test('A-01 wzór bazowy bez ostrzeżeń', () => expect(full()).toEqual([]));
test('błąd w jednej regule nie przerywa reszty', () => {
  const state = baseState(), dr = draft();
  const r = runAll([() => { throw new Error('x'); }, () => [{ code: 'ok', level: 'info', field: null, message: '' }]], { state, draft: dr, answers: buildAnswers(state, dr), today: '2027-01-07', replacesId: null });
  expect(r.map((w) => w.code)).toEqual(['internal', 'ok']);
});
test('niepełne dane nie wywracają reguł', () => {
  const r = codes({ children: [], parents: [], payer: { nip: '', regon: '', pesel: '', document: '', name: '' } }, { periods: [period('', '')], date: '' });
  expect(r).not.toContain('internal'); expect(r).toEqual(expect.arrayContaining(['child-missing', 'date-invalid']));
});

/** [opis, kod, przypadek z ostrzeżeniem, najbliższy przypadek bez] */
type Args = Parameters<typeof full>;
const pairs: [string, string, Args, Args][] = [
  ['A-12 suma PESEL', 'checksum', [me({ identity: { pesel: breakLast(PESEL.me), birthDate: '', document: '' } })], [me({ identity: { pesel: PESEL.me, birthDate: '', document: '' } })]],
  ['A-12 suma konta', 'checksum', [me({ account: breakLast(ACCOUNT) })], [me({ account: `PL ${ACCOUNT}` })]],
  ['A-12 suma NIP', 'checksum', [{ payer: { ...baseState().payer, nip: breakLast(baseState().payer.nip) } }], []],
  ['A-12 suma REGON', 'checksum', [{ payer: { ...baseState().payer, nip: '', regon: '123456789' } }], [{ payer: { ...baseState().payer, nip: '', regon: '123456785' } }]],
  ['A-14 konto składkowe ZUS', 'zus-account', [me({ account: '12600000020260123456789012' })], []],
  ['A-16 konto zagraniczne', 'foreign-account', [me({ account: 'DE89 3704 0044 0532 0130 00' })], [me({ account: 'pl' + ACCOUNT })]],
  ['A-08 brak PESEL i dokumentu', 'identity-missing', [me({ identity: { pesel: '', birthDate: '1990-05-17', document: '' } })], [me({ identity: { pesel: '', birthDate: '1990-05-17', document: 'AB1' } })]],
  ['A-08 płatnik bez identyfikatora', 'identity-missing', [{ payer: { nip: '', regon: '', pesel: '', document: '', name: 'X' } }], [{ payer: { nip: '', regon: '', pesel: '', document: 'AB1', name: 'X' } }]],
  ['brak adresu', 'field-missing', [adr({ city: '' })], [adr({ flat: '', street: '' })]],
  ['A-15 brak konta', 'no-account', [me({ account: '' })], []],
  ['A-18 kod bez myślnika', 'postcode', [adr({ postcode: '43100' })], [adr({ postcode: '43-100' })]],
  ['A-17 kod zagraniczny', 'postcode', [adr({ postcode: '10115' })], [adr({ postcode: '10115', country: 'Niemcy' })]],
  ...['60010020', '6001002000', '535399965550888', '+49 123', '48 600'].map((phone) => [`A-27 telefon ${phone}`, 'phone', [me({ phone })], []] as [string, string, Args, Args]),
  ['A-23 stopień pokrewieństwa', 'relationship-missing', [{ children: [child({ relationship: ' ' })] }], []],
  ['E-15 puste orzeczenie', 'answer-missing', [{}, { disability: null }], [{}, { disability: 'no' }]],
  ['E-23 pusty domownik', 'answer-missing', [{}, { household: null }], []],
  ['B-07 odwrotny okres', 'date-order', [{}, { periods: [period('2027-01-07', '2027-01-06')] }], [{}, { periods: [period('2027-01-06', '2027-01-07')] }]],
  ['data niemożliwa', 'date-invalid', [{}, { periods: [period('2027-02-31')] }], []],
  ['brak okresu', 'period-missing', [{}, { periods: [] }], []],
  ['B-08 okres nachodzi', 'overlap', [{ applications: [record({ periods: [period('2027-01-05', '2027-01-07')] })] }], [{ applications: [record({ childId: 'jan', periods: [period('2027-01-05', '2027-01-07')] })] }]],
  ['B-16 poprawiany wniosek nie nachodzi sam na siebie', 'overlap', [{ applications: [record({}, { id: 'z' })] }], [{ applications: [record({}, { id: 'z' })] }, {}, '2027-01-07', 'z']],
  ['B-09 okres styka się', 'adjacent', [{ applications: [record({ periods: [period('2027-01-05', '2027-01-06')] })] }], [{ applications: [record({ periods: [period('2027-01-04', '2027-01-05')] })] }]],
  ['C-02 przez Nowy Rok', 'year-crossing', [{}, days('2026-12-28', '2027-01-03')], [{}, days('2027-01-01', '2027-01-03')]],
  ['B-12 data w przyszłości', 'sign-date', [{}, { date: '2027-01-08' }, '2027-01-07'], [{}, {}, '2027-01-07']],
  ['B-12 data przed opieką, B-11 w trakcie opieki', 'sign-date', [{}, { ...days('2027-01-07', '2027-01-13', '2027-01-06') }], [{}, { ...days('2027-01-07', '2027-01-13', '2027-01-08') }]],
  ['B-13 blisko terminu', 'claim-soon', [{}, days('2026-07-01', '2026-07-08', '2027-01-05')], [{}, days('2026-07-01', '2026-07-08', '2026-12-01')]],
  ['B-14 po terminie', 'claim-late', [{}, days('2026-07-01', '2026-07-08', '2027-01-09')], [{}, days('2026-07-01', '2026-07-08', '2027-01-08')]],
  ['C-07 inny pracodawca w styczniu', 'payer-january', [{ applications: [record({ periods: [period('2026-11-02')] }, { payer: { ...baseState().payer, nip: NIP2, name: 'Inna Firma' } })] }], [{ applications: [record({ periods: [period('2026-11-02')] })] }]],
  ['W-03 14. urodziny w okresie', 'birthday', [born('2013-03-15'), days('2027-03-12', '2027-03-18')], [born('2013-03-15'), days('2027-03-12', '2027-03-14')]],
  ['W-02 dzień 14. urodzin', 'birthday', [born('2013-03-15'), days('2027-03-15', '2027-03-15')], [born('2013-03-15'), days('2027-03-16', '2027-03-16')]],
  ['W-10 18. urodziny', 'birthday', [born('2009-09-01'), { ...days('2027-09-01', '2027-09-01'), disability: 'yes' }], [born('2009-09-01'), days('2027-09-01', '2027-09-01')]],
  ['W-14 urodziny 29 lutego', 'birthday', [born('2012-02-29'), days('2026-02-27', '2026-03-02')], []],
  ['E-08 2. urodziny przy domowniku TAK', 'birthday', [born('2025-01-08'), { ...days('2027-01-07', '2027-01-09'), household: 'yes', householdDays: '07.01.2027' }], [born('2025-01-08'), days('2027-01-07', '2027-01-09')]],
  ['W-13 dzień 8. urodzin, zdrowe', 'birthday', [born('2019-05-10'), { ...days('2027-05-10', '2027-05-10'), kind: 'healthy' }], [born('2019-05-10'), days('2027-05-10', '2027-05-10')]],
  ['W-12 zdrowe 9 lat', 'no-basis', [born('2017-06-01'), { kind: 'healthy' }], [born('2017-06-01')]],
  ['W-05 15 lat bez wspólnego gospodarstwa', 'shared-household', [born('2012-01-10', { sharedHousehold: false })], [born('2012-01-10')]],
  ['W-06 poniżej 14 lat z TAK (interpretacja)', 'shared-household', [{}, { shared: 'yes' }], [{}, { shared: 'no' }]],
  ['E-03 domownik TAK bez dat', 'household-days', [{}, { household: 'yes' }], [{}, { household: 'yes', householdDays: '07.01.2027' }]],
  ['E-04 daty domownika poza okresem (interpretacja)', 'household-dates', [{}, { household: 'yes', householdDays: '09.01.2027' }], [{}, { household: 'yes', householdDays: '07.01.2027' }]],
  ['E-06 chore do 2 lat', 'household-under-2', [born('2026-01-01'), { household: 'yes', householdDays: '07.01.2027' }], [{}, { household: 'yes', householdDays: '07.01.2027' }]],
  ['E-07 domownik TAK od 2 lat', 'household-risk', [{}, { household: 'yes', householdDays: '07.01.2027' }], [born('2026-01-01'), { household: 'yes', householdDays: '07.01.2027' }]],
  ['E-21 domownik może przez cały okres', 'household-risk', [{}, { ...days('2027-01-07', '2027-01-08'), household: 'yes', householdDays: '07.01.2027–08.01.2027' }], [{}, days('2027-01-07', '2027-01-08')]],
  ['E-20 zdrowe do 2 lat (interpretacja)', 'household-risk', [born('2026-01-01'), { household: 'yes', householdDays: '07.01.2027', kind: 'healthy' }], []],
  ['E-13 zmiana płatnika bez dni', 'previous-payer-days', [{}, { payerChange: 'yes' }], [{}, { payerChange: 'yes', previousPayerDays: { a: 1, b: 0, c: 0 } }]],
  ['E-17 inne orzeczenie niż poprzednio', 'disability-changed', [{}, { disability: 'yes' }], [{ children: [child({ lastDisabilityAnswer: null })] }, { disability: 'yes' }]],
  ['F-12 odpowiedź wbrew wpisom', 'parent-mismatch', [{ manual: [manual({ days: { a: 3, b: 0, c: 0 } })] }, { parentReceived: 'no' }], [{ manual: [manual({ days: { a: 3, b: 0, c: 0 } })] }]],
  ['F-12 dni, których nie ma w historii', 'parent-mismatch', [{}, { parentReceived: 'yes', parentDays: { a: 2, b: 0, c: 0 } }], [{}, { parentReceived: 'yes' }]],
  ['F-13 TAK bez dni', 'parent-days', [{}, { parentReceived: 'yes' }], [{}, { parentReceived: 'yes', parentDays: { a: 1, b: 0, c: 0 } }]],
  ['F-16 dni po dacie wniosku', 'parent-pending', [{ manual: [manual({ period: period('2027-01-20') })] }], [{ manual: [manual({ period: period('2027-01-04') })] }]],
  ['F-20 brak rodzica', 'parent-incomplete', [{ children: [child({ otherParentId: null })] }], [{ children: [child({ otherParentUnknown: true, otherParentId: null })] }]],
  ['F-20 rodzic bez imienia', 'parent-incomplete', [{ parents: [{ ...baseState().parents[0]!, firstName: '' }] }], []],
  ['F-15 ten sam dzień na to samo dziecko', 'same-day-both', [{ manual: [manual({ period: period('2027-01-07'), childId: 'ola' })] }], [{ manual: [manual({ period: period('2027-01-04'), childId: 'ola' })] }]],
  ['F-22 rodzice z różnymi dziećmi', 'parents-other-child', [{ manual: [manual({ period: period('2027-01-07'), childId: 'jan' })] }], [{ manual: [manual({ period: period('2027-01-07'), childId: 'ola' })] }]],
  ['F-18 małżonek nie jest rodzicem', 'spouse-not-parent', [me({ spouseId: null })], [me({ marital: 'single', spouseId: null })]],
  ['brak odpowiedzi o małżeństwie', 'spouse-unanswered', [me({ marital: null })], []],
  ['F-19 dni innego członka rodziny', 'other-relative', [{ manual: [manual({ who: 'other', days: { a: 1, b: 0, c: 0 } })] }], [{ manual: [manual({ who: 'other', year: 2026, days: { a: 1, b: 0, c: 0 } })] }]],
  ['G-02 i G-01 limit', 'limit', [{ manual: [manual({ days: { a: 56, b: 0, c: 0 } })] }, days('2027-01-07', '2027-01-11')], [{ manual: [manual({ days: { a: 55, b: 0, c: 0 } })] }, days('2027-01-07', '2027-01-11')]],
  ['G-04 limit wiersza b', 'limit', [{ ...born('2012-01-10'), manual: [manual({ days: { a: 0, b: 14, c: 0 } })] }], [{ ...born('2012-01-10'), manual: [manual({ days: { a: 0, b: 13, c: 0 } })] }]],
  ['C-04 limit w jednym z lat (interpretacja)', 'limit', [{ manual: [manual({ year: 2026, days: { a: 58, b: 0, c: 0 } })] }, days('2026-12-28', '2027-01-03')], [{ manual: [manual({ year: 2026, days: { a: 58, b: 0, c: 0 } })] }, days('2027-01-01', '2027-01-03')]],
  ['G-12 liczba dni poza zakresem', 'days-range', [{}, { parentReceived: 'yes', parentDays: { a: 120, b: 0, c: 0 } }], [{}, { parentReceived: 'yes', parentDays: { a: 12, b: 0, c: 0 } }]],
];
describe('ostrzeżenie jest / nie ma', () => {
  test.each(pairs)('%s', (_n, code, bad, good) => { expect(codes(...bad)).toContain(code); expect(codes(...good)).not.toContain(code); });
});
test('komunikat limitu podaje liczby', () => {
  const w = full({ manual: [manual({ days: { a: 56, b: 0, c: 0 } })] }, days('2027-01-07', '2027-01-11')).find((x) => x.code === 'limit')!;
  expect(w.message).toContain('4 dni mieści się w limicie, 1 ponad');
});
test('E-23 każda pusta odpowiedź osobno', () => {
  const a = full({}, { household: null, disability: null }).filter((w) => w.code === 'answer-missing').map((w) => w.field);
  expect(a).toEqual(['child.disability.yes', 'decl.household.yes']);
});
test('E-18 ostrzeżenia nie zmieniają druku', () => expect(buildAnswers(baseState(), draft({ disability: null })).text['child.firstName']).toBe('OLA'));

describe('wpisy własne na druku', () => {
  const put = (o: Record<string, string>) => Object.entries(o).reduce((d, [k, v]) => setExtraText(d, k, v), draft({ shared: null, payerChange: null }));
  const who = (p: string, pesel = PESEL.parent) => ({ [`${p}.firstName`]: 'Iga', [`${p}.lastName`]: 'Nowak', [`${p}.pesel`]: pesel });
  const of = (code: string, s: Partial<State>, d: Draft) => full(s, d).filter((w) => w.code === code);
  const other = (childId: string | null) => ({ manual: [manual({ who: 'other', personId: null, childId, days: { a: 1, b: 0, c: 0 } })] });
  test('F-18 komplet danych małżonka gasi ostrzeżenie', () => {
    expect(of('spouse-not-parent', me({ spouseId: null }), put({}))[0]).toMatchObject({ field: 'spouse.firstName', message: 'Małżonek nie jest rodzicem tego dziecka, więc druk wymaga jego danych na stronie 4.' });
    expect(of('spouse-not-parent', me({ spouseId: null }), put(who('spouse')))[0]!.field).toBe('spouse.received.yes');
    expect(of('spouse-not-parent', me({ spouseId: null }), setExtraReceived(put(who('spouse')), 'no'))).toEqual([]);
  });
  test('F-19 komplet danych krewnego gasi ostrzeżenie', () => {
    expect(of('other-relative', other('ola'), put({}))[0]).toMatchObject({ field: 'rel1.firstName', message: 'Zasiłek brał też inny członek rodziny. Druk wymaga jego danych na stronie 4 lub 5.' });
    expect(of('other-relative', other(null), put({}))[0]!.field).toBe('rel2.firstName');
    expect(of('other-relative', other('ola'), put({ ...who('rel1'), 'rel1.days': '1' }))).toEqual([]);
    expect(of('other-relative', other('ola'), put({ ...who('rel2'), 'rel2.days.b': '1', 'rel2.caregiverRelation': 'babcia', 'rel2.caredRelation': 'wnuk' }))).toEqual([]);
  });
  test('zaczęta i niedokończona część o krewnym ostrzega', () => expect(of('other-relative', {}, put({ 'rel2.firstName': 'Iga' }))[0]!.field).toBe('rel2.lastName'));
  test('literówka w PESEL', () => {
    for (const p of ['rel1', 'rel2', 'spouse']) expect(of('checksum', me({ spouseId: null }), put(who(p, breakLast(PESEL.parent)))).map((w) => w.field)).toEqual([`${p}.pesel`]);
  });
});

test.each(['', '600 100 200', '600-100-200', '(12) 345 67 89', '+48 600 100 200', '48600100200', '0048 600 100 200', '+49 30 901820', '0049 30 901820'])('A-27 poprawny telefon: „%s”', (phone) => expect(codes(me({ phone }))).not.toContain('phone'));
