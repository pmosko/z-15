import { expect, test, type Page } from '@playwright/test';
import { baseState } from '../helpers/state';
import { at, done, fits, menu, next, open, openPart, pickLanguage, setPeriod, toForm } from './helpers';

const box = (page: Page) => page.getByRole('region', { name: 'Pytania i odpowiedzi' });
const ask = (page: Page, q: string) => page.getByLabel('Czego szukasz?').fill(q);
test('H-43 szukanie odpowiedzi: na miejscu, bez wysyłania i bez śladu w adresie', async ({ page }) => {
  await open(page, baseState()); await menu(page, 'Pomoc'); await expect(box(page).locator('details')).toHaveCount(36); await expect(box(page).locator('details[open]')).toHaveCount(0);
  const sent: string[] = []; page.on('request', (r) => sent.push(r.url())); await ask(page, 'zamkniete przedszkola'); const first = box(page).locator('details').first(); await expect(first).toHaveAttribute('data-entry', 'zamkniete-przedszkole'); await expect(first).toHaveAttribute('open', ''); await expect(first).toContainText('Podstawa: art. 32'); await expect(box(page).getByText(/^Odpowiedzi: \d$/)).toBeVisible();
  expect(sent).toEqual([]); expect(page.url()).toMatch(/#\/pomoc$/); expect(await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }))).not.toContain('przedszkola'); expect(await fits(page)).toBe(true);
  await ask(page, 'rower'); await expect(box(page).getByText('Nie mamy na to odpowiedzi.')).toBeVisible(); await expect(box(page).getByRole('link', { name: 'ZUS' })).toBeVisible(); await ask(page, '<b>&'); await expect(box(page).locator('details')).toHaveCount(0); await ask(page, ''); await expect(box(page).locator('details')).toHaveCount(36);
});
test('H-43 adres pytania otwiera je, a nieznany otwiera całą pomoc', async ({ page }) => {
  await open(page, baseState()); await at(page, '#/pomoc/weekendy'); const it = box(page).locator('[data-entry=weekendy]'); await expect(it).toHaveAttribute('open', ''); await expect(it).toBeInViewport(); await at(page, '#/pomoc/nie-ma-takiego'); await expect(box(page).locator('details')).toHaveCount(36); await expect(box(page).locator('details[open]')).toHaveCount(0);
});
test('H-43 niepewna odpowiedź mówi to wprost, klawiatura wystarcza', async ({ page }) => {
  await open(page, baseState()); await at(page, '#/pomoc'); const it = box(page).locator('[data-entry=urodziny]'); await it.locator('summary').focus(); await page.keyboard.press('Enter'); await expect(it.getByText(/zapytaj kadry albo ZUS/)).toBeVisible(); await at(page, '#/pomoc/weekendy'); await expect(box(page).locator('[data-entry=weekendy] .unsure')).toHaveCount(0);
});
test('H-43 pomoc po angielsku i ukraińsku', async ({ page }) => {
  await open(page, baseState()); await at(page, '#/pomoc'); await pickLanguage(page, 'English'); await page.getByLabel('What are you looking for?').fill('kindergarten closed'); await expect(page.locator('.answers details').first()).toHaveAttribute('data-entry', 'zamkniete-przedszkole');
  await pickLanguage(page, 'Українська'); await page.getByLabel('Що ви шукаєте?').fill('закритий садок'); await expect(page.locator('.answers details').first()).toHaveAttribute('data-entry', 'zamkniete-przedszkole'); expect(await fits(page)).toBe(true);
});
test('H-43 pierwsze otwarcie pomocy bez internetu', async ({ page, context }) => {
  await open(page, baseState()); await page.evaluate(async () => { await navigator.serviceWorker.ready; }); await expect.poll(() => page.evaluate(async () => (await Promise.all((await caches.keys()).map(async (c) => (await (await caches.open(c)).keys()).length))).reduce((a, b) => a + b, 0))).toBeGreaterThan(10);
  await page.reload(); await context.unrouteAll(); await context.setOffline(true); await at(page, '#/pomoc'); await expect(box(page).locator('details')).toHaveCount(36);
});
test('H-44 „Dlaczego?” przy ostrzeżeniu na druku', async ({ page }) => {
  await open(page, baseState()); await toForm(page, '2027-01-07', '2027-03-20'); const before = await page.evaluate(() => sessionStorage.getItem('z15.session')), why = page.locator('[data-code=limit]').getByRole('button', { name: /^Dlaczego\?/ });
  await why.click(); const d = page.getByRole('dialog', { name: 'Co, jeśli przekroczę limit dni?' }); await expect(d).toContainText('art. 33'); expect(await fits(page)).toBe(true); await page.keyboard.press('Escape'); await expect(d).toHaveCount(0); await expect(why).toBeFocused(); expect(await page.evaluate(() => sessionStorage.getItem('z15.session'))).toBe(before);
});
test('H-44 w okienku edycji Esc zamyka samą odpowiedź, a oczywista uwaga nie ma przycisku', async ({ page }) => {
  await open(page, baseState()); await toForm(page, '2027-01-07'); await openPart(page, 'household'); const edit = page.locator('dialog.edit'); await edit.getByRole('radio', { name: 'Tak' }).check(); await edit.getByLabel('W które dni domownik').fill('07.01.2027'); await edit.getByRole('radio', { name: 'Tak' }).focus(); await expect(edit.locator('.why')).toHaveCount(1); await edit.locator('.why').click(); await expect(page.locator('dialog.why-box')).toBeVisible(); await page.keyboard.press('Escape'); await expect(page.locator('dialog.why-box')).toHaveCount(0); await expect(edit).toBeVisible(); await expect(edit.getByLabel('W które dni domownik')).toHaveValue('07.01.2027'); await done(page);
  await page.getByRole('link', { name: 'Wstecz' }).click(); await setPeriod(page, '2027-01-07', '2027-01-01'); await next(page); await expect(page.locator('[data-code=date-order]')).toBeVisible(); await expect(page.locator('[data-code=date-order] .why')).toHaveCount(0);
});
test('H-44 krok 1: klawiatura trafia w „Dlaczego?”, a fokus wraca na przycisk', async ({ page, browserName }) => {
  await open(page, baseState()); await page.getByRole('button', { name: /^Ola/ }).click(); await setPeriod(page, '2027-01-07', '2027-03-20'); const why = page.locator('[data-code=limit] .why'); await expect(why).toBeVisible();
  // WebKit domyślnie nie zatrzymuje się na przyciskach po Tab.
  if (browserName === 'webkit') await why.focus(); else for (let i = 0; i < 25 && !(await why.evaluate((b) => b === document.activeElement)); i++) await page.keyboard.press('Tab');
  await expect(why).toBeFocused(); await page.keyboard.press('Enter'); await expect(page.locator('dialog.why-box')).toBeVisible(); await page.keyboard.press('Escape'); await expect(why).toBeFocused();
});
test('H-44 dwuklik i wolne wczytywanie dają jedno okno, a po zmianie ekranu żadnego', async ({ page }) => {
  await open(page, baseState()); await toForm(page, '2027-01-07', '2027-03-20'); const why = page.locator('[data-code=limit] .why'); await why.evaluate((b: HTMLButtonElement) => { b.click(); b.click(); b.click(); }); await expect(page.locator('dialog.why-box')).toHaveCount(1); await page.waitForTimeout(300); await expect(page.locator('dialog.why-box')).toHaveCount(1); await page.keyboard.press('Escape'); await expect(page.locator('dialog')).toHaveCount(0);
  await why.click(); await expect(page.locator('dialog.why-box')).toHaveCount(1); await page.keyboard.press('Escape'); await why.evaluate((b: HTMLButtonElement) => { b.click(); b.remove(); }); await page.waitForTimeout(300); await expect(page.locator('dialog.why-box')).toHaveCount(0);
});
test('H-43 podstawa ma numerowane przypisy z linkami', async ({ page }) => {
  await open(page, baseState()); await at(page, '#/pomoc/chory-opiekun'); const it = box(page).locator('[data-entry=chory-opiekun]'); await expect(it.locator('sup')).toHaveText(['[1]', '[2]']); const refs = it.locator('.refs a'); await expect(refs).toHaveCount(2); await expect(refs.first()).toHaveAttribute('href', /api\.sejm\.gov\.pl.*854/); await expect(refs.first()).toHaveAttribute('target', '_blank'); expect(await fits(page)).toBe(true);
});
test('pomoc prowadzi do poradnika, a na starcie nie ma szukajki', async ({ page }) => { await open(page, baseState()); await expect(page.getByRole('heading', { name: 'Na kogo składasz wniosek?' })).toBeVisible(); await expect(page.locator('main input[type=search]')).toHaveCount(0); await at(page, '#/pomoc'); await expect(box(page).getByRole('link', { name: /poradnik/ })).toHaveAttribute('href', './poradnik/'); });
