import { expect, test } from '@playwright/test';
import { baseState, child, record } from '../helpers/state';
import { create, createButton, dialog, done, first, next, skipDays, open, openPart, toForm } from './helpers';

test('H-45 niepełny PDF: ekran podpisu mówi, co uzupełnić, i prowadzi z powrotem', async ({ page }) => {
  await open(page, baseState({ children: [child({ relationship: '', lastHouseholdAnswer: null })] })); await toForm(page, '2027-01-07'); await create(page);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('PDF gotowy, ale niepełny');
  const box = page.getByRole('group', { name: 'Do poprawy przed podpisem' }); await expect(box).toContainText('Dziecko, Domownik.');
  await box.getByRole('link', { name: 'Wróć do druku i popraw' }).click(); await expect(createButton(page)).toBeVisible();
});
test('H-45 pełny PDF nie ma tej uwagi', async ({ page }) => {
  await open(page, baseState()); await toForm(page, '2027-01-07'); await create(page);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('PDF gotowy. Teraz podpis'); await expect(page.locator('.incomplete')).toHaveCount(0);
});
test('H-46 Dalej bez dni przypomina raz, a potem przechodzi', async ({ page }) => {
  await open(page, baseState()); await page.getByRole('button', { name: /^Ola/ }).click(); await next(page);
  await expect(first(page)).toBeFocused(); await expect(page.locator('.warnings li')).toHaveCount(1); await expect(dialog(page)).toHaveCount(0);
  const anyway = page.getByRole('button', { name: 'Kontynuuj bez dni' }); await expect(anyway).toBeVisible();
  await first(page).fill('2027-01-07'); await first(page).blur(); await expect(anyway).toHaveCount(0);
  await first(page).fill(''); await page.getByLabel('Ostatni dzień').fill(''); await page.getByLabel('Ostatni dzień').blur(); await anyway.click(); await expect(createButton(page)).toBeVisible();
});
test('H-47 domownik: puste za pierwszym razem, potem ostatnia odpowiedź', async ({ page }) => {
  await open(page, baseState({ children: [child({ lastHouseholdAnswer: null })] })); await toForm(page, '2027-01-07');
  await expect(page.getByRole('heading', { name: 'Do uzupełnienia: 1' })).toBeVisible(); await expect(createButton(page)).toHaveText('Pobierz mimo ostrzeżeń: 1');
  await openPart(page, 'household'); await dialog(page).getByRole('radio', { name: 'Nie', exact: true }).check(); await done(page); await create(page);
  await page.getByRole('link', { name: 'Wróć na start' }).click(); await expect(page.getByText('wniosek z 07.01.2027')).toBeVisible(); await expect(page.getByText('Opieka: 07.01.2027')).toBeVisible();
  await toForm(page, '2027-02-04'); await expect(page.getByRole('heading', { name: 'Wszystko wypełnione' })).toBeVisible();
});
test('liczba braków na liście i na przycisku jest ta sama, a druk mówi, który to krok', async ({ page }) => {
  await open(page); await skipDays(page); await next(page); await next(page); await next(page);
  await expect(page.getByText('Krok 5 z 5')).toBeVisible(); const n = await page.locator('.side .todo li').count(); expect(n).toBeGreaterThan(3);
  await expect(createButton(page)).toHaveText(`Pobierz mimo ostrzeżeń: ${n}`);
});
test('licznik pokazuje ten wniosek osobno, a historia odmienia dni', async ({ page }) => {
  await open(page, baseState({ applications: [record({})] })); await page.getByRole('button', { name: /^Ola/ }).click(); await first(page).fill('2027-02-04'); await first(page).blur();
  await expect(page.locator('.legend .now')).toHaveText('ten wniosek: 1'); await page.goto('./#/dni'); await expect(page.locator('.entries').first()).toContainText('1 dzień · wniosek z 07.01.2027');
});
test('H-48 stopka ma link do zgłoszenia, a start prowadzi do odpowiedzi o danych', async ({ page }) => {
  await open(page); await expect(page.locator('footer').getByRole('link', { name: 'Zgłoś błąd' })).toHaveAttribute('href', /^https:\/\/docs\.google\.com\/forms\/.*=v[\d.]+%2C%20%23%2F%2C%20pl$/);
  await page.getByRole('link', { name: 'Co dzieje się z danymi' }).click(); await expect(page).toHaveURL(/#\/pomoc\/gdzie-dane$/); await expect(page.locator('footer').getByRole('link', { name: 'Zgłoś błąd' })).toHaveAttribute('href', /%2Fpomoc%2Fgdzie-dane%2C%20pl$/);
});
test('H-50 adres druku sprzed wersji 1.5 prowadzi do druku', async ({ page }) => {
  await open(page, baseState()); await toForm(page, '2027-01-07'); await page.evaluate(() => { location.hash = '#/wniosek/4'; }); await expect(page).toHaveURL(/#\/wniosek\/5$/); await expect(createButton(page)).toBeVisible();
});
