import { describe, expect, test } from 'vitest';
import { STEPS, loadSession, nextStep, prevStep, saveSession, startSession, touch, unfinished, workState, type Session } from '../../src/ui/session';
import { emptyState } from '../../src/store/store';
import { NIP2, baseState, draft, period, record } from '../helpers/state';
const mem = (o: Record<string, string> = {}) => ({ getItem: (k: string) => o[k] ?? null, setItem: (k: string, v: string) => { o[k] = v; }, removeItem: (k: string) => { delete o[k]; } }) as unknown as Storage;
const ses = (o: Partial<Session> = {}): Session => ({ ...startSession(baseState(), 'ola', '2027-01-07'), draft: draft(), ...o });

test('ścieżka zależy od danych w chwili rozpoczęcia', () => {
  expect(startSession(emptyState(), null, '2027-01-07').path).toBe('first'); expect(startSession(baseState(), null, '2027-01-07').path).toBe('child'); expect(startSession(baseState(), 'ola', '2027-01-07').path).toBe('short');
});
test('kroki w przód i w tył', () => {
  expect(STEPS).toEqual({ first: [1, 2, 3, 4], child: [1, 2, 4], short: [1, 4] });
  expect(nextStep('short', 1)).toEqual({ page: 'step', step: 4 }); expect(nextStep('child', 2)).toEqual({ page: 'step', step: 4 }); expect(prevStep('first', 4)).toEqual({ page: 'step', step: 3 }); expect(prevStep('first', 1)).toBeNull();
  expect(prevStep('short', 2), 'krok spoza ścieżki').toEqual({ page: 'step', step: 1 }); expect(nextStep('short', 2)).toEqual({ page: 'step', step: 4 });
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
  expect(unfinished(null)).toBe(false); expect(unfinished(ses())).toBe(false); expect(unfinished(touch(baseState(), ses(), { notes: 'x' }))).toBe(true); expect(unfinished(ses({ touched: true, recordId: 'a' }))).toBe(false);
});
describe('zmiana po utworzeniu PDF', () => {
  const s = baseState({ applications: [record({ periods: [period('2027-01-04', '2027-01-06')] }, { id: 'a' })] });
  test('wspólny dzień: to samo podanie', () => expect(touch(s, ses({ recordId: 'a' }), { periods: [period('2027-01-04')] }).recordId).toBe('a'));
  test('zupełnie inne dni: nowy wniosek u bieżącego pracodawcy', () => expect(touch(s, ses({ recordId: 'a', corrects: 'b', payer: { ...s.payer, nip: NIP2 }, draft: draft({ payerChange: 'yes' }) }), { periods: [period('2027-02-04')] })).toMatchObject({ recordId: null, corrects: null, payer: null, draft: { payerChange: null } }));
});
test('dane do liczenia: bez poprawianego wniosku i z jego pracodawcą', () => {
  const s = baseState({ applications: [record({}, { id: 'a' }), record({}, { id: 'b' })] }), w = workState(s, ses({ corrects: 'a', payer: { ...s.payer, name: 'Dawna' } }));
  expect(w.applications.map((r) => r.id)).toEqual(['b']); expect(w.payer.name).toBe('Dawna');
});
