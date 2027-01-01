import { describe, expect, test } from 'vitest';
import { buildAnswers, newDraft, reuse } from '../../src/domain/answers';
import { EXTRA_KEYS, carriedExtra, clearExtra, firstMissing, setExtraReceived, setExtraText } from '../../src/domain/extra';
import { usage } from '../../src/domain/ledger';
import { limitCheck } from '../../src/domain/limits';
import type { Draft, State } from '../../src/domain/types';
import { FIELDS } from '../../src/pdf/fields';
import { validate } from '../../src/validators/index';
import { PESEL, baseState, child, draft, manual, record } from '../helpers/state';

const applicant = (o: Partial<State['applicant']>) => baseState({ applicant: { ...baseState().applicant, ...o } });
const stranger = applicant({ spouseId: null });
const put = (d: Draft, o: Record<string, string>) => Object.entries(o).reduce((x, [k, v]) => setExtraText(x, k, v), d);
const SPOUSE = { 'spouse.firstName': 'Iga', 'spouse.lastName': 'Nowak', 'spouse.pesel': PESEL.parent };

test('wpisy własne to dokładnie małżonek i krewni', () => {
  expect([...EXTRA_KEYS].sort()).toEqual(FIELDS.map((f) => f.key).filter((k) => /^(spouse|rel1|rel2)\./.test(k) && k !== 'spouse.none').sort());
});
describe('na druku', () => {
  test('małżonek spoza rodziców', () => {
    const a = buildAnswers(stranger, setExtraReceived(put(draft(), { ...SPOUSE, 'spouse.birthDate': '1990-01-02' }), 'no'));
    expect(a.text).toMatchObject({ 'spouse.lastName': 'NOWAK', 'spouse.pesel': PESEL.parent }); expect(a.text['spouse.birthDate']).toBeUndefined();
    expect(a.checks).toContain('spouse.received.no');
  });
  test('data i dokument zamiast PESEL', () => expect(buildAnswers(stranger, put(draft(), { 'spouse.birthDate': '1990-01-02', 'spouse.document': 'paszport x1' })).text).toMatchObject({ 'spouse.birthDate': '02011990', 'spouse.document': 'PASZPORT X1' }));
  test('małżonek będący rodzicem albo brak małżonka: wpisy pomijane', () => {
    const d = setExtraReceived(put(draft(), SPOUSE), 'yes'), keys = (s: State) => { const a = buildAnswers(s, d); return [...Object.keys(a.text), ...a.checks].filter((k) => k.startsWith('spouse.')); };
    expect(keys(baseState())).toEqual([]); expect(keys(applicant({ marital: 'single', spouseId: null }))).toEqual(['spouse.none']); expect(keys(applicant({ marital: null, spouseId: null }))).toEqual([]);
  });
  test('F-17 krewni niezależnie od małżonka', () => expect(buildAnswers(baseState(), put(draft(), { 'rel1.days': '3', 'rel2.caregiverRelation': 'babcia' })).text).toMatchObject({ 'rel1.days': '3', 'rel2.caregiverRelation': 'BABCIA' }));
  test('obcy klucz nie trafia na druk', () => {
    const d = draft({ extra: { text: { 'me.lastName': 'X', 'zły': 'X' }, checks: ['parent.unknown'] } });
    expect(buildAnswers(baseState(), d)).toEqual(buildAnswers(baseState(), draft()));
  });
  test('niemożliwa liczba dni zostawia puste pole i ostrzega', () => {
    const d = put(draft(), { 'rel1.days': '1,5' });
    expect(buildAnswers(baseState(), d).text['rel1.days']).toBeUndefined();
    expect(validate({ state: baseState(), draft: d, answers: buildAnswers(baseState(), d), today: d.date, replacesId: null }).filter((w) => w.field === 'rel1.days').map((w) => w.code)).toContain('days-range');
  });
});
describe('edycja', () => {
  test('dni zaznaczają swój wiersz', () => {
    const d = setExtraText(draft(), 'spouse.days.a', '2'); expect(d.extra!.checks).toEqual(['spouse.row.a']);
    const e = setExtraText(d, 'spouse.days.a', ''); expect(e.extra).toEqual({ text: {}, checks: [] });
    expect(setExtraText(draft(), 'rel1.days', '2').extra!.checks).toEqual([]);
  });
  test('NIE czyści dni', () => {
    const d = setExtraReceived(setExtraText(setExtraReceived(draft(), 'yes'), 'spouse.days.b', '2'), 'no');
    expect(d.extra).toEqual({ text: {}, checks: ['spouse.received.no'] }); expect(setExtraReceived(d, null).extra!.checks).toEqual([]);
  });
  test('czyszczenie jednej części', () => expect(clearExtra(put(draft(), { ...SPOUSE, 'rel1.days': '1' }), 'spouse').extra).toEqual({ text: { 'rel1.days': '1' }, checks: [] }));
  test('kompletność', () => {
    let d = draft(); const step = (k: string, v: string) => { d = setExtraText(d, k, v); };
    expect(firstMissing(d, 'spouse')).toBe('spouse.firstName'); step('spouse.firstName', 'Iga');
    expect(firstMissing(d, 'spouse')).toBe('spouse.lastName'); step('spouse.lastName', 'Nowak');
    expect(firstMissing(d, 'spouse')).toBe('spouse.pesel');
    expect(firstMissing(put(d, { 'spouse.birthDate': '1990-01-02', 'spouse.document': 'X1' }), 'spouse')).toBe('spouse.received.yes'); step('spouse.pesel', PESEL.parent);
    expect(firstMissing(d, 'spouse')).toBe('spouse.received.yes');
    expect(firstMissing(setExtraReceived(d, 'no'), 'spouse')).toBeNull();
    d = setExtraReceived(d, 'yes'); expect(firstMissing(d, 'spouse')).toBe('spouse.days.a'); step('spouse.days.c', '1'); expect(firstMissing(d, 'spouse')).toBeNull();
    let r = put(draft(), { 'rel2.firstName': 'Ala', 'rel2.lastName': 'Nowak', 'rel2.pesel': PESEL.parent, 'rel2.days.a': '1' });
    expect(firstMissing(r, 'rel2')).toBe('rel2.caregiverRelation'); r = setExtraText(r, 'rel2.caregiverRelation', 'babcia'); expect(firstMissing(r, 'rel2')).toBe('rel2.caredRelation');
    expect(firstMissing(setExtraText(r, 'rel2.caredRelation', 'wnuk'), 'rel2')).toBeNull();
  });
});
describe('następny wniosek', () => {
  const full = setExtraReceived(put(draft(), { ...SPOUSE, 'spouse.days.a': '2', 'rel1.firstName': 'Ala', 'rel1.days': '3' }), 'yes');
  const s = (o: Partial<State> = {}) => baseState({ applications: [record(full, { id: 'a' })], ...o });
  test('przejmuje tylko tożsamość małżonka', () => { expect(newDraft(s(), 'ola', '2027-02-01').extra).toEqual({ text: SPOUSE, checks: [] }); expect(reuse(s(), 'a', '2027-02-01').extra).toEqual({ text: SPOUSE, checks: [] }); });
  test('krewny tylko, gdy w tym roku brał zasiłek', () => {
    const m = [manual({ who: 'other', personId: null, year: 2027, days: { a: 3, b: 0, c: 0 } })];
    expect(carriedExtra(s({ manual: m }), 'ola', 2027)!.text).toEqual({ ...SPOUSE, 'rel1.firstName': 'Ala' }); expect(carriedExtra(s({ manual: m }), 'ola', 2028)!.text).toEqual(SPOUSE);
  });
  test('zastąpiony wniosek i inne dziecko się nie liczą', () => {
    expect(newDraft(s({ applications: [record(full, { replacedBy: 'x' })] }), 'ola', '2027-02-01')).not.toHaveProperty('extra');
    expect(newDraft(s({ children: [child(), child({ id: 'jan' })] }), 'jan', '2027-02-01')).not.toHaveProperty('extra');
  });
});
test('wniosek bez dziecka nie wywraca reguł ani licznika', () => {
  const s = baseState({ children: [] }), d = { ...newDraft(s, '', '2027-01-07'), periods: [{ from: '2027-01-07', to: '2027-01-08', zla: '' }] }, answers = buildAnswers(s, d);
  expect(validate({ state: s, draft: d, answers, today: d.date, replacesId: null }).map((w) => w.code)).toContain('child-missing');
  expect(() => limitCheck(s, d)).not.toThrow();
  const saved = { ...s, applications: [record(d, { childBirthDate: null, childName: '' })] };
  expect(usage(saved, 2027).all.total).toBe(0);
});
