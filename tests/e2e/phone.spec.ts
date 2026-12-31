import { expect, test } from '@playwright/test';
import { GROUPS } from '../../src/ui/groups';
import { baseState } from '../helpers/state';
import { create, dialog, done, field, open, stored, toForm } from './helpers';

test.beforeEach(({}, info) => { test.skip(!info.project.name.endsWith('telefon'), 'tylko telefon'); });
test('H-26 pod stroną jest lista wszystkich części z dużymi przyciskami', async ({ page }) => {
  await open(page, baseState()); await toForm(page, '2027-01-07'); const parts = page.locator('.parts button'); await expect(parts).toHaveCount(GROUPS.length);
  for (const b of await parts.all()) expect((await b.boundingBox())!.height).toBeGreaterThan(43.5);
  await parts.filter({ hasText: 'Adres i telefon' }).click(); const box = (await dialog(page).boundingBox())!; expect(Math.round(box.y + box.height)).toBe(844); expect(Math.round(box.width)).toBe(390);
  await dialog(page).getByLabel('Telefon', { exact: true }).fill('600700800'); await done(page); expect((await stored(page)).applicant.phone).toBe('600700800');
});
test('dotknięcie obok pola otwiera najbliższą część', async ({ page }) => {
  await open(page, baseState()); await toForm(page, '2027-01-07'); await page.getByRole('button', { name: 'Strona 1', exact: true }).click(); const f = (await field(page, 'me.city').boundingBox())!;
  await page.locator('.sheet').scrollIntoViewIfNeeded(); const now = (await field(page, 'me.city').boundingBox())!; expect(f.width).toBeGreaterThan(0); await page.touchscreen.tap(now.x - 25, now.y + now.height / 2); await expect(dialog(page).getByRole('heading', { name: 'Adres i telefon' })).toBeVisible(); await expect(dialog(page).getByLabel('Miejscowość')).toBeFocused();
});
test('Powiększ: strona dwa razy szersza, przewija się tylko ramka', async ({ page }) => {
  await open(page, baseState()); await toForm(page, '2027-01-07'); const w = async () => (await page.locator('.sheet').boundingBox())!.width, before = await w(); await page.getByRole('button', { name: 'Powiększ' }).click(); expect((await w()) / before).toBeCloseTo(2, 1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true); expect(await page.locator('.frame').evaluate((e) => e.scrollWidth > e.clientWidth)).toBe(true); await page.getByRole('button', { name: 'Pomniejsz' }).click(); expect(await w()).toBeCloseTo(before, 0); await create(page);
});
test('menu mieści się w jednej linii', async ({ page }) => {
  await open(page, baseState()); await expect(page.getByRole('link', { name: 'Ustawienia' })).toBeVisible(); const tops = await page.getByRole('navigation', { name: 'Główna' }).getByRole('link').evaluateAll((l) => l.map((x) => Math.round(x.getBoundingClientRect().top))); expect(new Set(tops).size).toBe(1); await expect(page.getByRole('link', { name: 'Ustawienia' })).toBeVisible();
});
test('cele dotyku mają co najmniej 44 px', async ({ page }) => {
  await open(page, baseState()); const small = () => page.locator('header a, header button, main .btn, main .tile, main .option, main summary, .todo button, .said button, .pages button').evaluateAll((l) => l.filter((x) => { const r = x.getBoundingClientRect(); return r.height > 0 && r.height < 43.5; }).map((x) => x.textContent));
  expect(await small()).toEqual([]); await toForm(page, '2027-01-07'); expect(await small()).toEqual([]);
  for (const h of ['#/dni', '#/dane/ty', '#/dane/kopia', '#/pomoc']) { await page.evaluate((x) => { location.hash = x; }, h); await expect(page.locator('h1')).toBeVisible(); expect(await small(), h).toEqual([]); }
});
