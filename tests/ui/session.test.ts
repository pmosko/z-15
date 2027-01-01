import { describe, expect, test } from 'vitest';
import { loadParked, loadSession, ownerNow, saveParked, saveSession, sessionFor, settle, startSession, sync, touch, unfinished, workState, type Session } from '../../src/ui/session';
import { addProfile, switchTo } from '../../src/domain/profiles';
import { emptyState } from '../../src/store/store';
import { NIP2, baseState, draft, period, record } from '../helpers/state';
const mem = (o: Record<string, string> = {}) => ({ getItem: (k: string) => o[k] ?? null, setItem: (k: string, v: string) => { o[k] = v; }, removeItem: (k: string) => { delete o[k]; } }) as unknown as Storage;
const ses = (o: Partial<Session> = {}): Session => ({ ...startSession(baseState(), 'ola', '2027-01-07'), draft: draft(), ...o });

test('ścieżka zależy od danych w chwili rozpoczęcia', () => {
  expect(startSession(emptyState(), null, '2027-01-07').path).toBe('first'); expect(startSession(baseState(), null, '2027-01-07').path).toBe('child'); expect(startSession(baseState(), 'ola', '2027-01-07').path).toBe('short');
});
describe('zapis', () => {
  test('tam i z powrotem', () => { const m = mem(), s = ses({ corrects: 'x', payer: baseState().payer }); saveSession(m, s); expect(loadSession(m)).toEqual(s); saveSession(m, null); expect(loadSession(m)).toBeNull(); });
  test('uszkodzony zapis znaczy brak sesji', () => { for (const raw of ['', '{', 'null', '[]', '{}', '{"draft":{}}', '{"draft":{"childId":"a","periods":{}}}', '{"path":"x","draft":{"childId":"a","periods":[]}}']) expect(loadSession(mem({ 'z15.session': raw })), raw).toBeNull(); });
  test('pełna lub zablokowana pamięć nie rzuca', () => {
    const bad = { getItem() { throw new Error(); }, setItem() { throw new Error(); }, removeItem() { throw new Error(); } } as unknown as Storage;
    expect(() => { saveSession(bad, ses()); saveSession(bad, null); saveSession(null, ses()); }).not.toThrow(); expect(loadSession(bad)).toBeNull(); expect(loadSession(null)).toBeNull();
  });
});
test('niedokończony jest tylko ruszony wniosek bez PDF', () => {
  expect(unfinished(null)).toBe(false); expect(unfinished(ses())).toBe(false); expect(unfinished(touch(ses(), { notes: 'x' }))).toBe(true); expect(unfinished(ses({ recordId: 'a' }))).toBe(false); expect(unfinished(ses({ touched: true, recordId: 'a' })), 'zmiany po PDF').toBe(true);
});
describe('zmiana dni po utworzeniu PDF', () => {
  const s = baseState({ applications: [record({ periods: [period('2027-01-04', '2027-01-06')] }, { id: 'a' })] });
  const at = (p: string, o: Partial<Session> = {}) => settle(s, touch(ses({ recordId: 'a', year: 2027, ...o }), { periods: [period(p, p, 'AB1')] }), '2027-02-05');
  test('wspólny dzień: to samo podanie', () => expect(at('2027-01-04')).toMatchObject({ split: false, session: { recordId: 'a' } }));
  test('sama edycja niczego nie rozdziela', () => expect(touch(ses({ recordId: 'a' }), { periods: [period('2027-02-04')] }).recordId).toBe('a'));
  test('zupełnie inne dni: nowy wniosek bez starych odpowiedzi o dniach', () => {
    const r = at('2027-02-04', { corrects: 'b', payer: { ...s.payer, nip: NIP2 }, draft: draft({ payerChange: 'yes', parentReceived: 'yes', parentDays: { a: 5, b: 0, c: 0 }, householdDays: '04.01.2027', extra: { text: { 'spouse.firstName': 'Iga', 'spouse.days.a': '2', 'rel1.firstName': 'Ala' }, checks: ['spouse.received.yes'] } }) });
    expect(r).toMatchObject({ split: true, session: { recordId: null, corrects: null, payer: null, draft: { payerChange: null, parentReceived: null, parentDays: null, householdDays: '', date: '2027-02-05', extra: { text: { 'spouse.firstName': 'Iga' }, checks: [] } } } }); expect(r.session.draft.periods[0]!.zla).toBe('');
  });
  test('inny rok przed PDF: odpowiedzi od nowa, ale pierwszy rok niczego nie kasuje', () => {
    const d = { parentReceived: 'yes', parentDays: { a: 5, b: 0, c: 0 } } as const;
    expect(settle(s, ses({ draft: draft(d) }), '2027-01-07').session.draft.parentReceived).toBe('yes'); expect(settle(s, ses({ year: 2026, draft: draft(d) }), '2027-01-07').session.draft.parentReceived).toBeNull();
  });
});
test('inny drugi rodzic kasuje odpowiedź o poprzednim', () => {
  const d = draft({ parentReceived: 'yes', parentDays: { a: 5, b: 0, c: 0 } }), of = (parentId: string | null | undefined) => sync(baseState(), ses({ parentId, draft: d })).draft.parentReceived;
  expect(of('ewa')).toBe('yes'); expect(of(undefined)).toBe('yes'); expect(of('iga')).toBeNull(); expect(of(null)).toBeNull();
});
test('bez danych krótka ścieżka wraca do pełnej', () => { expect(sync(emptyState(), ses()).path).toBe('first'); expect(sync(baseState(), ses()).path).toBe('short'); });
test('dane do liczenia: bez poprawianego wniosku i z jego pracodawcą', () => {
  const s = baseState({ applications: [record({}, { id: 'a' }), record({}, { id: 'b' })] }), w = workState(s, ses({ corrects: 'a', payer: { ...s.payer, name: 'Dawna' } }));
  expect(w.applications.map((r) => r.id)).toEqual(['b']); expect(w.payer.name).toBe('Dawna');
});
test('H-39 odłożone wnioski: po jednym na osobę, a po usunięciu osoby znika', () => {
  const box = new Map<string, string>(), storage = { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => void box.set(k, v), removeItem: (k: string) => void box.delete(k) } as unknown as Storage;
  const own = (who: string) => ({ ...sessionFor(draft()), who, touched: true });
  saveParked(storage, { ewa: own('ewa'), adam: own('adam') }); expect(Object.keys(loadParked(storage))).toEqual(['ewa', 'adam']); expect(loadParked(storage).ewa!.who).toBe('ewa');
  box.set('z15.sessions', JSON.stringify({ ewa: { path: 'nieznana' }, adam: own('adam') })); expect(Object.keys(loadParked(storage))).toEqual(['adam']);
  box.set('z15.sessions', '[}'); expect(loadParked(storage)).toEqual({}); saveParked(storage, {}); expect(box.has('z15.sessions')).toBe(false);
});
test('H-39 po założeniu profilu wniosek „me” dostaje właściwego właściciela, także gdy wybrano już kogoś innego', () => {
  const before = baseState(), added = addProfile(before, 'ewa'), me = added.applicant.id, switched = switchTo(added, 'ewa');
  expect(me).not.toBe('me'); expect(ownerNow(before, added, 'me')).toBe(me); expect(ownerNow(before, switched, 'me')).toBe(me); expect(ownerNow(before, before, 'me')).toBe('me'); expect(ownerNow(added, switched, 'ewa')).toBe('ewa');
});

test('H-50 zapis z numerami kroków sprzed 1.7 otwiera to samo miejsce', () => {
  const old = { ...sessionFor(draft(), 'first'), step: 3, tried: [1, 2, 99] }, box = { getItem: () => JSON.stringify(old) } as unknown as Storage;
  expect(loadSession(box)).toMatchObject({ step: 'ty', tried: ['dni', 'dziecko'] });
});
test('inny rok nie dziedziczy odpowiedzi o krewnych', () => {
  const s = baseState(), on = (from: string) => ({ ...sessionFor(draft({ periods: [period(from)] }), 'first'), year: 2026, relatives: 'no' as const, special: true });
  expect(settle(s, on('2026-12-29'), '2027-01-07').session.relatives).toBe('no'); expect(settle(s, on('2027-01-05'), '2027-01-07').session.relatives).toBeUndefined();
});
