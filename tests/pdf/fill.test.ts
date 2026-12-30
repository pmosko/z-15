import { readFileSync } from 'node:fs';
import { PDFDocument, PDFName } from 'pdf-lib';
import { beforeAll, describe, expect, test } from 'vitest';
import { buildAnswers } from '../../src/domain/answers';
import type { Draft, FormAnswers, State } from '../../src/domain/types';
import { FIELD, FIELDS } from '../../src/pdf/fields';
import { fillForm } from '../../src/pdf/fill';
import { fileName } from '../../src/pdf/fill-name';
import { marks, readPdf, type Piece } from '../helpers/readPdf';
import { baseState, child, draft, manual } from '../helpers/state';
const template = new Uint8Array(readFileSync('src/assets/z15.pdf')), font = new Uint8Array(readFileSync('src/assets/LiberationSans-Regular.ttf'));
const fill = (a: FormAnswers) => fillForm(template, font, a);
const run = async (s: Partial<State> = {}, d: Partial<Draft> = {}) => { const r = await fill(buildAnswers(baseState(s), draft({ shared: null, payerChange: null, ...d }))); return { ...r, ...(await readPdf(r.pdf)) }; };
/** Tekst wpisany w ramkę pola: to, co leży w jej prostokącie, bez napisów z pustego druku. */
let blank: Set<string>;
const id = (p: Piece) => `${p.page}|${p.text}|${Math.round(p.x)}|${Math.round(p.y)}`;
const inField = (pieces: Piece[], key: string) => {
  const f = FIELD.get(key)!, [x0, y0, x1, y1] = f.rect as [number, number, number, number], extra = /days/.test(key) && f.maxLength === 2 ? 40 : 1;
  return pieces.filter((p) => !blank.has(id(p)) && p.page === f.page && p.x >= x0 - 13 && p.x + p.w <= x1 + extra && p.y >= y0 - 1 && p.y <= y1).map((p) => p.text).join('').replaceAll(' ', '');
};
beforeAll(async () => { blank = new Set((await readPdf(template)).pieces.map(id)); });

test('A-25 każde pole tekstowe dostaje swoją wartość i leży ona w swojej ramce', async () => {
  const texts = FIELDS.filter((f) => f.kind === 'text');
  const value = (i: number, max: number | null) => (max ? String(i + 10).padEnd(max, String((i % 7) + 1)).slice(0, max) : `W${i + 100}`);
  const a: FormAnswers = { text: Object.fromEntries(texts.map((f, i) => [f.key, value(i, f.maxLength)])), checks: [] };
  const { pieces } = await readPdf((await fill(a)).pdf);
  for (const f of texts) expect(inField(pieces, f.key), f.key).toBe(a.text[f.key]);
});
test('A-25 każde pole wyboru zaznacza się w swojej ramce i tylko w niej', async () => {
  const boxes = FIELDS.filter((f) => f.kind === 'check');
  expect(boxes).toHaveLength(27);
  const empty = await marks((await fill({ text: {}, checks: [] })).pdf);
  for (const f of boxes) {
    const now = await marks((await fill({ text: {}, checks: [f.key] })).pdf);
    const changed = [...now].filter(([k, n]) => empty.get(k) !== n).map(([k]) => k);
    expect(changed, f.key).toHaveLength(1);
    const [page, x, y] = changed[0]!.split('|').map(Number);
    expect(page, f.key).toBe(f.page); expect(Math.abs(x! - f.rect[0]!), f.key).toBeLessThan(1.1); expect(Math.abs(y! - f.rect[1]!), f.key).toBeLessThan(1.1);
  }
}, 120_000);
test('A-03 nazwisko i stopień pokrewieństwa przy właściwych napisach', async () => {
  const { pieces } = await run();
  for (const [value, label] of [['KOWALSKA', 'Nazwisko'], ['CÓRKA', 'Stopień pokrewieństwa']] as const) {
    const v = pieces.filter((p) => p.page === 2 && p.text === value)[0]!;
    const left = pieces.filter((p) => p.page === 2 && Math.abs(p.y - v.y) < 6 && p.x < v.x && p.text !== value).map((p) => p.text).join(' ');
    expect(left, value).toContain(label);
  }
});
test('A-02 polskie znaki czytelne w PDF', async () => expect((await run({}, { notes: 'ĄĆĘŁŃÓŚŹŻ' })).text).toContain('ĄĆĘŁŃÓŚŹŻ'));
test('A-01 pięć stron, bez formularza, XFA i podpisu uprawnień', async () => {
  const { pdf, pages, warnings } = await run(), d = await PDFDocument.load(pdf), raw = Buffer.from(pdf).toString('latin1');
  expect(pages).toBe(5); expect(warnings).toEqual([]);
  expect(d.catalog.get(PDFName.of('AcroForm'))).toBeUndefined(); expect(d.catalog.get(PDFName.of('Perms'))).toBeUndefined();
  expect(raw).not.toContain('/XFA'); expect(raw).not.toContain('/JavaScript');
});
describe('liczby dni w wierszach', () => {
  test('E-11 E-12 E-24 poprzedni płatnik', async () => {
    const { pieces } = await run({}, { payerChange: 'yes', previousPayerDays: { a: 4, b: 2, c: 13 } });
    expect(['a', 'b', 'c'].map((r) => inField(pieces, `decl.payer.days.${r}`))).toEqual(['4', '2', '13']);
  });
  test('F-21 drugi rodzic a i c', async () => {
    const { pieces } = await run({ manual: [manual({ days: { a: 1, b: 0, c: 2 } })] });
    expect(['a', 'b', 'c'].map((r) => inField(pieces, `parent.days.${r}`))).toEqual(['1', '', '2']);
  });
});
test('A-20 zbyt długa nazwa płatnika daje ostrzeżenie', async () => {
  const { warnings } = await run({ payer: { ...baseState().payer, name: 'SŁOWO '.repeat(60) } });
  expect(warnings.map((w) => w.code)).toEqual(['text-too-long']);
});
test('za długi numer nie wywraca wypełniania', async () => { const r = await fill({ text: { 'me.pesel': '1234567890123' }, checks: [] }); expect(r.warnings[0]!.code).toBe('text-too-long'); });
test.each(['O’Neill', "D'Arc", 'Nguyễn', 'Kowalska-Nowak', '漢字'])('nazwisko %s nie wywraca PDF', async (n) => {
  const r = await run({ children: [child({ lastName: n })] });
  expect(r.pages).toBe(5); if (n === '漢字') expect(r.warnings.map((w) => w.code)).toEqual(['glyph-missing']); else expect(r.warnings).toEqual([]);
});
test('H-18 nazwa pliku', () => { expect(fileName('2027-01-07', 'Łucja')).toBe('20270107_Z-15_LUCJA.pdf'); expect(fileName('2027-01-07', 'Anna Żaneta/x')).toBe('20270107_Z-15_ANNA_ZANETA_X.pdf'); expect(fileName('', '')).toBe('Z-15.pdf'); });
