import { afterEach, describe, expect, test } from 'vitest';
import en from '../../src/i18n/en';
import uk from '../../src/i18n/uk';
import { days, pickLanguage, tr, useWords, years } from '../../src/i18n';
import { allTexts, textsIn } from '../../scripts/texts.mjs';

const texts = allTexts() as string[], holes = (s: string) => [...s.matchAll(/\{\d+\}/g)].map((m) => m[0]).sort();
afterEach(() => useWords('pl', {}));
describe.each([['en', en], ['uk', uk]] as const)('H-38 %s', (_, words) => {
  test('każdy tekst ma tłumaczenie i nic nie zostało po usuniętych', () => { expect(texts.filter((t) => !words[t]?.trim())).toEqual([]); expect(Object.keys(words).filter((k) => !texts.includes(k))).toEqual([]); });
  test('te same wstawki i odstępy na brzegach', () => { for (const t of texts) { expect(holes(words[t]!), t).toEqual(holes(t)); expect([/^\s/.test(words[t]!), /\s$/.test(words[t]!)], t).toEqual([/^\s/.test(t), /\s$/.test(t)]); } });
});
test('ukraiński bez pomieszanych alfabetów w jednym słowie', () => { for (const [k, v] of Object.entries(uk)) expect(v, k).not.toMatch(/\p{Script=Cyrillic}[a-złś]|[a-złś]\p{Script=Cyrillic}/u); });
test('wyciąganie tekstów', () => { expect(textsIn("tr('a \\'b\\'') + tr`x ${f(`y ${1}`)} z ${2}` + str('nie')")).toEqual(["a 'b'", 'x {0} z {1}']); expect(texts.length).toBeGreaterThan(500); });
test('wstawianie i brak tłumaczenia', () => { useWords('en', { 'Krok {0} z {1}': 'Of {1}, step {0}' }); expect(tr`Krok ${1} z ${4}`).toBe('Of 4, step 1'); expect(tr('Bez tłumaczenia {0}')).toBe('Bez tłumaczenia {0}'); expect(tr`${'{1}'} i ${'b'}`).toBe('{1} i b'); });
test('odmiana dni i lat', () => {
  expect([1, 2, 5, 22].map(days)).toEqual(['1 dzień', '2 dni', '5 dni', '22 dni']); expect([1, 2, 5, 12, 22].map(years)).toEqual(['1 rok', '2 lata', '5 lat', '12 lat', '22 lata']);
  useWords('uk', {}); expect([1, 2, 5, 21].map(days)).toEqual(['1 день', '2 дні', '5 днів', '21 день']); useWords('en', {}); expect([1, 2].map(years)).toEqual(['1 year', '2 years']);
});
test('wybór języka', () => {
  expect(pickLanguage('uk', ['pl'])).toBe('uk'); expect(pickLanguage('xx', ['en-GB', 'pl-PL'])).toBe('pl'); expect(pickLanguage(null, ['uk-UA', 'en'])).toBe('uk'); expect(pickLanguage(null, ['de-DE'])).toBe('en'); expect(pickLanguage(null, [])).toBe('en');
});
