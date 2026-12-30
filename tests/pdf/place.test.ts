import fontkit from '@pdf-lib/fontkit';
import { readFileSync } from 'node:fs';
import { PDFDocument, type PDFFont } from 'pdf-lib';
import { beforeAll, expect, test } from 'vitest';
import type { FormAnswers } from '../../src/domain/types';
import { fillForm } from '../../src/pdf/fill';
import { placeAnswers } from '../../src/pdf/place';
import { readPdf } from '../helpers/readPdf';
const template = new Uint8Array(readFileSync('src/assets/z15.pdf')), bytes = new Uint8Array(readFileSync('src/assets/LiberationSans-Regular.ttf'));
let font: PDFFont;
beforeAll(async () => { const d = await PDFDocument.create(); d.registerFontkit(fontkit); font = await d.embedFont(bytes); });
const bare = (s: string) => s.replace(/\s/g, '');

test('podgląd i PDF mają ten sam tekst i te same ostrzeżenia', async () => {
  const a: FormAnswers = { text: { 'payer.name': 'BARDZO DŁUGA NAZWA '.repeat(12), 'me.lastName': 'NGUYỄN語', 'me.pesel': '1234567890123' }, checks: [] };
  const { placed, warnings } = placeAnswers(font, a), r = await fillForm(template, bytes, a), text = bare((await readPdf(r.pdf)).text);
  expect(warnings).toEqual(r.warnings); expect(warnings.map((w) => w.code)).toEqual(expect.arrayContaining(['glyph-missing', 'text-too-long']));
  expect(placed).toHaveLength(3);
  for (const p of placed) expect(text, p.key).toContain(bare(p.text));
});
test('PESEL dłuższy niż pole', () => {
  const r = placeAnswers(font, { text: { 'me.pesel': '1234567890123' }, checks: [] });
  expect(r.placed[0]).toEqual({ key: 'me.pesel', text: '12345678901', size: 10 }); expect(r.warnings[0]!.code).toBe('text-too-long');
});
test('nieznany klucz', () => expect(() => placeAnswers(font, { text: { x: 'a' }, checks: [] })).toThrow('Nieznane pole druku: x'));
