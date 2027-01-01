import { expect, test } from '@playwright/test';
import { baseState, record } from '../helpers/state';
import { at, dialog, first, menu, next, skipDays, open, toForm } from './helpers';

const ROUTES = ['#/', '#/wniosek/1', '#/dni', '#/dane/ty', '#/dane/dzieci', '#/dane/pracodawca', '#/dane/kopia', '#/ustawienia', '#/pomoc'];
test('Wstecz wraca do poprzedniego ekranu, a fokus idzie na nagłówek', async ({ page }) => {
  await open(page, baseState()); await menu(page, 'Dane'); await expect(page.getByRole('heading', { level: 1, name: 'Ty' })).toBeFocused(); await expect(page).toHaveTitle('Ty · Z-15 w minutę');
  await menu(page, 'Pomoc'); await page.goBack(); await expect(page.getByRole('heading', { level: 1, name: 'Ty' })).toBeVisible();
});
test('nieznany adres i kroki bez wniosku otwierają start', async ({ page }) => {
  await open(page, baseState());
  for (const h of ['#/wniosek/2', '#/wniosek/5', '#/podpis', '#/cokolwiek']) { await page.evaluate((x) => { location.hash = x; }, h); await expect(page.getByRole('heading', { name: 'Na kogo składasz wniosek?' })).toBeVisible(); }
});
test('H-24 motyw zapamiętany i ustawiony przed pierwszym rysowaniem', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' }); await open(page, baseState());
  const now = page.locator('header .theme'); await expect(now).toHaveCount(1); await expect(now).toHaveAttribute('data-now', 'system'); await now.click(); await expect(now).toHaveAttribute('aria-label', /^Motyw: ciemny/); await now.click(); await expect(now).toHaveAttribute('data-now', 'light'); await now.click(); await expect(now).toHaveAttribute('data-now', 'system'); await now.click(); await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.addInitScript(() => { new MutationObserver((_m, o) => { if (document.querySelector('#app > *')) { (window as unknown as { early: string }).early = document.documentElement.dataset.theme ?? 'brak'; o.disconnect(); } }).observe(document, { childList: true, subtree: true }); });
  await page.reload(); await expect(now).toHaveAttribute('data-now', 'dark');
  expect(await page.evaluate(() => (window as unknown as { early: string }).early)).toBe('dark');
  await expect(page.locator('head > script[src$="motyw.js"]')).toHaveCount(1);
  await at(page, '#/ustawienia'); await page.getByRole('radio', { name: 'Jak w systemie' }).check(); await expect(page.locator('html')).not.toHaveAttribute('data-theme'); await expect(now).toHaveAttribute('data-now', 'system');
  expect(await page.evaluate(() => localStorage.getItem('z15.theme'))).toBeNull();
});
test('font jest z naszej strony', async ({ page }) => { await open(page, baseState()); await expect.poll(() => page.evaluate(() => [...document.fonts].some((f) => f.family.includes('Figtree') && f.status === 'loaded'))).toBe(true); });
test('320 px: nic nie wystaje na żadnym ekranie', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 }); await open(page, baseState({ applications: [record({})] }));
  const fits = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  for (const h of ROUTES) { await page.evaluate((x) => { location.hash = x; }, h); await expect(page.locator('h1')).toBeVisible(); expect(await fits(), h).toBeLessThanOrEqual(0); }
  await at(page, '#/'); await toForm(page, '2027-01-08'); expect(await fits(), 'druk').toBeLessThanOrEqual(0);
});
test('320 px: pierwsza wizyta i kroki', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 }); await open(page);
  for (let i = 0; i < 13; i++) { expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `pytanie ${i + 1}`).toBeLessThanOrEqual(0); if (i < 12) await (i ? next : skipDays)(page); }
});
test('zmiana adresu zamyka okienko', async ({ page }) => {
  await open(page, baseState()); await toForm(page, '2027-01-07'); await page.locator('.side [data-group=household]').click(); await expect(dialog(page)).toBeVisible();
  await page.goBack(); await expect(dialog(page)).toHaveCount(0); await expect(first(page)).toHaveValue('2027-01-07');
});
