import { describe, expect, test } from 'vitest';
// @ts-expect-error skrypt bez typów
import { ANCHORS, compare, decode, lookup, nameOf, parse, table, trouble } from '../../scripts/check-banks.mjs';
const row = (bank: string, name: string, code: string) => [bank, name, '', bank, code, 'Oddział'].join('\t');
const base = [row('102', 'Powszechna Kasa Oszczędności Bank Polski Spółka Akcyjna', '10201433'), row('269', 'PKO Bank Hipoteczny Spółka Akcyjna', '10205642'), row('114', 'mBank Spółka Akcyjna', '11402004'), row('8001', 'Bank Spółdzielczy w Otwocku', '80010005'), row('105', 'ING Bank Śląski Spółka Akcyjna', '10500002'), row('124', 'Bank Polska Kasa Opieki Spółka Akcyjna', '12401037')];

test('polskie litery z kodowania CP852', () => expect(decode(new Uint8Array([0x97, 0x6c, 0xa5, 0x73, 0x6b, 0x69, 0xbe]))).toBe('Śląskiż'));
test('nazwy takie, jakich używają ludzie', () => { expect(nameOf('102', 'Powszechna Kasa Oszczędności Bank Polski Spółka Akcyjna')).toBe('PKO Bank Polski'); expect(nameOf('8001', 'Bank Spółdzielczy w Otwocku')).toBe('Bank Spółdzielczy w Otwocku'); expect(nameOf('999', 'Nowy Bank Spółka Akcyjna')).toBe('Nowy Bank'); expect(nameOf('998', 'Obcy Bank Aktiengesellschaft (Spółka Akcyjna) Oddział w Polsce')).toBe('Obcy Bank Aktiengesellschaft Oddział w Polsce'); });
test('najkrótsze początki i wyjątki w środku numeru', () => {
  const t = table(parse(base.join('\r\n'))); expect(lookup(t, '10201433')).toBe('PKO Bank Polski'); expect(lookup(t, '10205642')).toBe('PKO Bank Hipoteczny'); expect(lookup(t, '11402004')).toBe('mBank'); expect(lookup(t, '99999999')).toBeNull();
  expect(t.find(([n]: [string]) => n === 'mBank')).toEqual(['mBank', '114']);
});
describe('zanim lista się podmieni', () => {
  const many = Array.from({ length: 2500 }, (_, i) => ({ code: String(80000000 + i), name: `Bank ${i % 50}` })), good = [...parse(base.join('\n')), ...many];
  test('dobra lista przechodzi', () => { expect(ANCHORS.length).toBeGreaterThan(3); expect(trouble(good, table(good))).toBeNull(); });
  test('urwany plik', () => expect(trouble(parse(base.join('\n')), [])).toMatch(/tylko 6/));
  test('strona błędu zamiast pliku', () => expect(trouble(parse('<html><body>Serwis niedostępny</body></html>'), [])).toMatch(/tylko 0/));
  test('zamienione kolumny lub kodowanie', () => expect(trouble(good.map((r) => (r.code === '11402004' ? { ...r, name: 'Inny' } : r)), [])).toMatch(/mBank/));
  test('podejrzanie dużo zmian naraz', () => expect(trouble(good, table(good.map((r) => (r.name.startsWith('Bank ') && r.code > '8' ? { ...r, name: 'X' } : r))))).toMatch(/zmienia nazwę/));
  test('dziwne znaki w nazwie', () => expect(trouble([...good, { code: '90000001', name: '<b>Bank</b>' }], table(good))).toMatch(/znak/));
});
test('raport mówi, co przybyło i co się zmieniło', () => expect(compare([['mBank', '114'], ['Stary', '200']], [['mBank', '114'], ['Nowy', '200'], ['Świeży', '201']])).toEqual(['200: Stary → Nowy', '201: nowy, Świeży']));
