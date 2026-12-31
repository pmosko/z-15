import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { buildAnswers } from '../../src/domain/answers';
import { setExtraText } from '../../src/domain/extra';
import { marry, spouseFits, withoutUnknownSpouse } from '../../src/domain/family';
import { ageMessage, sexMismatch } from '../../src/domain/identifiers';
import { fillForm } from '../../src/pdf/fill';
import { FIELD, FIELDS, frameOf } from '../../src/pdf/fields';
import { BANDS } from '../../src/ui/bands';
import { GROUPS } from '../../src/ui/groups';
import { validate } from '../../src/validators/index';
import { makePesel } from '../helpers/ids';
import { readPdf } from '../helpers/readPdf';
import { PESEL, baseState, child, draft } from '../helpers/state';
import type { Draft, State } from '../../src/domain/types';

const codes = (s: State, d: Draft) => validate({ state: s, draft: d, answers: buildAnswers(s, d), today: '2027-01-07', replacesId: null }).map((w) => `${w.code}:${w.field}`);
const id = (pesel: string) => ({ pesel, birthDate: '' as const, document: '' });
const unknown = child({ otherParentId: null, otherParentUnknown: true });

describe('wiek z numeru PESEL', () => {
  test('dorosły zamiast dziecka i dziecko zamiast dorosłego', () => {
    expect(ageMessage('child', '1989-08-19', '2027-01-07')).toMatch(/37 lat/); expect(ageMessage('child', '2021-06-01', '2027-01-07')).toBeNull();
    for (const who of ['me', 'parent', 'spouse', 'rel1'] as const) { expect(ageMessage(who, '2021-06-01', '2027-01-07'), who).toMatch(/5 lat/); expect(ageMessage(who, '1990-06-01', '2027-01-07'), who).toBeNull(); }
    expect(ageMessage('child', '2027-02-01', '2027-01-07')).toMatch(/przyszłości/);
  });
  test('ostrzeżenie we wniosku, przy właściwym polu', () => {
    expect(codes(baseState({ children: [child({ identity: id(makePesel('1989-08-19')) })] }), draft())).toContain('age:child.pesel');
    expect(codes(baseState({ applicant: { ...baseState().applicant, identity: id(makePesel('2015-08-19')) } }), draft())).toContain('age:me.pesel');
    expect(codes(baseState({ applicant: { ...baseState().applicant, spouseId: null } }), setExtraText(draft(), 'spouse.birthDate', '2015-01-01'))).toContain('age:spouse.birthDate');
    expect(codes(baseState(), draft()).filter((c) => c.startsWith('age'))).toEqual([]);
  });
});
test('płeć a pokrewieństwo', () => { expect(sexMismatch('córka', PESEL.ola)).toBeNull(); expect(sexMismatch('syn', PESEL.ola)).toMatch(/dziewczynki/); expect(sexMismatch('wnuk', PESEL.ola)).toBeNull(); });

describe('małżonek i nieznany rodzic', () => {
  test('nieznany rodzic: małżonek przestaje być tym rodzicem', () => {
    const s = withoutUnknownSpouse(baseState({ children: [unknown] })); expect(s.applicant).toMatchObject({ marital: 'married', spouseId: null }); expect(spouseFits(s)).toBe(true);
  });
  test('rodzic innego dziecka zostaje małżonkiem', () => { const s = baseState({ children: [unknown, child({ id: 'jan', otherParentId: 'ewa' })] }); expect(withoutUnknownSpouse(s)).toBe(s); });
  test('małżonek jest rodzicem: „nieznany” znika', () => {
    const s = marry(baseState({ children: [unknown], parents: [], applicant: { ...baseState().applicant, marital: null, spouseId: null } }), null, 'nowa', 'ola');
    expect(s.children[0]).toMatchObject({ otherParentUnknown: false, otherParentId: 'nowa' }); expect(s.parents).toHaveLength(1); expect(s.applicant.spouseId).toBe('nowa');
  });
  test('wybór rodzica innego dziecka nie rusza tego dziecka', () => { const s = marry(baseState({ children: [unknown, child({ id: 'jan', otherParentId: 'ewa' })] }), 'ewa', 'x', 'ola'); expect(s.children[0]!.otherParentUnknown).toBe(true); });
});

