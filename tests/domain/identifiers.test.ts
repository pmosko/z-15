import { describe, expect, test } from 'vitest';
import * as I from '../../src/domain/identifiers';
import { breakLast, makeNip, makeNrb, makePesel, makeRegon14, makeRegon9 } from '../helpers/ids';
describe('sumy kontrolne', () => {
  const cases: [string, (s: string) => boolean, string][] = [
    ['PESEL', I.isValidPesel, makePesel('1990-05-17')], ['NIP', I.isValidNip, makeNip('123456785')],
    ['REGON 9', I.isValidRegon, makeRegon9('12345678')], ['REGON 14', I.isValidRegon, makeRegon14(makeRegon9('12345678') + '1234')],
    ['konto', I.isValidNrb, makeNrb('101000000000123456789012')],
  ];
  test.each(cases)('%s: poprawny przechodzi, zmieniona cyfra nie', (_n, f, v) => {
    expect(f(v)).toBe(true); expect(f(breakLast(v))).toBe(false); expect(f('')).toBe(false); expect(f(v + '1')).toBe(false);
  });
  test('REGON 14 z błędnym rdzeniem nie przechodzi', () => expect(I.isValidRegon(makeRegon14(breakLast(makeRegon9('12345678')) + '1234'))).toBe(false));
  test('same zera i niemożliwa data to nie PESEL', () => { expect(I.isValidPesel('00000000000')).toBe(false); });
});
test('A-13 wklejone spacje, twarde spacje i myślniki znikają', () => expect(I.digits('PL 61\u00A01090\u20131014')).toBe('6110901014'));
test('A-14 rachunek składkowy ZUS', () => { expect(I.isZusContributionAccount('12600000020260123456789012')).toBe(true); expect(I.isZusContributionAccount(makeNrb('101000000000123456789012'))).toBe(false); });
test('A-22 data z PESEL we wszystkich stuleciach', () => {
  for (const d of ['1999-12-31', '2002-07-08', '2021-04-28', '1899-01-02']) expect(I.birthDateFromPesel(makePesel(d))).toBe(d);
  expect(I.birthDateFromPesel('99999999999')).toBeNull();
});
test('data urodzenia: PESEL ma pierwszeństwo przed wpisaną', () => {
  expect(I.birthDateOf({ pesel: makePesel('2020-01-02'), birthDate: '2019-01-01', document: '' })).toBe('2020-01-02');
  expect(I.birthDateOf({ pesel: '', birthDate: '2019-01-01', document: '' })).toBe('2019-01-01');
  expect(I.birthDateOf({ pesel: '', birthDate: '', document: '' })).toBeNull();
});
