import { expect, test, type Page } from '@playwright/test';
import { createHash } from 'node:crypto';
import { baseState, child, period, record } from '../helpers/state';
import { at, fits, menu, open, stored } from './helpers';

const share = async (page: Page, password: string) => { await at(page, '#/dane/kopia'); await page.getByLabel(/^Hasło do nowego pliku/).fill(password); await page.getByRole('button', { name: 'Pokaż link i kod QR' }).click(); await expect(page.getByLabel('Link do danych')).toBeVisible(); return page.getByLabel('Link do danych').inputValue(); };
const PASS = 'bardzo długie hasło';
test('H-41 dane linkiem i kodem QR na inne urządzenie', async ({ page, browser }, info) => {
  await open(page, baseState({ applications: [record({}, { id: 'a1' })] })); const url = await share(page, PASS); await expect(page.getByRole('img', { name: /Kod QR/ })).toBeVisible(); expect(await fits(page)).toBe(true);
  expect(url).toMatch(/^http:\/\/localhost:4173\/z-15\/#\/wczytaj\/[\w-]+$/); expect(url).not.toContain(PASS);
  const ctx = await browser.newContext({ baseURL: info.project.use.baseURL!, locale: 'pl-PL' }), other = await ctx.newPage(), seen: string[] = []; other.on('request', (r) => seen.push(r.url())); await other.goto(url);
  const card = other.getByRole('region', { name: 'Dane z linku' }); await expect(card).toBeVisible(); expect(other.url()).toMatch(/#\/dane\/kopia$/); expect(seen.filter((u) => new URL(u).pathname.includes('wczytaj') || new URL(u).search)).toEqual([]);
  await other.reload(); await card.getByLabel('Hasło do linku').fill('nie to hasło wcale'); await card.getByRole('button', { name: 'Wczytaj dane' }).click(); await expect(card.getByText(/Złe hasło albo niepełny link/)).toBeVisible(); expect(await other.evaluate(() => localStorage.getItem('z15.state'))).toBeNull();
  await card.getByLabel('Hasło do linku').fill(PASS); await card.getByRole('button', { name: 'Wczytaj dane' }).click(); await expect(card.getByText(/Osoby: Adam Kowalski/)).toBeVisible(); await card.getByRole('button', { name: 'Dołącz do obecnych' }).click(); await expect(other.getByText('Dane wczytane.')).toBeVisible(); await expect(card).toHaveCount(0);
  expect(await stored(other)).toEqual(await stored(page)); expect(await other.evaluate(() => sessionStorage.getItem('z15.link'))).toBeNull(); await ctx.close();
});
test('H-41 link otwarty w karcie, w której strona już działa, można odrzucić', async ({ page }) => {
  await open(page, baseState()); const url = await share(page, PASS); await menu(page, 'Start'); await page.goto(url); const card = page.getByRole('region', { name: 'Dane z linku' }); await expect(card).toBeVisible(); await card.getByRole('button', { name: 'Odrzuć' }).click(); await expect(card).toHaveCount(0); await page.goto('./#/wczytaj/abc'); await card.getByLabel('Hasło do linku').fill(PASS); await card.getByRole('button', { name: 'Wczytaj dane' }).click(); await expect(card.getByText(/niepełny albo zmieniony/)).toBeVisible();
});
test('H-41 za dużo danych na kod: zostaje link', async ({ page }) => {
  const noise = (n: number) => createHash('sha256').update(String(n)).digest('hex'); const many = Array.from({ length: 40 }, (_, i) => record({ periods: [period(`2026-0${1 + (i % 9)}-0${1 + (i % 7)}`)], notes: noise(i) }, { id: `a${i}` }));
  await open(page, baseState({ applications: many })); expect((await share(page, PASS)).length).toBeGreaterThan(1700); await expect(page.getByText(/za dużo na kod QR/)).toBeVisible(); await expect(page.getByRole('img', { name: /Kod QR/ })).toHaveCount(0); await expect(page.getByRole('button', { name: 'Kopiuj link' })).toBeVisible();
});
test('H-42 H-57 hasło z ikony: widoczne, skopiowane, a jego zmiana chowa stary kod', async ({ page, context, browserName }) => {
  if (browserName === 'chromium') await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await open(page, baseState({ children: [child()] })); await at(page, '#/dane/kopia'); const p = page.getByLabel(/^Hasło do nowego pliku/); await expect(page.getByRole('button', { name: 'Kopiuj hasło' })).toBeDisabled(); await expect(page.locator('.in-field').nth(1).getByRole('button')).toHaveCount(1); expect((await page.locator('header').boundingBox())!.height).toBeLessThan(140);
  await page.getByRole('button', { name: 'Wygeneruj hasło' }).click(); await expect(p).toHaveAttribute('type', 'text'); await expect(p).toHaveValue(/^[a-z2-9]{4}(-[a-z2-9]{4}){3}$/); await page.getByRole('button', { name: 'Kopiuj hasło' }).click(); await expect(page.getByText(/Hasło skopiowane|Tekst jest zaznaczony/)).toBeVisible();
  // Ikony stoją w polu, w jednym wierszu z hasłem.
  const [input, icon] = [(await p.boundingBox())!, (await page.getByRole('button', { name: 'Kopiuj hasło' }).boundingBox())!]; expect(input.height).toBeLessThan(60); expect(icon.y).toBeGreaterThanOrEqual(input.y - 1); expect(icon.y + icon.height).toBeLessThanOrEqual(input.y + input.height + 1); expect(icon.x + icon.width).toBeLessThanOrEqual(input.x + input.width + 1);
  if (browserName === 'chromium') expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(await p.inputValue());
  const wait = page.waitForEvent('download'); await page.getByRole('button', { name: 'Zapisz plik' }).click(); expect((await wait).suggestedFilename()).toMatch(/^z15-dane-2027-01-07-\d{4}\.z15$/);
  await page.getByRole('button', { name: 'Pokaż link i kod QR' }).click(); await expect(page.getByLabel('Link do danych')).toBeVisible(); await p.fill('zupełnie inne hasło'); await expect(page.getByLabel('Link do danych')).toHaveCount(0);
});