describe('liczba dni', () => {
  test('limit wiersza ostrzega, ale liczba trafia na druk', () => {
    const d = draft({ parentReceived: 'yes', parentDays: { a: 61, b: 15, c: 30 } }), a = buildAnswers(baseState(), d);
    expect(codes(baseState(), d).filter((c) => c.startsWith('days-limit'))).toEqual(['days-limit:parent.days.a', 'days-limit:parent.days.b']); expect(a.text['parent.days.b']).toBe('15');
  });
  test('tekst zamiast liczby nie stawia krzyżyka', () => expect(buildAnswers(baseState(), setExtraText(draft(), 'rel2.days.a', 'ss')).checks).not.toContain('rel2.row.a'));
});

describe('miejscowość przy podpisie', () => {
  test('podpowiedziana z adresu, zmieniona albo wyczyszczona', () => {
    const put = (o: Partial<Draft>) => buildAnswers(baseState(), draft(o)).text['date.place'], city = baseState().applicant.address.city.toLocaleUpperCase('pl');
    expect(put({})).toBe(city); expect(put({ place: 'Żory' })).toBe('ŻORY'); expect(put({ place: '' })).toBeUndefined();
  });
  test('stoi na linii podpisu, z polskimi znakami', async () => {
    const { pdf } = await fillForm(new Uint8Array(readFileSync('src/assets/z15.pdf')), new Uint8Array(readFileSync('src/assets/LiberationSans-Regular.ttf')), { text: { 'date.place': 'ŚWIĘTOCHŁOWICE' }, checks: [] });
    const p = (await readPdf(pdf)).pieces.find((x) => x.text === 'ŚWIĘTOCHŁOWICE')!, [x0, y0, x1, y1] = FIELD.get('date.place')!.rect as [number, number, number, number];
    expect(p.page).toBe(5); expect(p.x).toBeGreaterThanOrEqual(x0); expect(p.x + p.w).toBeLessThanOrEqual(x1); expect(p.y).toBeGreaterThan(145.2); expect(p.y).toBeLessThan(y1); expect(y0).toBeGreaterThan(145);
  });
});
test('zaznaczenie części druku obejmuje jej pola i zostawia odstęp od napisów', async () => {
  const { pieces } = await readPdf(new Uint8Array(readFileSync('src/assets/z15.pdf')));
  for (const g of GROUPS) {
    const [low, high] = BANDS[g.id], own = FIELDS.filter((f) => g.keys.includes(f.key));
    for (const f of own) { expect(f.rect[1]!, f.key).toBeGreaterThan(low); expect(f.rect[3]!, f.key).toBeLessThan(high); }
    for (const p of pieces.filter((x) => x.page === g.page && x.h > 0)) for (const y of [low, high]) expect(y > p.y - p.h * 0.22 - 2 && y < p.y + p.h * 0.78 + 2, `${g.id} ${y}: ${p.text}`).toBe(false);
    for (const o of GROUPS.filter((x) => x.page === g.page && x !== g)) expect(BANDS[o.id][0] >= high || BANDS[o.id][1] <= low, `${g.id}/${o.id}`).toBe(true);
  }
});
test('ramki z druku obejmują środki swoich pól i nie nachodzą na siebie', () => {
  for (const f of FIELDS) {
    const [x0, y0, x1, y1] = frameOf(f), x = (f.rect[0]! + f.rect[2]!) / 2, y = (f.rect[1]! + f.rect[3]!) / 2; expect(x > x0 && x < x1 && y > y0 && y < y1, f.key).toBe(true);
    if (f.maxLength === 2) expect(x1 - x0, f.key).toBeCloseTo(53.3, 0);
    for (const g of FIELDS.filter((o) => o.page === f.page && o !== f)) { const [a0, b0, a1, b1] = frameOf(g); expect(a1 <= x0 + 0.5 || a0 >= x1 - 0.5 || b1 <= y0 + 0.5 || b0 >= y1 - 0.5, `${f.key}/${g.key}`).toBe(true); }
  }
});
