import { describe, expect, test } from 'vitest';
import { buildAnswers, resolve } from '../../src/domain/answers';
import { usage } from '../../src/domain/ledger';
import { limitCheck } from '../../src/domain/limits';
import { deleteRecord } from '../../src/domain/records';
import { merge } from '../../src/store/transfer';
import { validate } from '../../src/validators/index';
import type { Draft, State } from '../../src/domain/types';
import { ACCOUNT, NIP2, baseState, child, draft, manual, noDays, period, record } from '../helpers/state';
import { findPersonalNumbers } from '../../scripts/check-pii.mjs';
import { PESEL } from '../helpers/state';
const A = baseState().payer, B = { ...A, nip: NIP2, name: 'Inna Firma' };
const auto = (o: Partial<Draft> = {}) => draft({ shared: null, payerChange: null, ...o });
const codes = (s: State, d: Draft) => validate({ state: s, draft: d, answers: buildAnswers(s, d), today: d.date, replacesId: null }).map((w) => w.code);
const march = { periods: [period('2027-03-01', '2027-03-05')], date: '2027-03-05' };

describe('zmiana płatnika', () => {
  const s = baseState({ payer: B, applications: [record({}, { payer: A })] });
  test('C3 inny płatnik we wcześniejszym wniosku roku: aplikacja nie zgaduje', () => { expect(resolve(s, auto(march)).payerChange).toBeNull(); expect(codes(s, auto(march))).toContain('answer-missing'); });
  test('C3 ten sam płatnik z poprawioną literówką w NIP to nie zmiana', () => expect(resolve(baseState({ payer: { ...A, nip: NIP2 }, applications: [record({}, { payer: A })] }), auto(march)).payerChange).toBe('unchanged'));
  test('I9 płatnicy bez NIP są rozróżniani', () => {
    const r = (regon: string, name: string) => ({ ...A, nip: '', regon, name });
    expect(resolve(baseState({ payer: r('222', 'Y'), applications: [record({}, { payer: r('111', 'X') })] }), auto(march))).toMatchObject({ payerChange: null, previousPayerDays: { a: 1, b: 0, c: 0 } });
  });
  test('I5 zapamiętane TAK też wlicza wpisane dni do limitu', () => expect(limitCheck(baseState({ payerChange: { year: 2027, answer: 'yes' } }), auto({ ...march, previousPayerDays: { a: 60, b: 0, c: 0 } }))[0]).toMatchObject({ usedBefore: 60, over: 5 }));
  test('I8 powrót do dawnego płatnika nie podwaja dni', () => {
    const typed = record({ periods: [period('2027-02-01')], payerChange: 'yes', previousPayerDays: { a: 10, b: 0, c: 0 } }, { payer: B });
    expect(usage(baseState({ payer: A, applications: [record({ periods: [period('2027-01-01', '2027-01-10')] }, { payer: A }), typed] }), 2027).all.total).toBe(11);
  });
  test('C5 dni u poprzedniego płatnika wpisane raz są podpowiadane dalej', () => {
    const s2 = baseState({ payer: B, payerChange: { year: 2027, answer: 'yes' }, applications: [record({ payerChange: 'yes', previousPayerDays: { a: 10, b: 0, c: 0 } }, { payer: B })], manual: [manual({ who: 'me', days: { a: 1, b: 0, c: 0 }, atPreviousPayer: true })] });
    expect(resolve(s2, auto(march)).previousPayerDays).toEqual({ a: 10, b: 0, c: 0 });
  });
});
describe('drugi rodzic', () => {
  const typed = record({ parentReceived: 'yes', parentDays: { a: 58, b: 0, c: 0 } });
  test('C5 dni wpisane we wcześniejszym wniosku wracają i liczą się do limitu', () => {
    const s = baseState({ applications: [typed] });
    expect(resolve(s, auto(march))).toMatchObject({ parentReceived: 'yes', parentDays: { a: 58, b: 0, c: 0 } });
    expect(usage(s, 2027).parent.total).toBe(58); expect(limitCheck(s, auto(march))[0]).toMatchObject({ usedBefore: 59, over: 4 });
  });
  test('C5 wpis w historii i dni we wniosku to te same dni, nie suma', () => expect(usage(baseState({ applications: [typed], manual: [manual({ days: { a: 58, b: 0, c: 0 } })] }), 2027).parent.total).toBe(58));
  test('C5 następny rok zaczyna od zera', () => expect(resolve(baseState({ applications: [typed] }), auto({ periods: [period('2028-01-03')], date: '2028-01-03' })).parentReceived).toBe('no'));
  test('C6 dni osoby usuniętej z danych dają ostrzeżenie', () => { expect(codes(baseState({ manual: [manual({ personId: 'usunięta', days: { a: 5, b: 0, c: 0 } })] }), auto())).toContain('parent-orphan'); expect(codes(baseState(), auto())).not.toContain('parent-orphan'); });
  test('I7 dwoje różnych rodziców w ten sam dzień to 2 dni', () => expect(usage(baseState({ manual: [manual({ period: period('2027-01-04') }), manual({ personId: 'inna', period: period('2027-01-04') })] }), 2027).parent.total).toBe(2));
  test('I7 dni wpisane dla jednego rodzica nie znikają w dniach drugiego', () => {
    const s = baseState({ manual: [manual({ personId: 'inna', days: { a: 50, b: 0, c: 0 } })] });
    expect(limitCheck(s, auto({ ...march, parentReceived: 'yes', parentDays: { a: 20, b: 0, c: 0 } }))[0]).toMatchObject({ usedBefore: 70 });
  });
});
describe('historia', () => {
  test('I1 uzupełniona data urodzenia naprawia licznik starego wniosku', () => expect(usage(baseState({ applications: [record({}, { childBirthDate: null })] }), 2027).me.total).toBe(1));
  test('I2 usunięcie środkowej wersji nie przywraca najstarszej', () => {
    const s = baseState({ applications: [record({}, { id: 'a', replacedBy: 'b' }), record({}, { id: 'b', replacedBy: 'c' }), record({}, { id: 'c' })] });
    expect(deleteRecord(s, 'b').applications.map((r) => [r.id, r.replacedBy])).toEqual([['a', 'c'], ['c', null]]);
    expect(deleteRecord(deleteRecord(s, 'b'), 'c').applications.map((r) => [r.id, r.replacedBy])).toEqual([['a', null]]);
  });
  test('I3 dołączenie pliku przenosi informację o zastąpieniu', () => {
    const a = record({}, { id: 'a' }), m = merge(baseState({ applications: [a] }), baseState({ applications: [{ ...a, replacedBy: 'b' }, record({}, { id: 'b' })] }));
    expect(m.applications.map((r) => r.replacedBy)).toEqual(['b', null]);
  });
  test('I4 suma po wniosku liczy wspólne dni raz', () => {
    const p = [period('2027-01-04', '2027-01-07')];
    expect(limitCheck(baseState({ applications: [record({ childId: 'jan', periods: p })] }), auto({ periods: p }))[0]).toMatchObject({ usedBefore: 4, after: 4 });
    expect(limitCheck(baseState(), auto({ periods: p }))[0]).toMatchObject({ usedBefore: 0, after: 4 });
  });
});
describe('druk', () => {
  test('I11 E-23 puste pytanie 2 jest wskazane także przy błędnym PESEL', () => {
    const s = baseState({ children: [child({ identity: { pesel: '99999999999', birthDate: '', document: '' } })] });
    expect(validate({ state: s, draft: auto(), answers: buildAnswers(s, auto()), today: '2027-01-07', replacesId: null }).map((w) => w.field)).toContain('decl.shared.yes');
  });
  test('A-16 konto zagraniczne nie trafia na druk jako inny numer', () => expect(buildAnswers(baseState({ applicant: { ...baseState().applicant, account: 'DE89 3704 0044 0532 0130 00' } }), auto()).text.account).toBeUndefined());
  test('znaki rozłożone są składane', () => expect(buildAnswers(baseState({ children: [child({ lastName: 'Go\u0301ra' })] }), auto()).text['child.lastName']).toBe('GÓRA'));
  test('A-26 zapis wniosku nie zmienia się po zmianie danych', () => {
    const before = buildAnswers(baseState(), auto()), r = record({}, { answers: before }), s = baseState({ applications: [r] });
    s.applicant = { ...s.applicant, lastName: 'Inny' };
    expect(buildAnswers(s, auto()).text['me.lastName']).toBe('INNY'); expect(s.applications[0]!.answers.text['me.lastName']).toBe('KOWALSKI');
  });
});
test('G-03 G-05 G-06 G-07 G-14 limit przez historię obojga rodziców', () => {
  const run = (me: object, parent: object, birth: string, to: string, o: Partial<Draft> = {}) => limitCheck(baseState({ children: [child({ identity: { pesel: '', birthDate: birth, document: 'x' } })], manual: [manual({ who: 'me', days: { ...noDays(), ...me } }), manual({ days: { ...noDays(), ...parent } })] }), auto({ periods: [period('2027-03-01', to)], date: '2027-04-01', ...o }))[0]!;
  expect(run({ a: 40 }, { a: 20 }, '2021-06-01', '2027-03-01')).toMatchObject({ accepted: 0, over: 1 });
  expect(run({ a: 30 }, { a: 20 }, '2012-01-01', '2027-03-12')).toMatchObject({ accepted: 10, over: 2, ceiling: 60 });
  expect(run({ c: 10 }, { c: 10 }, '2012-01-01', '2027-03-12')).toMatchObject({ accepted: 10, over: 2, ceiling: 30 });
  expect(run({ c: 30 }, {}, '2021-06-01', '2027-03-05')).toMatchObject({ accepted: 5, over: 0, ceiling: 60 });
  expect(run({}, { b: 14 }, '2012-01-01', '2027-03-17', { disability: 'yes' })).toMatchObject({ accepted: 16, over: 1, ceiling: 30 });
});
test('I13 PESEL obok innej liczby też jest wykrywany', () => {
  expect(findPersonalNumbers(`${PESEL.me} 2027-01-07`)).toEqual([PESEL.me]); expect(findPersonalNumbers(`5 ${PESEL.me} ${PESEL.ola}`)).toEqual([PESEL.me, PESEL.ola]);
  expect(findPersonalNumbers(ACCOUNT.replace(/^(..)/, '$1 ').replace(/(\d{4})(?=\d)/g, '$1 '))).toEqual([ACCOUNT]);
});
