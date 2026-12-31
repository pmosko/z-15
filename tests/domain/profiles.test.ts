import { describe, expect, test } from 'vitest';
import { resolve } from '../../src/domain/answers';
import { usage } from '../../src/domain/ledger';
import { limitCheck } from '../../src/domain/limits';
import { addProfile, removeProfile, switchTo } from '../../src/domain/profiles';
import { addPayer, removePayer, usePayer } from '../../src/domain/payers';
import type { State } from '../../src/domain/types';
import { merge, migrate } from '../../src/store/transfer';
import { validate } from '../../src/validators/index';
import { buildAnswers } from '../../src/domain/answers';
import { NIP2, PESEL, baseState, child, draft, manual, period, record } from '../helpers/state';

const other = { nip: NIP2, regon: '', pesel: '', document: '', name: 'Druga Firma' };
const mine = () => baseState({ applications: [record({ periods: [period('2027-01-04', '2027-01-06')] }, { id: 'a1' })], manual: [manual({ id: 'm1', period: period('2027-01-11', '2027-01-12') }), manual({ id: 'm2', who: 'me', personId: null, period: period('2027-01-13') })] });
const both = () => addProfile(mine(), 'ewa');
const codes = (s: State, d = draft()) => validate({ state: s, draft: d, answers: buildAnswers(s, d), today: '2027-01-20', replacesId: null }).map((w) => w.code);

