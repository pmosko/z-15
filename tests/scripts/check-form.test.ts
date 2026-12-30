import { readFileSync } from 'node:fs';
import { PDFDocument } from 'pdf-lib';
import { describe, expect, test } from 'vitest';
import { decide, diffFields, findFormLink } from '../../scripts/check-form.mjs';
const pdf = new Uint8Array(readFileSync('src/assets/z15.pdf'));
describe('H-15 pilnowanie druku', () => {
  test('ten sam plik: bez różnic', async () => expect(await diffFields(pdf, pdf)).toEqual({ added: [], removed: [], changed: [] }));
  test('usunięte i zmienione pole są wymienione', async () => {
    const d = await PDFDocument.load(pdf), f = d.getForm(); f.deleteXFA();
    f.getTextField('topmostSubform[0].Page1[0].Imie[0]').setMaxLength(5); f.getTextField('topmostSubform[0].Page1[0].Ulica[0]').acroField.setPartialName('Adres[0]');
    expect(await diffFields(pdf, await d.save())).toEqual({ added: ['topmostSubform[0].Page1[0].Adres[0]'], removed: ['topmostSubform[0].Page1[0].Ulica[0]'], changed: ['topmostSubform[0].Page1[0].Imie[0]'] });
  });
  test('link do druku „do wypełnienia” w stronie ZUS', () => {
    const html = '<a href="/documents/1/Z-15_pobierz+i+wydrukuj.pdf/a?t=1">x</a><a href="/documents/1/Z-15_do+wype%C5%82niena+i+wydruku.pdf/b?t=2&amp;x=1">y</a>';
    expect(findFormLink(html)).toBe('https://www.zus.pl/documents/1/Z-15_do+wype%C5%82niena+i+wydruku.pdf/b?t=2&x=1'); expect(findFormLink('<html></html>')).toBeNull();
  });
  test('decyzja: zgodny odświeża datę najwyżej raz w miesiącu, inny zgłasza', () => {
    const t = { sha256: 'a', lastCheckedAt: '2027-01-04' };
    expect(decide(t, 'a', '2027-01-11')).toEqual({ status: 'same', touch: false }); expect(decide(t, 'a', '2027-02-08')).toEqual({ status: 'same', touch: true }); expect(decide(t, 'b', '2027-01-11')).toEqual({ status: 'changed', touch: false });
  });
});
