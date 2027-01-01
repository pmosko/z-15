import { expect, test, type Page } from '@playwright/test';
import { GROUPS } from '../../src/ui/groups';
import { baseState } from '../helpers/state';
import { createButton, dialog, open, pdfFrom, toForm } from './helpers';

test.beforeEach(({ browserName }) => { test.skip(browserName === 'webkit', 'Safari pomija przyciski i linki przy Tab, dopóki użytkownik tego nie włączy'); });
/** Przechodzi klawiszem Tab do elementu, bez myszy. */
async function tabTo(page: Page, name: RegExp) {
  for (let i = 0; i < 80; i++) {
    await page.keyboard.press('Tab');
    if (await page.evaluate((n) => { const e = document.activeElement; return !!e && new RegExp(n).test(e.getAttribute('aria-label') ?? (e as HTMLInputElement).labels?.[0]?.textContent ?? e.textContent ?? ''); }, name.source)) return;
  }
  throw new Error(`Tab nie dochodzi do ${name}`);
}
test('H-25 od pulpitu do PDF samą klawiaturą', async ({ page }) => {
  await open(page, baseState()); await tabTo(page, /^Ola/); await page.keyboard.press('Enter'); await expect(page.getByRole('heading', { name: 'Za które dni chcesz dostać zasiłek?' })).toBeFocused();
  await page.getByLabel('Pierwszy dzień').focus(); await page.getByLabel('Pierwszy dzień').fill('2027-01-07'); await tabTo(page, /^Dalej$/); await page.keyboard.press('Enter'); await expect(createButton(page)).toBeVisible();
  await tabTo(page, /^Domownik może/); await page.keyboard.press('Enter'); await expect(dialog(page)).toBeVisible(); await page.keyboard.press('ArrowLeft'); await page.keyboard.press('Escape'); await expect(page.locator('.said [data-group=household]')).toContainText('TAK');
  await tabTo(page, /^(Pobierz)/); const wait = page.waitForEvent('download'); await page.keyboard.press('Enter'); expect((await pdfFrom(await wait)).pages).toBe(5);
});
test('na druku Tab idzie w kolejności pól', async ({ page }) => {
  await open(page, baseState()); await toForm(page, '2027-01-07');
  for (const n of [1, 2, 3, 4, 5]) { await page.getByRole('button', { name: `Strona ${n}`, exact: true }).click(); expect(await page.locator('.layer .f').evaluateAll((l) => l.map((x) => (x as HTMLElement).dataset.key))).toEqual(GROUPS.filter((g) => g.page === n).flatMap((g) => g.keys)); }
});
test('okienko trzyma fokus w środku', async ({ page }) => {
  await open(page, baseState()); await toForm(page, '2027-01-07'); await page.locator('.said [data-group=shared]').click();
  for (let i = 0; i < 8; i++) { await page.keyboard.press('Tab'); expect(await page.evaluate(() => !document.activeElement || document.activeElement === document.body || !!document.activeElement.closest('dialog'))).toBe(true); }
});
