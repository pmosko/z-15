import { describe, expect, test } from 'vitest';
import { newDraft } from '../../src/domain/answers';
import type { Applicant, Child, State } from '../../src/domain/types';
import { nearest, nextStep, prevStep, questions } from '../../src/ui/questions';
import { sessionFor, type Path } from '../../src/ui/session';
import { makePesel } from '../helpers/ids';
import { baseState, child, draft, period } from '../helpers/state';

const empty = (): State => ({ ...baseState(), children: [], parents: [], applicant: { ...baseState().applicant, marital: null, spouseId: null } });
const me = (o: Partial<Applicant>) => ({ applicant: { ...baseState().applicant, ...o } });
const ask = (s: State, path: Path, o = {}) => questions(s, sessionFor(draft(o), path));
const mum = (o: Partial<Child> = {}) => child({ id: 'mama', relative: true, relationship: 'matka', otherParentId: null, ...o });

describe('H-56 pytania kreatora', () => {
  test('pierwszy wniosek na dziecko, zanim cokolwiek wiadomo', () => expect(questions(empty(), sessionFor(newDraft(empty(), '', '2027-01-07'), 'first'))).toEqual(['kto', 'dni', 'dziecko', 'orzeczenie', 'domownik', 'rodzic', 'malzonek', 'krewni', 'ty', 'adres', 'konto', 'pracodawca', 'zmiana-pracodawcy', 'druk']));
  test('znany drugi rodzic: pytanie o jego zasiłek; nieznany: bez niego', () => {
    expect(ask(baseState(), 'first')).toContain('rodzic-zasilek');
    expect(ask(baseState({ children: [child({ otherParentUnknown: true, otherParentId: null })] }), 'first')).not.toContain('rodzic-zasilek');
  });
  test('W-02 W-04 wspólne gospodarstwo od dnia 14. urodzin, a młodszego dziecka nie dotyczy', () => {
    const s = baseState({ children: [child({ identity: { pesel: makePesel('2013-01-08'), birthDate: '', document: '' } })] });
    expect(ask(s, 'first', { periods: [period('2027-01-07')] })).not.toContain('gospodarstwo'); expect(ask(s, 'first', { periods: [period('2027-01-07', '2027-01-08')] })).toContain('gospodarstwo');
  });
  test('W-18 inna osoba: bez orzeczenia i drugiego rodzica, z małżonkiem', () => expect(ask(baseState({ children: [mum()] }), 'first', { childId: 'mama', kind: 'relative' })).toEqual(['kto', 'dni', 'dziecko', 'domownik', 'malzonek', 'krewni', 'ty', 'adres', 'konto', 'pracodawca', 'zmiana-pracodawcy', 'druk']));
  test('nowe dziecko przy znanych danych: nic o Tobie i pracodawcy, a o małżonka tylko, gdy druk go chce', () => {
    expect(ask(baseState(), 'child')).toEqual(['kto', 'dni', 'dziecko', 'orzeczenie', 'domownik', 'rodzic', 'rodzic-zasilek', 'krewni', 'druk']);
    expect(ask(baseState(me({ spouseId: null })), 'child')).toContain('malzonek'); expect(ask(baseState(me({ marital: 'single', spouseId: null })), 'child')).not.toContain('malzonek'); expect(ask(baseState(me({ marital: null, spouseId: null })), 'child')).toContain('malzonek');
    expect(ask(baseState({ children: [child(), mum()] }), 'child', { childId: 'mama', kind: 'relative' })).toEqual(['kto', 'dni', 'dziecko', 'domownik', 'malzonek', 'krewni', 'druk']);
  });
  test('kolejny wniosek: dni i druk', () => expect(ask(baseState(), 'short')).toEqual(['dni', 'druk']));
  test('otwarte pytanie nie znika, gdy odpowiedź je wyłącza', () => { const s = baseState(me({ marital: 'single', spouseId: null })), x = sessionFor(draft(), 'child'); expect(questions(s, x, 'malzonek')).toContain('malzonek'); expect(nextStep(s, x, 'malzonek')).toEqual({ page: 'step', step: 'krewni' }); expect(prevStep(s, x, 'malzonek')).toEqual({ page: 'step', step: 'rodzic-zasilek' }); });
  test('w przód, w tył i z druku do ostatniego otwartego pytania', () => {
    const s = baseState(), x = sessionFor(draft(), 'first'); expect(prevStep(s, x, 'kto')).toBeNull(); expect(nextStep(s, x, 'zmiana-pracodawcy')).toEqual({ page: 'step', step: 'druk' });
    expect(prevStep(s, x, 'druk')).toEqual({ page: 'step', step: 'zmiana-pracodawcy' }); expect(prevStep(s, { ...x, asked: 'domownik' }, 'druk')).toEqual({ page: 'step', step: 'domownik' }); expect(prevStep(s, { ...x, asked: 'gospodarstwo' }, 'druk')).toEqual({ page: 'step', step: 'zmiana-pracodawcy' });
  });
  test('adres pytania spoza listy otwiera najbliższe następne', () => { expect(nearest(baseState(), sessionFor(draft(), 'short'), 'ty')).toBe('druk'); expect(nearest(baseState(), sessionFor(draft(), 'child'), 'gospodarstwo')).toBe('rodzic'); expect(nearest(baseState(), sessionFor(draft(), 'first'), 'adres')).toBe('adres'); });
});
