import { expect, test } from '@playwright/test';
import { NIP, NIP2, PESEL, baseState, child, period, record } from '../helpers/state';
import { at, create, createButton, dialog, field, first, last, menu, open, openPart, setPeriod, stored, toForm, next } from './helpers';

const slot = (p: Parameters<typeof stored>[0]) => p.evaluate(() => sessionStorage.getItem('z15.session'));
test('H-22 odświeżenie w trakcie wniosku zachowuje dni i odpowiedzi', async ({ page }) => {
  await open(page, baseState()); await toForm(page, '2027-01-07', '2027-01-08'); await openPart(page, 'household'); await dialog(page).getByRole('radio', { name: 'Tak' }).check();
  await page.reload(); await expect(field(page, 'decl.household.yes').or(field(page, 'period')).first()).toBeAttached();
  await page.getByRole('button', { name: 'Strona 2', exact: true }).click(); await expect(field(page, 'period')).toHaveText('07.01.2027–08.01.2027'); await page.getByRole('button', { name: 'Strona 3', exact: true }).click(); await expect(field(page, 'decl.household.yes')).toHaveText('✕');
});
test('Popraw, odświeżenie, PDF: jeden obowiązujący wniosek z dawnym pracodawcą', async ({ page }) => {
  const old = baseState().payer;
  await open(page, baseState({ payer: { ...old, nip: NIP2, name: 'Nowa Firma' }, applications: [record({ periods: [period('2027-01-04', '2027-01-06')] }, { id: 'a', payer: old })] }));
  await page.getByRole('button', { name: 'Popraw' }).click(); await expect(page.getByText(/Pracodawca pozostaje taki jak w\spoprzednim wniosku: Firma Testowa/)).toBeVisible(); await page.reload();
  expect((await create(page)).text).toContain('FIRMA TESTOWA');
  const s = await stored(page); expect(s.applications.filter((r) => !r.replacedBy)).toHaveLength(1); expect(s.applications.find((r) => !r.replacedBy)!.payer.nip).toBe(NIP);
});
test('B-16 PDF, odświeżenie, poprawka, PDF: jeden wpis', async ({ page }) => {
  await open(page, baseState()); await toForm(page, '2027-01-04', '2027-01-07'); await create(page); await page.reload();
  await page.getByRole('link', { name: 'Wróć do druku' }).click(); await create(page);
  await page.getByRole('link', { name: 'Wróć do druku' }).click(); await openPart(page, 'household'); await dialog(page).getByRole('button', { name: 'Gotowe' }).click();
  await page.getByRole('link', { name: 'Wstecz' }).click(); await last(page).fill('2027-01-05'); await next(page); await create(page);
  const s = await stored(page); expect(s.applications).toHaveLength(1); expect(s.applications[0]!.draft.periods[0]!.to).toBe('2027-01-05');
});
test('PDF, start, nowy wniosek: drugi wpis', async ({ page }) => {
  await open(page, baseState()); await toForm(page, '2027-01-04'); await create(page); await page.getByRole('link', { name: 'Wróć na start' }).click(); await expect.poll(() => slot(page)).toBeNull();
  await toForm(page, '2027-01-05'); await create(page); expect((await stored(page)).applications).toHaveLength(2);
});
test('H-23 nowy wniosek przy niedokończonym pyta, czy go porzucić', async ({ page }) => {
  await open(page, baseState({ applications: [record({ periods: [period('2027-01-04')] })] })); await page.getByRole('button', { name: /^Ola/ }).click(); await setPeriod(page, '2027-01-07');
  await menu(page, 'Start'); await expect(page.getByText('Niedokończony wniosek')).toBeVisible();
  for (const start of [() => page.getByRole('button', { name: /^Ola/ }).click(), () => page.getByRole('button', { name: 'Popraw' }).click(), async () => { await menu(page, 'Dni opieki'); await page.getByRole('button', { name: 'Użyj ponownie' }).click(); }]) {
    await start(); await dialog(page).getByRole('button', { name: 'Wróć do niedokończonego' }).click(); await expect(first(page)).toHaveValue('2027-01-07'); await menu(page, 'Start');
  }
  await page.getByRole('button', { name: /^Ola/ }).click(); await page.keyboard.press('Escape'); await expect(page.getByRole('heading', { name: 'Na kogo składasz wniosek?' })).toBeVisible();
  await page.getByRole('button', { name: /^Ola/ }).click(); await dialog(page).getByRole('button', { name: 'Porzuć i zacznij nowy' }).click(); await expect(first(page)).toHaveValue('');
});
test('Wróć do niego otwiera ostatni krok', async ({ page }) => {
  await open(page, baseState()); await toForm(page, '2027-01-07'); await menu(page, 'Dane'); await menu(page, 'Start'); await page.getByRole('button', { name: 'Wróć do niego' }).click(); await expect(createButton(page)).toBeVisible();
});
test('Usuń wszystko kasuje sesję i motyw', async ({ page }) => {
  await open(page, baseState()); await toForm(page, '2027-01-07'); await page.locator('header').getByRole('button', { name: /^Motyw/ }).click(); await at(page, '#/dane/kopia');
  await page.getByRole('button', { name: 'Usuń wszystko' }).click(); await page.getByRole('button', { name: 'Tak, usuń wszystko' }).click();
  expect(await slot(page)).toBeNull(); expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('z15')))).toEqual([]);
});
test('dziecko usunięte w drugiej karcie: druk działa, dziecko na żółto', async ({ page, context }) => {
  await open(page, baseState({ children: [child(), child({ id: 'jan', firstName: 'Jan', identity: { pesel: PESEL.jan, birthDate: '', document: '' } })] })); await toForm(page, '2027-01-07');
  const b = await context.newPage(); await b.goto('./#/dane/dzieci'); await b.locator('[data-child=ola]').getByRole('button', { name: 'Usuń dziecko' }).click(); await b.getByRole('button', { name: 'Na pewno usunąć?' }).click();
  await expect(page.locator('.todo [data-group=child]')).toBeVisible(); expect((await create(page)).pages).toBe(5);
});
