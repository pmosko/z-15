import { expect, test } from 'vitest';
import { hashOf, ORDER, parseRoute, SECTIONS, type Route } from '../../src/ui/router';
const all: Route[] = [{ page: 'home' }, { page: 'sign' }, { page: 'care' }, { page: 'help' }, { page: 'settings' }, ...ORDER.map((step) => ({ page: 'step', step }) as const), ...SECTIONS.map((section) => ({ page: 'data', section }) as const)];
test('lista dopisanych dni ma własny adres', () => { expect(hashOf({ page: 'care', manual: true })).toBe('#/dni/dopisane'); expect(parseRoute('#/dni/dopisane')).toEqual({ page: 'care', manual: true }); });
test('adres tam i z powrotem', () => { for (const r of all) expect(parseRoute(hashOf(r))).toEqual(r); });
test('adresy z projektu', () => expect(all.map(hashOf)).toEqual(['#/', '#/podpis', '#/dni', '#/pomoc', '#/ustawienia', ...ORDER.map((q) => `#/wniosek/${q}`), '#/dane/ty', '#/dane/dzieci', '#/dane/pracodawca', '#/dane/osoby', '#/dane/kopia']));
test('dawny adres wyglądu', () => expect(parseRoute('#/dane/wyglad')).toEqual({ page: 'settings' }));
test('nieznany adres otwiera start', () => { for (const h of ['', '#', '#/x', '#/wniosek/9', '#/dane/zle', '#/dane/constructor']) expect(parseRoute(h), h).toEqual({ page: 'home' }); });
test('H-43 adres pytania w pomocy', () => {
  expect(parseRoute('#/pomoc/zamkniete-przedszkole')).toEqual({ page: 'help', entry: 'zamkniete-przedszkole' }); expect(hashOf({ page: 'help', entry: 'zamkniete-przedszkole' })).toBe('#/pomoc/zamkniete-przedszkole');
  for (const bad of ['#/pomoc/', '#/pomoc/<b>', '#/pomoc/A1']) expect(parseRoute(bad)).toEqual({ page: 'help' });
});
test('H-50 dawne numery kroków', () => { for (const [n, q] of [[1, 'dni'], [2, 'dziecko'], [3, 'ty'], [4, 'pracodawca'], [5, 'druk']]) expect(parseRoute(`#/wniosek/${n}`)).toEqual({ page: 'step', step: q }); });
test('H-50 pytanie o powód z 1.7 jest teraz pierwszym', () => expect(parseRoute('#/wniosek/powod')).toEqual({ page: 'step', step: 'kto' }));
