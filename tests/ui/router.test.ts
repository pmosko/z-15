import { expect, test } from 'vitest';
import { hashOf, parseRoute, SECTIONS, type Route } from '../../src/ui/router';
const all: Route[] = [{ page: 'home' }, { page: 'sign' }, { page: 'care' }, { page: 'help' }, { page: 'settings' }, ...([1, 2, 3, 4, 5] as const).map((step) => ({ page: 'step', step }) as const), ...SECTIONS.map((section) => ({ page: 'data', section }) as const)];
test('lista dopisanych dni ma własny adres', () => { expect(hashOf({ page: 'care', manual: true })).toBe('#/dni/dopisane'); expect(parseRoute('#/dni/dopisane')).toEqual({ page: 'care', manual: true }); });
test('adres tam i z powrotem', () => { for (const r of all) expect(parseRoute(hashOf(r))).toEqual(r); });
test('adresy z projektu', () => expect(all.map(hashOf)).toEqual(['#/', '#/podpis', '#/dni', '#/pomoc', '#/ustawienia', '#/wniosek/1', '#/wniosek/2', '#/wniosek/3', '#/wniosek/4', '#/wniosek/5', '#/dane/ty', '#/dane/dzieci', '#/dane/pracodawca', '#/dane/osoby', '#/dane/kopia']));
test('dawny adres wyglądu', () => expect(parseRoute('#/dane/wyglad')).toEqual({ page: 'settings' }));
test('nieznany adres otwiera start', () => { for (const h of ['', '#', '#/x', '#/wniosek/9', '#/dane/zle', '#/dane/constructor']) expect(parseRoute(h), h).toEqual({ page: 'home' }); });
test('H-43 adres pytania w pomocy', () => {
  expect(parseRoute('#/pomoc/zamkniete-przedszkole')).toEqual({ page: 'help', entry: 'zamkniete-przedszkole' }); expect(hashOf({ page: 'help', entry: 'zamkniete-przedszkole' })).toBe('#/pomoc/zamkniete-przedszkole');
  for (const bad of ['#/pomoc/', '#/pomoc/<b>', '#/pomoc/A1']) expect(parseRoute(bad)).toEqual({ page: 'help' });
});