describe('profile', () => {
  test('nowy profil drugiego rodzica: role się zamieniają, dni zostają przy ludziach', () => {
    const adam = both(), ewa = switchTo(adam, 'ewa'), id = adam.applicant.id;
    expect(adam.version).toBe(2); expect(id).not.toBe('me'); expect(ewa.applicant).toMatchObject({ id: 'ewa', firstName: 'Ewa', marital: 'married', spouseId: id, address: { city: 'Warszawa' }, account: '' });
    expect(ewa.parents.map((p) => p.firstName)).toEqual(['Adam']); expect(ewa.children[0]).toMatchObject({ firstName: 'Ola', relationship: 'córka', otherParentId: id, otherParentUnknown: false });
    expect(ewa.applications).toEqual([]); expect(ewa.payer.name).toBe('');
    expect(usage(adam, 2027)).toMatchObject({ me: { total: 4 }, parent: { total: 2 }, all: { total: 6 } }); expect(usage(ewa, 2027)).toMatchObject({ me: { total: 2 }, parent: { total: 4 }, all: { total: 6 } });
  });
  test('tam i z powrotem niczego nie zmienia', () => { const turn = (x: State) => switchTo(switchTo(x, 'ewa'), x.applicant.id), s = turn(both()); expect(turn(s)).toEqual(s); });
  test('wniosek Ewy liczy się u Adama i podpowiada odpowiedź na druku', () => {
    let s = switchTo(both(), 'ewa'); s = { ...s, applications: [record({ periods: [period('2027-01-07', '2027-01-08')] }, { id: 'e1' })] };
    const adam = switchTo(s, s.parents[0]!.id), d = draft({ periods: [period('2027-01-20')], date: '2027-01-20' });
    expect(resolve(adam, d)).toMatchObject({ parentReceived: 'yes', parentDays: { a: 4 } }); expect(limitCheck(adam, d)[0]).toMatchObject({ usedBefore: 8, after: 9 });
    expect(codes(adam, draft({ periods: [period('2027-01-07')] }))).toContain('same-day-both');
  });
  test('te same dni wpisane ręcznie i z wniosku liczą się raz', () => {
    let s = switchTo(both(), 'ewa'); s = { ...s, applications: [record({ periods: [period('2027-01-11', '2027-01-12')] }, { id: 'e1' })] }; expect(usage(s, 2027).me.total).toBe(2); expect(usage(switchTo(s, s.parents[0]!.id), 2027).parent.total).toBe(2);
  });
  test('poprawione imię widać w obu profilach', () => { const s = both(), ewa = switchTo({ ...s, parents: s.parents.map((p) => ({ ...p, firstName: 'Ewelina' })) }, 'ewa'); expect(ewa.applicant.firstName).toBe('Ewelina'); });
  test('pasierb: pokrewieństwo pytamy osobno', () => {
    const s = switchTo(addProfile(baseState({ children: [child({ otherParentId: null, otherParentUnknown: true })] }), 'ewa'), 'ewa'); expect(s.children[0]).toMatchObject({ relationship: '', otherParentId: null, otherParentUnknown: false });
  });
  test('usunięty profil zostawia osobę, a jego dni przechodzą do historii', () => {
    let s = switchTo(both(), 'ewa'); s = { ...s, applications: [record({ periods: [period('2027-01-07', '2027-01-08')] }, { id: 'e1' })] }; const adam = switchTo(s, s.parents[0]!.id), gone = removeProfile(adam, 'ewa');
    expect(gone.profiles).toBeUndefined(); expect(gone.version).toBe(1); expect(gone.parents.map((p) => p.id)).toEqual(['ewa']); expect(usage(gone, 2027).parent.total).toBe(usage(adam, 2027).parent.total);
  });
  test('ktoś spoza rodziców też może mieć profil', () => { const s = addProfile(baseState(), 'nowy', { firstName: 'Jan', lastName: 'Nowak' }); expect(switchTo(s, 'nowy').applicant).toMatchObject({ firstName: 'Jan', marital: null, spouseId: null }); });
  test('zapis wersji 2 przechodzi przez wczytanie', () => { const s = both(); expect(migrate(JSON.parse(JSON.stringify(s)))).toEqual(s); expect(migrate({ ...both(), version: 3 })).toBeNull(); });
});
describe('kilku pracodawców', () => {
  test('przełączenie, bez utraty żadnego', () => {
    const s = addPayer(baseState(), other); expect(s.payer.name).toBe('Druga Firma'); expect(s.version).toBe(2); expect(s.otherPayers!.map((p) => p.name)).toEqual(['Firma Testowa sp. z o.o.']);
    const back = usePayer(s, 0); expect(back.payer.name).toBe('Firma Testowa sp. z o.o.'); expect(back.otherPayers).toEqual([other]); expect(removePayer(back)).toMatchObject({ payer: other, version: 1 }); expect(removePayer(back).otherPayers).toBeUndefined();
  });
  test('drugi obecny pracodawca to nie zmiana pracodawcy, a dni liczą się raz', () => {
    const s = { ...addPayer(baseState({ applications: [record({}, { id: 'a1' })] }), other) }; expect(resolve(s, draft({ payerChange: null })).payerChange).toBe('unchanged'); expect(limitCheck(s, draft())[0]).toMatchObject({ usedBefore: 1, after: 1 }); expect(codes(s)).not.toContain('overlap');
    const changed = { ...s, otherPayers: [] }; expect(resolve(changed, draft({ payerChange: null })).payerChange).toBeNull(); expect(codes(changed)).toContain('overlap');
  });
});
describe('łączenie plików', () => {
  /** Telefon Ewy: ona jest wnioskodawcą, a identyfikatory są inne. */
  const phone = () => baseState({
    applicant: { ...baseState().applicant, firstName: 'Ewa', lastName: 'Kowalska', identity: { pesel: PESEL.parent, birthDate: '', document: '' }, spouseId: 'x-adam' }, payer: other,
    parents: [{ id: 'x-adam', firstName: 'Adam', lastName: 'Kowalski', identity: { pesel: PESEL.me, birthDate: '', document: '' } }], children: [child({ id: 'x-ola', otherParentId: 'x-adam' })],
    applications: [record({ childId: 'x-ola', periods: [period('2027-01-07', '2027-01-08')] }, { id: 'e1', parentId: 'x-adam' })], manual: [],
  });
  test('plik drugiego rodzica staje się jego profilem', () => {
    const s = merge(mine(), phone()); expect(s.applicant.firstName).toBe('Adam'); expect(s.payer).toEqual(mine().payer); expect(s.children.map((c) => c.id)).toEqual(['ola']); expect(s.parents.map((p) => p.id)).toEqual(['ewa']); expect(s.applications.map((a) => a.id)).toEqual(['a1']);
    expect(usage(s, 2027)).toMatchObject({ me: { total: 4 }, parent: { total: 4 } }); const ewa = switchTo(s, 'ewa'); expect(ewa.payer.name).toBe('Druga Firma'); expect(ewa.applications[0]).toMatchObject({ id: 'e1', parentId: s.applicant.id, draft: { childId: 'ola' } });
  });
  test('ponowne wczytanie nie dubluje, a nowe wnioski dochodzą', () => {
    const once = merge(mine(), phone()), p = phone(); expect(merge(once, phone())).toEqual(once);
    const more = merge(once, { ...p, applications: [...p.applications, record({ childId: 'x-ola', periods: [period('2027-02-01')] }, { id: 'e2' })] }); expect(switchTo(more, 'ewa').applications.map((a) => a.id)).toEqual(['e1', 'e2']);
  });
  test('ten sam człowiek na dwóch urządzeniach', () => { const a = mine(), b = { ...mine(), applications: [record({ periods: [period('2027-03-01')] }, { id: 'a9' })] }; const m = merge(a, b); expect(m.applications.map((x) => x.id)).toEqual(['a1', 'a9']); expect(m.profiles).toBeUndefined(); });
  test('obca osoba bez wspólnych ludzi dochodzi jako osobny profil', () => {
    const b = baseState({ applicant: { ...baseState().applicant, firstName: 'Olga', identity: { pesel: '', birthDate: '', document: 'X' }, spouseId: null, marital: 'single' }, parents: [], children: [] }); const m = merge(mine(), b); expect(m.applicant.firstName).toBe('Adam'); expect(m.profiles).toHaveLength(1); expect(m.children).toHaveLength(1);
  });
  test('pracodawca z pliku wchodzi tylko na puste miejsce', () => { expect(merge(baseState(), { ...baseState(), payer: other }).otherPayers).toBeUndefined(); expect(merge({ ...baseState(), payer: { ...other, nip: '', name: '' } }, { ...baseState(), payer: other }).payer).toEqual(other); });
});
