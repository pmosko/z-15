import { expect, test } from '@playwright/test';
import { baseState } from '../helpers/state';
import { at, create, open, stored, toForm } from './helpers';

test('H-11 żadne zapytanie nie wychodzi poza własny adres i nie niesie danych', async ({ page, context }) => {
  const seen: string[] = [];
  context.on('request', (r) => { seen.push(`${r.method()} ${r.url()} ${r.postData() ?? ''}`); });
  await open(page, baseState()); await toForm(page, '2027-01-07'); for (const n of [1, 3, 4, 5]) await page.getByRole('button', { name: `Strona ${n}`, exact: true }).click(); await create(page);
  for (const h of ['#/dni', '#/dane/ty', '#/dane/dzieci', '#/dane/pracodawca', '#/dane/kopia', '#/ustawienia', '#/pomoc', '#/']) await at(page, h);
  expect(seen.length).toBeGreaterThan(3);
  for (const r of seen) expect(r).toMatch(/^GET (http:\/\/localhost:4173\/z-15\/[\w./-]*|blob:\S+|data:\S+)(\?\S*)? $/);
  expect(await context.cookies()).toEqual([]);
});
test('H-11 polityka strony blokuje obce adresy', async ({ page }) => {
  await open(page, baseState());
  expect(await page.evaluate(() => fetch('http://127.0.0.1:4173/z-15/').then(() => 'przeszło', () => 'zablokowane'))).toBe('zablokowane');
});
test('H-10 po pierwszym otwarciu działa bez internetu', async ({ page, context, browserName }) => {
  test.skip(browserName === 'webkit', 'Playwright nie obsługuje tu trybu offline w WebKit; sprawdzane ręcznie');
  await open(page, baseState());
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await expect.poll(() => page.evaluate(async () => { const n = await caches.keys(); const k = (await Promise.all(n.map(async (c) => (await (await caches.open(c)).keys()).map((r) => r.url)))).flat(); return ['.pdf', '.ttf', '.woff2', '/1-', '/2-', '/3-', '/4-', '/5-', 'fill', 'index.html'].every((x) => k.some((u) => u.includes(x))); }), { timeout: 20_000 }).toBe(true);
  // W Firefoksie przechwytywanie zapytań przez Playwright omija pamięć offline strony.
  await context.unrouteAll(); await context.setOffline(true); await page.reload();
  await toForm(page, '2027-01-07'); expect(await page.locator('.sheet img').evaluate((i) => (i as HTMLImageElement).naturalWidth)).toBeGreaterThan(0); expect((await create(page)).pages).toBe(5);
  expect((await stored(page)).applications).toHaveLength(1);
});
