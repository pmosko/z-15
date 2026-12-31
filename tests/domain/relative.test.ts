import { describe, expect, test } from 'vitest';
import { buildAnswers, newDraft, resolve } from '../../src/domain/answers';
import { setExtraReceived, setExtraText } from '../../src/domain/extra';
import { draftDays, usage } from '../../src/domain/ledger';
import { limitCheck } from '../../src/domain/limits';
import { addProfile, switchTo } from '../../src/domain/profiles';
import type { Child, Draft, State } from '../../src/domain/types';
import { validate } from '../../src/validators/index';
import { makePesel } from '../helpers/ids';
import { PESEL, baseState, child, draft, manual, period, record } from '../helpers/state';

const mum = (o: Partial<Child> = {}): Child => child({ id: 'mama', relative: true, firstName: 'Zofia', lastName: 'Kowalska', relationship: 'matka', identity: { pesel: makePesel('1955-03-04', '5524'), birthDate: '', document: '' }, otherParentId: null, ...o });
const care = (o: Partial<Draft> = {}) => draft({ childId: 'mama', kind: 'relative', shared: null, disability: null, parentReceived: null, parentDays: null, ...o });
const withMum = (o: Partial<State> = {}, m: Partial<Child> = {}) => baseState({ children: [child(), mum(m)], ...o });
const codes = (s: State, d: Draft) => validate({ state: s, draft: d, answers: buildAnswers(s, d), today: '2027-01-07', replacesId: null });

