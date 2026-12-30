import fontkit from '@pdf-lib/fontkit';
import { readFileSync } from 'node:fs';
import { PDFDocument, type PDFFont } from 'pdf-lib';
import { beforeAll, expect, test } from 'vitest';
import { fit, supported } from '../../src/pdf/fit';
let font: PDFFont;
beforeAll(async () => { const d = await PDFDocument.create(); d.registerFontkit(fontkit); font = await d.embedFont(readFileSync('src/assets/LiberationSans-Regular.ttf')); });
const line = { width: 300, height: 17 };
test('krótki tekst bez zmian', () => expect(fit('FIRMA', font, line, 10, false)).toEqual({ text: 'FIRMA', size: 10, dropped: '' }));
test('A-20 długi tekst najpierw się zmniejsza', () => {
  const r = fit('BARDZO DŁUGA NAZWA PŁATNIKA SKŁADEK SPÓŁKA AKCYJNA', font, line, 10, false);
  expect(r.dropped).toBe(''); expect(r.size).toBeLessThan(10); expect(font.widthOfTextAtSize(r.text, r.size)).toBeLessThanOrEqual(300);
});
test('A-20 za długi traci całe słowa i mówi które', () => {
  const words = 'SŁOWO '.repeat(40).trim(), r = fit(words, font, line, 10, false);
  expect(r.size).toBe(6); expect(r.dropped).toMatch(/^SŁOWO/); expect(`${r.text} ${r.dropped}`).toBe(words);
});
test('B-10 okresy w dwóch wierszach', () => {
  const t = Array.from({ length: 30 }, (_, i) => `${String(i + 1).padStart(2, '0')}.01.2027;`).join(' ');
  const r = fit(t, font, { width: 507, height: 30 }, 9, true);
  expect(r.text).toContain('\n'); expect(r.text.replaceAll('\n', ' ') + (r.dropped ? ` ${r.dropped}` : '')).toBe(t);
});
test('jedno słowo bez spacji nie zawiesza', () => expect(fit('X'.repeat(500), font, line, 10, false).text.length).toBeGreaterThan(0));
test('znaki spoza czcionki są wykrywane', () => { expect(supported('Ł', font)).toBe(true); expect(supported('漢', font)).toBe(false); });
