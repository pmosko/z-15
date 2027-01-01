import { globSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { ENTRIES, loadHelp } from '../../src/help';
import { search } from '../../src/help/search';

const words = await loadHelp('pl'), find = (q: string) => search(q, ENTRIES, words);
const FIRST: [string, string][] = [
  ['przedszkole', 'zamkniete-przedszkole'], ['zamknięty żłobek', 'zamkniete-przedszkole'], ['strajk w przedszkolu', 'zamkniete-przedszkole'], ['szkoła zamknięta 9 lat', 'zdrowe-starsze'], ['nastolatek', 'chory-nastolatek'], ['chory 15 lat', 'chory-nastolatek'],
  ['niepełnosprawne dziecko', 'orzeczenie'], ['orzeczenie', 'orzeczenie'], ['niania chora', 'chory-opiekun'], ['żona w szpitalu', 'chory-opiekun'], ['urodziny', 'urodziny'], ['ile dni', 'limit-rodziny'], ['chora mama', 'inny-czlonek'], ['opieka nad żoną', 'inny-czlonek'], ['dorosłe dziecko', 'inny-czlonek'], ['macocha', 'pasierb'], ['noworodek w szpitalu', 'pelny-druk'], ['ile dostanę pieniędzy', 'ile-wynosi'], ['ile procent', 'ile-wynosi'], ['wysokość zasiłku', 'ile-wynosi'], ['limit dni w roku', 'limit-rodziny'], ['weekend', 'weekendy'], ['czy sobota się liczy', 'weekendy'],
  ['bliźniaki', 'dwoje-dzieci'], ['przekroczony limit', 'ponad-limit'], ['nowy rok', 'przelom-roku'], ['babcia w domu', 'domownik'], ['nocna zmiana', 'domownik'], ['po rozwodzie', 'rodzice-osobno'], ['ojciec nieznany', 'nieznany-rodzic'], ['ojczym', 'pasierb'], ['zmiana pracodawcy', 'zmiana-pracodawcy'], ['dwa etaty', 'dwoch-pracodawcow'],
  ['numer zwolnienia', 'numer-zwolnienia'], ['załączniki', 'zalaczniki'], ['termin', 'termin'], ['mobywatel', 'jak-podpisac'], ['z-15a', 'dawny-druk'],
];
const NEAR: [string, string][] = [['L4', 'drukowac-zwolnienie'], ['gdzie wysłać', 'komu-oddac'], ['do kiedy złożyć', 'termin'], ['pomyłka w peselu', 'poprawka'], ['dziecko wyzdrowiało', 'wyzdrowialo'], ['kod qr', 'na-telefon'], ['prywatność', 'gdzie-dane'], ['noworodek', 'pelny-druk'], ['mąż też bierze opiekę', 'oboje-rodzice'], ['wniosek przed końcem opieki', 'przed-koncem']];
test.each(FIRST)('„%s” → %s', (q, id) => { expect(find(q)[0]).toBe(id); });
test.each(NEAR)('„%s” ma w pierwszej trójce %s', (q, id) => { expect(find(q).slice(0, 3)).toContain(id); });
test('bez polskich znaków, z odmianą i literówką', () => {
  expect(find('zamkniete przedszkola')[0]).toBe('zamkniete-przedszkole'); expect(find('ZAMKNIĘTE PRZEDSZKOLE')[0]).toBe('zamkniete-przedszkole'); expect(find('przeczkole')[0]).toBe('zamkniete-przedszkole'); expect(find('pracodawacy')).not.toEqual([]);
});
test('brak wyniku zamiast zgadywania', () => { for (const q of ['', '  ', 'a do i', '<>&', 'rower', 'kredyt hipoteczny', 'jest się']) expect(find(q), q).toEqual([]); });
test('ten sam wynik za każdym razem', () => { expect(find('zwolnienie dziecko')).toEqual(find('zwolnienie dziecko')); });
test('bez (?<=…): w Safari przed 16.4 takie wyrażenie zatrzymuje całą stronę', () => { for (const f of globSync('src/**/*.ts')) expect(/\(\?<[=!]/.test(readFileSync(f, 'utf8')), f).toBe(false); });

test.each([['F-07', 'nie żyje ojciec', 'nieznany-rodzic', /zmarłego rodzica.*Zapytaj kadry albo ZUS/], ['W-17', 'noworodek w szpitalu 56 dni', 'pelny-druk', /pustego druku ZUS/]] as const)('%s pomoc mówi, czego strona nie rozstrzygnie', (_, q, id, text) => { expect(words[id]!.a).toMatch(text); expect(JSON.stringify(find(q))).toContain(`"${id}"`); });