describe('W-18 inny członek rodziny', () => {
  test('nowy wniosek wie, że to nie dziecko', () => expect(newDraft(withMum(), 'mama', '2027-01-07').kind).toBe('relative'));
  test('każdy dzień to wiersz b, bez względu na wiek i bez daty urodzenia', () => {
    for (const birth of ['1955-03-04', '2001-01-01', '2024-01-01', null]) expect(draftDays(care({ periods: [period('2027-01-07', '2027-01-08')] }), birth).map((d) => d.row)).toEqual(['b', 'b']);
  });
  test('na druku: osoba, pytanie 2 TAK, małżonek na stronie 4, a część o dziecku pusta', () => {
    const a = buildAnswers(withMum(), care());
    expect(a.text).toMatchObject({ 'child.firstName': 'ZOFIA', 'child.relationship': 'MATKA', 'spouse.firstName': 'EWA', 'spouse.pesel': PESEL.parent });
    expect(a.checks).toEqual(expect.arrayContaining(['decl.shared.yes', 'spouse.received.no'])); expect(Object.keys(a.text).concat(a.checks).filter((k) => /^parent\.|disability/.test(k))).toEqual([]);
  });
  test('komplet danych nie daje ostrzeżeń', () => expect(codes(withMum(), care()).filter((w) => w.level === 'warning').map((w) => `${w.code} ${w.message}`)).toEqual([]));
  test('limit 14 dni w roku, wspólny z innymi', () => {
    const s = withMum({ manual: [manual({ days: { a: 0, b: 10, c: 0 } })] }), d = care({ periods: [period('2027-01-07', '2027-01-12')] });
    expect(limitCheck(s, d)).toMatchObject([{ accepted: 4, over: 2, ceiling: 30, rows: { a: 0, b: 16, c: 0 } }]);
  });
  test('zapisany wniosek liczy się także po usunięciu osoby z danych', () => { const s = baseState({ applications: [record({ childId: 'mama', kind: 'relative', periods: [period('2027-01-04', '2027-01-06')] })] }); expect(usage(s, 2027).me.rows).toEqual({ a: 0, b: 3, c: 0 }); });
  test('druga osoba z rodziny widzi te dni, a pokrewieństwo podaje od nowa', () => {
    const s = switchTo(addProfile(withMum({ applications: [record({ childId: 'mama', kind: 'relative' })] }), 'ewa'), 'ewa'), m = s.children.find((c) => c.id === 'mama')!;
    expect(usage(s, 2027).parent.rows.b).toBe(1); expect(m.relative).toBe(true); expect(m.relationship).toBe(''); expect(m.otherParentId).toBeNull();
  });
});
describe('W-20 opieka nad małżonkiem', () => {
  const wife = (o: Partial<Child> = {}) => mum({ id: 'mama', firstName: 'Ewa', relationship: 'żona', identity: { pesel: PESEL.parent, birthDate: '', document: '' }, ...o });
  test('znany z Danych: jego dane są na druku dwa razy, a numer nie jest pomyłką', () => {
    const s = baseState({ children: [child(), wife()] }), a = buildAnswers(s, care()); expect(a.text['child.pesel']).toBe(PESEL.parent); expect(a.text['spouse.pesel']).toBe(PESEL.parent); expect(a.checks).toContain('spouse.received.no');
    expect(codes(s, care()).filter((w) => w.level === 'warning').map((w) => w.code)).toEqual([]);
  });
  test('nieznany: imię i numery z osoby pod opieką, brakuje tylko odpowiedzi o zasiłku', () => {
    const b = baseState(), s = { ...b, parents: [], children: [wife()], applicant: { ...b.applicant, marital: 'married' as const, spouseId: null } }, a = buildAnswers(s, care());
    expect(a.text['spouse.firstName']).toBe('EWA'); expect(a.checks).not.toContain('spouse.none'); expect(codes(s, care()).filter((w) => w.level === 'warning').map((w) => [w.code, w.field])).toEqual([['spouse-not-parent', 'spouse.received.yes']]);
    const said = setExtraText(setExtraReceived(care(), 'yes'), 'spouse.days.a', '4'), done = buildAnswers(s, said); expect(done.text['spouse.days.a']).toBe('4'); expect(done.checks).toContain('spouse.received.yes'); expect(codes(s, said).filter((w) => w.level === 'warning')).toEqual([]);
  });
});
describe('W-21 małżonek to drugi rodzic dziecka', () => {
  test('jego dni z historii są na stronie 4, a usunięta odpowiedź daje ostrzeżenie', () => {
    const s = withMum({ manual: [manual({ days: { a: 5, b: 0, c: 0 } })] }), a = buildAnswers(s, care()); expect(a.text['spouse.days.a']).toBe('5'); expect(a.checks).toEqual(expect.arrayContaining(['spouse.received.yes', 'spouse.row.a']));
    expect(resolve(s, care()).parentReceived).toBe('yes'); expect(codes(s, care({ parentReceived: 'no' })).map((w) => [w.code, w.field])).toContainEqual(['parent-mismatch', 'spouse.received.yes']);
    expect(usage(s, 2027, { pending: { draft: resolve(s, care()), payer: s.payer, parentId: 'ewa' } }).all.total).toBe(5);
  });
  test('bez małżonka strona 4 mówi „nie mam małżonka”', () => { const b = withMum(), s = { ...b, applicant: { ...b.applicant, marital: 'single' as const, spouseId: null } }; expect(buildAnswers(s, care()).checks).toContain('spouse.none'); });
});
test('W-22 drugi rodzic bez ślubu, który brał zasiłek: na stronę 5 i liczony raz', () => {
  const b = withMum({ manual: [manual({ days: { a: 5, b: 0, c: 0 } })] }), s = { ...b, applicant: { ...b.applicant, marital: 'single' as const, spouseId: null } };
  expect(codes(s, care()).find((w) => w.code === 'other-relative')?.message).toMatch(/^Drugi rodzic Twojego dziecka też brał/);
  const typed = [['firstName', 'Ewa'], ['lastName', 'Kowalska'], ['pesel', PESEL.parent], ['days.a', '5'], ['caregiverRelation', 'rodzic dziecka'], ['caredRelation', 'córka']].reduce((d, [k, v]) => setExtraText(d, `rel2.${k}`, v!), care());
  expect(codes(s, typed).some((w) => w.code === 'other-relative')).toBe(false); expect(usage(s, 2027, { pending: { draft: typed, payer: s.payer, parentId: null } }).all.total).toBe(5);
});
test('W-23 niepełnoletnie dziecko jako „ktoś inny” daje ostrzeżenie, wnuk nie', () => {
  const kid = { identity: { pesel: PESEL.ola, birthDate: '' as const, document: '' }, firstName: 'Iga' }, only = (o: Partial<Child>) => { const s = withMum({ children: [mum({ ...kid, ...o })] }); return codes(s, care()).map((w) => w.code); };
  expect(only({ relationship: 'córka' })).toContain('relative-child'); expect(only({ relationship: 'wnuczka' })).not.toContain('relative-child');
});
test('W-24 bez wspólnego gospodarstwa: NIE na druku i ostrzeżenie', () => {
  const s = withMum({}, { sharedHousehold: false }); expect(buildAnswers(s, care()).checks).toContain('decl.shared.no'); expect(codes(s, care()).map((w) => w.code)).toContain('shared-household');
});
test('płeć z numeru PESEL nie pasuje do pokrewieństwa', () => expect(codes(withMum({}, { relationship: 'ojciec' }), care()).find((w) => w.code === 'sex-mismatch')?.message).toBe('Stopień pokrewieństwa to „ojciec”, a PESEL należy do kobiety.'));
