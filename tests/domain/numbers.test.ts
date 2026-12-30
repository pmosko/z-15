import { describe, expect, test } from 'vitest';
import { bankOf } from '../../src/domain/banks';
import { setExtraReceived, setExtraText } from '../../src/domain/extra';
import { peselProblem, sexFromPesel } from '../../src/domain/identifiers';
import { usage } from '../../src/domain/ledger';
import { limitCheck } from '../../src/domain/limits';
import { buildAnswers } from '../../src/domain/answers';
import { validate } from '../../src/validators/index';
import type { Draft, State } from '../../src/domain/types';
import { breakLast, makePesel } from '../helpers/ids';
import { PESEL, baseState, child, draft, manual, period, record } from '../helpers/state';

test('PESEL: co dokładnie się nie zgadza', () => {
  expect(peselProblem(PESEL.me)).toBeNull(); expect(peselProblem('123')).toBe('length'); expect(peselProblem('23333333333')).toBe('date'); expect(peselProblem(breakLast(PESEL.me))).toBe('checksum');
});
test('płeć z PESEL', () => { expect(sexFromPesel(makePesel('1990-05-17', '1113'))).toBe('male'); expect(sexFromPesel(makePesel('1990-05-17', '1112'))).toBe('female'); expect(sexFromPesel('23333333333')).toBeNull(); });
test('bank z numeru konta', () => {
  const at = (p: string) => bankOf(`00${p}`.padEnd(26, '0'));
  expect([at('11402004'), at('10201433'), at('10205642'), at('10300019'), at('12400109'), at('70650002'), at('70030000'), at('80010005'), at('55500000')]).toEqual(['mBank', 'PKO Bank Polski', 'PKO Bank Hipoteczny', 'VeloBank', 'Pekao Bank Hipoteczny', 'Kasa Stefczyka', 'SKOK', 'bank spółdzielczy', null]);
});
const warns = (s: State, d: Draft = draft()) => validate({ state: s, draft: d, answers: buildAnswers(s, d), today: d.date, replacesId: null });
const kid = (pesel: string, o = {}) => baseState({ children: [child({ identity: { pesel, birthDate: '', document: '' }, ...o })] });
describe('ostrzeżenia o PESEL', () => {
  test('komunikat mówi, co poprawić', () => {
    const of = (p: string) => warns(kid(p)).find((w) => w.code === 'checksum')!.message;
    expect(of('123')).toBe('PESEL dziecka ma 11 cyfr, a wpisano 3.'); expect(of('23333333333')).toMatch(/^PESEL dziecka zawiera datę, której nie ma w kalendarzu\./); expect(of(breakLast(PESEL.ola))).toMatch(/suma kontrolna/);
  });
  test('bez daty urodzenia pytanie 2 czeka na PESEL i mówi o tym', () => expect(warns(kid('23333333333'), draft({ shared: null })).find((w) => w.field === 'decl.shared.yes')!.message).toBe('Brak odpowiedzi: wspólne gospodarstwo. Wyliczymy ją sami, gdy PESEL dziecka będzie poprawny.'));
  test('pokrewieństwo niezgodne z płcią', () => {
    const girl = makePesel('2021-06-01', '3332'), boy = makePesel('2021-06-01', '3333'), codes = (p: string, relationship: string) => warns(kid(p, { relationship })).map((w) => w.code);
    expect(codes(girl, 'syn')).toContain('sex-mismatch'); expect(codes(boy, 'córka')).toContain('sex-mismatch'); expect(codes(boy, 'pasierb')).not.toContain('sex-mismatch'); expect(codes(boy, 'dziecko w rodzinie zastępczej')).not.toContain('sex-mismatch');
  });
  test('ten sam PESEL u dwóch osób', () => expect(warns(kid(PESEL.me)).filter((w) => w.code === 'duplicate-pesel').map((w) => w.field)).toEqual(['child.pesel']));
});
describe('dni wpisane na druku wchodzą do wspólnego limitu', () => {
  const stranger = (o: Partial<State> = {}) => baseState({ applicant: { ...baseState().applicant, spouseId: null }, ...o }), spouse = (n: string, d = draft()) => setExtraText(setExtraReceived(d, 'yes'), 'spouse.days.a', n);
  test('w przygotowywanym wniosku', () => { expect(limitCheck(stranger(), spouse('58'))[0]).toMatchObject({ usedBefore: 58, after: 59, over: 0 }); expect(limitCheck(stranger(), spouse('60'))[0]!.over).toBe(1); });
  test('w zapisanych: raz, a nie z każdego wniosku', () => { const s = stranger({ applications: [record(spouse('5')), record(spouse('7', draft({ periods: [period('2027-01-08')] })))] }); expect(usage(s, 2027).other.total).toBe(7); expect(usage(s, 2028).other.total).toBe(0); });
  test('wpis w Dniach opieki i na druku to te same dni', () => expect(usage(stranger({ applications: [record(spouse('5'))], manual: [manual({ who: 'other', personId: null, label: 'mąż', days: { a: 5, b: 0, c: 0 } })] }), 2027).other.total).toBe(5));
  test('małżonek będący rodzicem: nie liczymy dwa razy', () => expect(usage(baseState({ applications: [record(spouse('5'))] }), 2027).other.total).toBe(0));
  test('inni krewni', () => expect(usage(baseState({ applications: [record(setExtraText(setExtraText(draft(), 'rel1.days', '2'), 'rel2.days.b', '3'))] }), 2027).other).toEqual({ rows: { a: 2, b: 3, c: 0 }, total: 5 }));
  test('dni małżonka nie każą szukać innego krewnego', () => expect(warns(stranger(), spouse('5')).map((w) => w.code)).not.toContain('other-relative'));
});
