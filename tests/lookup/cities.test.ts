import { expect, test } from 'vitest';
import { matchCities } from '../../src/lookup/cities';
test('H-28 początek nazwy miasta wystarcza, a miasta na prawach powiatu są pierwsze', () => { expect(matchCities('Biel')).toEqual(['Bielsko-Biała', 'Bielawa', 'Bielsk Podlaski']); expect(matchCities('Wa')[0]).toBe('Warszawa'); });
test.each(['bielsko biala', 'BIELSKO-BIA', ' bielsko  bi'])('bez polskich znaków i łącznika: %s', (q) => expect(matchCities(q)).toEqual(['Bielsko-Biała']));
test('łódź, jedna litera, pełna nazwa i brak miasta', () => { expect(matchCities('lodz')).toEqual(['Łódź']); expect(matchCities('B')).toEqual([]); expect(matchCities('Tychy')).toEqual([]); expect(matchCities('Xyz')).toEqual([]); });
