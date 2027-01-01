import { expect, test } from '@playwright/test';
import { makePesel } from '../helpers/ids';
import { PESEL, baseState, child, manual, period, record } from '../helpers/state';
import { at, create, dialog, menu, open, openPart, stored, toForm, done, pdfFrom, last, next } from './helpers';

test('W-11 po PDF otwiera się podpis z załącznikami', async ({ page }) => {
  await open(page, baseState()); await toForm(page, '2027-01-07'); await create(page); await expect(page.getByText(/na linii za miejscowością/)).toBeVisible();
  const link = page.getByRole('link', { name: 'podpis.mobywatel.gov.pl' }); await expect(link).toHaveAttribute('href', 'https://podpis.mobywatel.gov.pl'); await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  await expect(page.locator('.papers li')).toHaveText([/^zwolnienia elektronicznego/, /^zwolnienie z\szagranicy/]); await expect(page.getByRole('group', { name: 'Dlaczego opiekujesz się zdrowym dzieckiem?' })).toHaveCount(0);
  await page.getByText('Załączniki w innych sytuacjach').click(); for (const t of [/niania/, /szpital/, /izolacja/, /przedszkole lub szkoła/]) await expect(page.locator('.done li').filter({ hasText: t })).toBeVisible();
  const wait = page.waitForEvent('download'); await page.getByRole('button', { name: 'Pobierz PDF jeszcze raz' }).click(); expect((await pdfFrom(await wait)).name).toBe('20270107_Z-15_OLA.pdf'); expect((await stored(page)).applications).toHaveLength(1);
});
test('pasek dni i trzy ostatnie wnioski', async ({ page }) => {
  const days = ['2027-01-04', '2027-01-05', '2026-11-03', '2026-10-02'].map((d) => record({ periods: [period(d)], date: d }));
  await open(page, baseState({ applications: [...days, record({ periods: [period('2027-01-06')] }, { replacedBy: days[0]!.id })], manual: [manual({ days: { a: 3, b: 0, c: 0 } })] }));
  await expect(page.locator('.left')).toHaveText('zostało 55 z 60'); await expect(page.locator('.legend')).toHaveText('Ty: 2Ewa: 3'); await expect(page.locator('.entries li')).toHaveCount(3); await expect(page.locator('.entries')).not.toContainText('06.01.2027'); await expect(page.locator('.entries')).not.toContainText('02.10.2026');
  await expect(page.getByRole('button', { name: /^Ola/ })).toContainText('Ostatnio 05.01.2027');
});
test('G-17 limit 14, gdy wszystkie dzieci mają od 14 lat i nie mają orzeczenia', async ({ page }) => {
  await open(page, baseState({ children: [child({ identity: { pesel: makePesel('2010-01-05'), birthDate: '', document: '' } })] })); await expect(page.locator('.left')).toHaveText('zostało 14 z 14');
});
test('limit przekroczony', async ({ page }) => { await open(page, baseState({ manual: [manual({ days: { a: 62, b: 0, c: 0 } })] })); await expect(page.locator('.left')).toHaveText('62 z 60'); });
test('B-15 B-18 poprawiony wniosek zastępuje stary, B-17 usunięcie przelicza', async ({ page }) => {
  await open(page, baseState({ applications: [record({ periods: [period('2027-01-04', '2027-01-06')] }, { id: 'stary' })] })); await menu(page, 'Dni opieki'); await expect(page.getByRole('row', { name: /^2027/ })).toHaveText('20273003');
  await page.getByRole('button', { name: 'Popraw' }).click(); await openPart(page, 'household'); await done(page); await page.getByRole('link', { name: 'Wstecz' }).click(); await last(page).fill('2027-01-05'); await next(page); await expect(page.locator('.warnings li')).toHaveCount(0);
  await create(page); await expect(page.getByText('daj mu znać o zmianie')).toBeVisible();
  await menu(page, 'Dni opieki'); await expect(page.getByRole('row', { name: /^2027/ })).toHaveText('20272002'); await expect(page.getByText('zastąpiony, nie liczy się')).toBeVisible();
  await page.locator('.entries li:not(.replaced)').getByRole('button', { name: 'Usuń' }).click(); await page.getByRole('button', { name: 'Na pewno usunąć?' }).click(); await expect(page.getByRole('row', { name: /^2027/ })).toHaveText('20273003');
});
test('H-03 użyj ponownie: odpowiedzi stare, okres pusty, dane bieżące (A-26)', async ({ page }) => {
  await open(page, baseState({ applications: [record({ household: 'yes', householdDays: '02.01.2027', periods: [period('2027-01-02')] })], applicant: { ...baseState().applicant, phone: '600700800' } })); await menu(page, 'Dni opieki'); await page.getByRole('button', { name: 'Użyj ponownie' }).click();
  await expect(page.getByLabel('Pierwszy dzień')).toHaveValue(''); await page.getByLabel('Pierwszy dzień').fill('2027-01-07'); await next(page); await expect(page.locator('.said [data-group=household]')).toContainText('TAK'); await expect(page.getByLabel('Data wniosku')).toHaveValue('2027-01-07');
  expect((await create(page)).text).toContain('600700800');
});
test('G-11 ręczny wpis dni drugiego rodzica trafia na wniosek', async ({ page }) => {
  await open(page, baseState()); await page.getByRole('link', { name: 'Zobacz i popraw dni' }).click();
  await page.getByText('Dopisz dni', { exact: true }).first().click(); await page.getByLabel(/^Na dzieci do\s14 lat/).fill('6'); await page.getByRole('button', { name: 'Dopisz dni' }).click(); await expect(page.getByRole('row', { name: /^2027/ })).toHaveText('20270606');
  await menu(page, 'Start'); await toForm(page, '2027-01-07'); await openPart(page, 'parentCare'); await expect(dialog(page).getByRole('radio', { name: 'Tak' })).toBeChecked(); await expect(dialog(page).getByLabel(/^Na dzieci do\s14 lat/)).toHaveValue('6');
});
test('wniosek na usunięte dziecko: PDF tak, Popraw nie', async ({ page }) => {
  await open(page, baseState({ children: [child({ id: 'jan', firstName: 'Jan', identity: { pesel: PESEL.jan, birthDate: '', document: '' } })], applications: [record({})] })); await expect(page.locator('.entries').getByRole('button')).toHaveText(['PDF']); await at(page, '#/dni'); await expect(page.locator('.entries').getByRole('button')).toHaveText(['PDF', 'Usuń']);
});
