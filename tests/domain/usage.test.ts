import { expect, test } from 'vitest';
import { usage } from '../../src/domain/ledger';
import { limitCheck } from '../../src/domain/limits';
import { previousPayerDays } from '../../src/domain/answers';
import type { State } from '../../src/domain/types';
import { NIP2, baseState, draft, manual, noDays, period, record } from '../helpers/state';
const all = (o: Partial<State>, y = 2027) => usage(baseState(o), y).all;
test('B-06 dwa osobne dni z weekendem pomiędzy to 2 dni (interpretacja)', () => expect(all({ applications: [record({ periods: [period('2027-01-08'), period('2027-01-11')] })] }).total).toBe(2));
test('G-08 dwoje dzieci w te same 5 dni to 5 dni (interpretacja)', () => {
  const p = [period('2027-02-01', '2027-02-05')];
  expect(all({ applications: [record({ periods: p }), record({ childId: 'jan', periods: p }, { childBirthDate: '2019-02-03' })] })).toEqual({ rows: { a: 5, b: 0, c: 0 }, total: 5 });
});
test('G-09 częściowo wspólne dni to 6 dni (interpretacja)', () => expect(all({ applications: [record({ periods: [period('2027-01-07', '2027-01-10')] }), record({ childId: 'jan', periods: [period('2027-01-09', '2027-01-12')] })] }).total).toBe(6));
test('G-15 dzieci w różnych wierszach: a 5, b 5, razem 5 (interpretacja)', () => {
  const p = [period('2027-02-01', '2027-02-05')];
  expect(all({ applications: [record({ periods: p }), record({ childId: 'x', periods: p }, { childBirthDate: '2012-01-10' })] })).toEqual({ rows: { a: 5, b: 5, c: 0 }, total: 5 });
});
test('G-10 kolejność wpisywania nie ma znaczenia', () => {
  const s = baseState({ applications: [record({ periods: [period('2027-03-01', '2027-04-09')] })] });
  const d = draft({ periods: [period('2027-02-01', '2027-02-25')], date: '2027-02-25' });
  expect(limitCheck(s, d)).toMatchObject([{ year: 2027, usedBefore: 40, after: 65, accepted: 20, over: 5, ceiling: 60 }]);
});
test('G-11 wpis ręczny liczbowy dolicza się właściwej osobie', () => {
  const u = usage(baseState({ manual: [manual({ who: 'me', days: { a: 6, b: 0, c: 0 } })] }), 2027);
  expect(u.me.rows.a).toBe(6); expect(u.parent.total).toBe(0); expect(u.all.total).toBe(6);
});
test('C-02 dni przełomu roku należą do swoich lat', () => {
  const o = { applications: [record({ periods: [period('2026-12-28', '2027-01-03')] })] };
  expect(all(o, 2026).total).toBe(4); expect(all(o, 2027).total).toBe(3);
});
test('C-04 limit osobno dla każdego roku (interpretacja)', () => {
  const s = baseState({ manual: [manual({ who: 'me', year: 2026, days: { a: 58, b: 0, c: 0 } })] });
  expect(limitCheck(s, draft({ periods: [period('2026-12-28', '2027-01-03')] }))).toMatchObject([
    { year: 2026, usedBefore: 58, after: 62, accepted: 2, over: 2, ceiling: 60 }, { year: 2027, usedBefore: 0, after: 3, accepted: 3, over: 0, ceiling: 60 }]);
});
test('B-15 zastąpiony wniosek nie liczy się drugi raz', () => expect(all({ applications: [record({}, { id: 'old', replacedBy: 'new' }), record({}, { id: 'new' })] }).total).toBe(1));
test('B-16 poprawiany wniosek nie liczy sam siebie', () => {
  const s = baseState({ applications: [record({}, { id: 'x' })] });
  expect(usage(s, 2027, { exceptId: 'x' }).all.total).toBe(0);
});
test('B-17 usunięcie wniosku zeruje jego dni', () => expect(all({ applications: [] }).total).toBe(0));
test('B-18 skrócony okres to 3 dni', () => expect(all({ applications: [record({ periods: [period('2027-01-04', '2027-01-08')] }, { replacedBy: 'k' }), record({ periods: [period('2027-01-04', '2027-01-06')] }, { id: 'k' })] }).total).toBe(3));
test('F-15 ten sam dzień u obojga rodziców to 2 dni (interpretacja)', () => expect(all({ applications: [record({})], manual: [manual({ period: period('2027-01-07') })] }).total).toBe(2));
test('F-19 dni innego członka rodziny wchodzą do limitu', () => expect(all({ manual: [manual({ who: 'other', personId: null, label: 'babcia', days: { a: 7, b: 0, c: 0 } })] }).total).toBe(7));
test('wniosek na usunięte dziecko nadal się liczy', () => expect(all({ children: [], applications: [record({ childId: 'nie-ma' })] }).total).toBe(1));
test('W-12 dni bez podstawy nie wchodzą do licznika', () => expect(all({ children: [], applications: [record({ kind: 'healthy' }, { childBirthDate: '2017-06-01' })] }).total).toBe(0));
test('until: liczą się dni do daty wniosku włącznie (interpretacja)', () => {
  const s = baseState({ manual: [manual({ period: period('2027-01-04', '2027-01-08') }), manual({ days: { a: 2, b: 0, c: 0 }, lastDay: '2027-02-01' }), manual({ days: { a: 1, b: 0, c: 0 } })] });
  expect(usage(s, 2027, { until: '2027-01-05' }).parent.rows.a).toBe(3);
});
test('E-14 dni u poprzedniego płatnika liczą się raz (interpretacja)', () => {
  const s = baseState({ manual: [manual({ who: 'me', days: { a: 4, b: 0, c: 0 }, atPreviousPayer: true })] });
  const d = draft({ payerChange: 'yes', previousPayerDays: { a: 4, b: 0, c: 0 }, periods: [period('2027-03-01', '2027-03-05')] });
  expect(limitCheck(s, d)[0]).toMatchObject({ usedBefore: 4, accepted: 5 });
});
test('dni u poprzedniego płatnika podane tylko na druku też wchodzą do limitu', () => {
  const d = draft({ payerChange: 'yes', previousPayerDays: { a: 58, b: 0, c: 0 }, periods: [period('2027-03-01', '2027-03-05')] });
  expect(limitCheck(baseState(), d)[0]).toMatchObject({ usedBefore: 58, accepted: 2, over: 3 });
  expect(limitCheck(baseState({ applications: [record({ ...d, periods: [period('2027-02-01')] })] }), draft({ periods: [period('2027-03-01', '2027-03-05')] }))[0]).toMatchObject({ usedBefore: 59 });
});
test('podpowiedź dni u poprzedniego płatnika: wnioski z innym NIP-em i wpisy ręczne', () => {
  const s = baseState({ applications: [record({ periods: [period('2027-01-04', '2027-01-06')] }, { payer: { ...baseState().payer, nip: NIP2, name: 'Inna Firma' } }), record({ periods: [period('2027-02-04')] })], manual: [manual({ who: 'me', days: { a: 0, b: 2, c: 0 }, atPreviousPayer: true })] });
  expect(previousPayerDays(s, 2027, '2027-03-01')).toEqual({ a: 3, b: 2, c: 0 });
  expect(noDays()).toEqual(previousPayerDays(s, 2026, '2027-03-01'));
});
test('nowy wniosek na drugie dziecko w te same dni nie zużywa sumy drugi raz (interpretacja)', () => {
  const p = [period('2027-02-01', '2027-02-05')];
  const s = baseState({ applications: [record({ childId: 'jan', periods: p })], manual: [manual({ days: { a: 55, b: 0, c: 0 } })] });
  expect(limitCheck(s, draft({ periods: p }))[0]).toMatchObject({ year: 2027, usedBefore: 60, after: 60, accepted: 5, over: 0, ceiling: 60 });
});
test('dni drugiego rodzica wpisane tylko w tym wniosku też zużywają limit', () => {
  const d = draft({ periods: [period('2027-03-01', '2027-03-05')], date: '2027-03-05', parentReceived: 'yes', parentDays: { a: 58, b: 0, c: 0 } });
  expect(limitCheck(baseState(), d)[0]).toMatchObject({ usedBefore: 58, accepted: 2, over: 3 });
  expect(limitCheck(baseState({ manual: [manual({ days: { a: 50, b: 0, c: 0 } })] }), d)[0]).toMatchObject({ usedBefore: 58 });
});
