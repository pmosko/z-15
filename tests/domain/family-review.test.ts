import { describe, expect, test } from 'vitest';
import { resolve } from '../../src/domain/answers';
import { samePayer, usage } from '../../src/domain/ledger';
import { addPayer, usePayer } from '../../src/domain/payers';
import { addProfile, switchTo } from '../../src/domain/profiles';
import type { Payer, State } from '../../src/domain/types';
import { emptyState } from '../../src/store/store';
import { doubtful, merge } from '../../src/store/transfer';
import { belongs, startSession, sync } from '../../src/ui/session';
import { breakLast } from '../helpers/ids';
import { NIP2, PESEL, baseState, child, draft, manual, period, record } from '../helpers/state';

const blank = { pesel: '', birthDate: '' as const, document: '' }, firm = (name: string, nip = ''): Payer => ({ nip, regon: '', pesel: '', document: '', name });
const phone = (o: Partial<State> = {}) => baseState({
  applicant: { ...baseState().applicant, firstName: 'Ewa', lastName: 'Kowalska', identity: { ...blank, pesel: PESEL.parent }, spouseId: 'x', phone: '600', account: '', address: { ...baseState().applicant.address, city: 'Kraków' } }, payer: firm('Firma Ewy', NIP2),
  parents: [{ id: 'x', firstName: 'Adam', lastName: 'Kowalski', identity: { ...blank, pesel: PESEL.me } }], children: [child({ id: 'y', otherParentId: 'x' })], applications: [record({ childId: 'y', periods: [period('2027-01-11', '2027-01-15')] }, { id: 'e1', parentId: 'x' })], ...o });

test('1: wniosek należy do osoby, która go zaczęła', () => {
  const adam = addProfile(baseState(), 'ewa'), ses = sync(adam, startSession(adam, 'ola', '2027-01-07')); expect(belongs(adam, ses)).toBe(true); expect(belongs(switchTo(adam, 'ewa'), ses)).toBe(false); expect(belongs(switchTo(adam, 'ewa'), JSON.parse(JSON.stringify(ses)))).toBe(false);
});
describe('import pliku drugiego rodzica', () => {
  test('2: wypełnia założony wcześniej, pusty profil', () => { const e = switchTo(merge(addProfile(baseState(), 'ewa'), phone()), 'ewa'); expect(e.applicant).toMatchObject({ phone: '600', address: { city: 'Kraków' } }); expect(e.payer.name).toBe('Firma Ewy'); });
  test('3: uzupełnia brakujący i błędny PESEL', () => {
    for (const pesel of ['', breakLast(PESEL.parent)]) { const mine = baseState({ parents: [{ ...baseState().parents[0]!, identity: { ...blank, pesel } }] }), m = merge(mine, phone()); expect(m.parents).toHaveLength(1); expect(m.parents[0]!.identity.pesel).toBe(PESEL.parent); }
  });
  test('4: rozpoznaje rodzica wpisanego tylko z imienia', () => {
    const m = merge(baseState({ parents: [{ id: 'ewa', firstName: 'Ewa', lastName: '', identity: blank }], manual: [manual({ period: period('2027-01-11', '2027-01-15') })] }), phone()); expect(m.parents).toHaveLength(1); expect(m.parents[0]).toMatchObject({ id: 'ewa', lastName: 'Kowalska' }); expect(usage(m, 2027).all.total).toBe(5); expect(resolve(m, draft({ date: '2027-02-01' })).parentReceived).toBe('yes');
    const other = merge(baseState({ parents: [{ id: 'ewa', firstName: 'Iga', lastName: '', identity: blank }] }), phone()); expect(other.parents).toHaveLength(2);
  });
  test('5: możliwe podwójne dni są wskazane, moje też', () => {
    const m = merge(baseState({ applications: [record({ periods: [period('2027-01-04', '2027-01-06')] }, { id: 'a1' })] }), phone({ manual: [manual({ id: 'z', personId: 'x', days: { a: 3, b: 0, c: 0 } })] })); expect(doubtful(m).map((e) => e.id)).toEqual(['z']); expect(doubtful(baseState())).toEqual([]);
  });
  test('7: pracodawca ze starej kopii nie staje się obecnym', () => { const m = merge(baseState({ payer: firm('Nowa', NIP2) }), baseState({ applications: [record({}, { id: 'a1' })] })); expect(m.otherPayers).toBeUndefined(); expect(resolve(m, draft({ payerChange: null })).payerChange).toBeNull(); });
  test('13: pusta osoba nie kasuje pozostałych', () => { const s = switchTo(addProfile({ ...baseState(), children: [] }, 'nowy', { firstName: 'Jan', lastName: '' }), 'nowy'); expect(merge(s, phone()).profiles!.length).toBeGreaterThanOrEqual(1); expect(JSON.stringify(merge(s, phone()))).toContain(PESEL.me); expect(merge(emptyState(), phone()).applicant.firstName).toBe('Ewa'); });
});
test('6: dni wpisane na wniosku drugiej osoby zostają w limicie po przełączeniu', () => {
  let s = switchTo(addProfile(baseState(), 'ewa'), 'ewa'); const id = s.parents[0]!.id;
  s = { ...s, applications: [record({ periods: [period('2027-01-11', '2027-01-12')], payerChange: 'yes', previousPayerDays: { a: 10, b: 0, c: 0 }, extra: { text: { 'rel1.days': '4' }, checks: [] }, parentReceived: 'yes', parentDays: { a: 5, b: 0, c: 0 } }, { id: 'e1', parentId: id })] };
  const adam = switchTo(s, id); expect(usage(s, 2027).all.total).toBe(21); expect(usage(adam, 2027)).toMatchObject({ me: { total: 5 }, parent: { total: 12 }, other: { total: 4 }, all: { total: 21 } }); expect(resolve(adam, draft({ date: '2027-02-01' })).parentDays).toMatchObject({ a: 12 });
});
describe('pracodawcy', () => {
  test('9: „zmieniłem pracodawcę” zostaje przy tym, którego dotyczy', () => {
    const s = addPayer(baseState({ payer: firm('C', '1'), payerChange: { year: 2027, answer: 'yes' }, applications: [record({ periods: [period('2027-01-04', '2027-01-05')] }, { id: 'a', payer: firm('A', '2') }), record({ periods: [period('2027-01-06', '2027-01-08')] }, { id: 'b', payer: firm('B', '3') })] }), firm('B', '3')), d = draft({ payerChange: null, date: '2027-02-01' });
    expect(s.payerChange).toBeNull(); const c = usePayer(s, 0); expect(c.payer).toEqual(firm('C', '1')); expect(resolve(c, d)).toMatchObject({ payerChange: 'yes', previousPayerDays: { a: 2 } }); expect(usePayer(c, 0).payerChange).toBeNull();
  });
  test('10: dwie firmy bez numeru to dwie firmy', () => { expect(samePayer(firm('A'), firm('B'))).toBe(false); expect(samePayer(firm(''), firm(''))).toBe(true); expect(samePayer(firm('A', '1'), firm('A sp.', '1'))).toBe(true); });
});
test('11: wspólne gospodarstwo przechodzi tylko na małżonka', () => {
  const kids = [child({ sharedHousehold: false })], single = { ...baseState().applicant, marital: 'single' as const, spouseId: null };
  expect(switchTo(addProfile(baseState({ children: kids }), 'ewa'), 'ewa').children[0]!.sharedHousehold).toBe(false); expect(switchTo(addProfile(baseState({ children: kids, applicant: single }), 'ewa'), 'ewa').children[0]!.sharedHousehold).toBe(true);
});
