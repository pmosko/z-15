import { expect, test, type Page } from '@playwright/test';
import { ACCOUNT, NIP, PESEL, baseState, child } from '../helpers/state';
import { makePesel } from '../helpers/ids';
import { answer, at, zla, create, dialog, field, first, fits, gaps, last, menu, next, skipDays, to, open, openPart, setPeriod, stored, issues } from './helpers';

const DISABILITY = /orzeczenie o\sznacznym/, PARENT = /drugi rodzic.* dostał/, SHARED = /wspólnym gospodarstwie z dzieckiem powyżej 14/;
const card = (page: Page, name: string) => page.getByRole('region', { name, exact: true });
const fill = async (page: Page, name: string, values: [string, string][]) => { for (const [l, v] of values) await card(page, name).getByLabel(l, { exact: true }).fill(v); };

test('H-19 na starcie nie ma pytania o dane osobowe', async ({ page }) => {
  await open(page);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Dziecko chore? Wniosek Z-15 zrobisz tutaj'); await expect(page.getByText('Dane zostają w tej przeglądarce.')).toBeVisible(); await expect(page.getByRole('link', { name: 'Mam już dane, wczytaj plik' })).toBeVisible();
  await expect(page.getByRole('group', { name: 'Kim się opiekujesz?' }).getByRole('radio')).toHaveCount(4);
  for (const l of ['Imię', 'Nazwisko', 'PESEL', 'NIP pracodawcy', 'Nazwa pracodawcy']) await expect(page.getByLabel(l, { exact: true })).toHaveCount(0);
});
test('H-01 H-13 od pustej przeglądarki do PDF', async ({ page }) => {
  await open(page); await expect(page.getByRole('radio', { name: 'Chorym dzieckiem' })).toBeChecked(); await next(page); await first(page).fill('2027-01-07'); await expect(page.getByText('Wybrane dni: 1')).toBeVisible(); await next(page);
  await expect(page.getByText('Pytanie 3 z 13')).toBeVisible();
  await fill(page, 'Dziecko', [['Imię', 'Ola'], ['Nazwisko', 'Kowalska'], ['PESEL', PESEL.ola]]); await page.getByRole('radio', { name: 'córka', exact: true }).check(); await expect(page.locator('.step .next')).toHaveText('Dalej'); await next(page);
  await expect(page.locator('.step .next')).toHaveText('Pomiń na razie'); await answer(page, DISABILITY, 'Nie').check(); await next(page); await expect(answer(page, /kto z\sTobą mieszka/, 'Nie')).not.toBeChecked(); await answer(page, /kto z\sTobą mieszka/, 'Nie').check(); await next(page); await fill(page, 'Drugi rodzic', [['Imię', 'Ewa'], ['Nazwisko', 'Kowalska'], ['PESEL', PESEL.parent]]); expect(await fits(page)).toBe(true); await next(page);
  await expect(answer(page, PARENT, 'Nie')).toBeChecked(); await next(page); await page.getByRole('radio', { name: 'Tak, Ewa (drugi rodzic)' }).check(); await next(page); await answer(page, /ktoś jeszcze z\srodziny/, 'Nie').check(); await next(page);
  await expect(page.getByText('Pytanie 10 z 14')).toBeVisible();
  await fill(page, 'Twoje dane', [['Imię', 'Adam'], ['Nazwisko', 'Kowalski'], ['PESEL', PESEL.me]]); await next(page); await fill(page, 'Adres i telefon', [['Numer domu', '3'], ['Kod pocztowy', '00-950'], ['Miejscowość', 'Warszawa']]); await next(page);
  await fill(page, 'Konto do wypłaty', [['Numer konta', ACCOUNT]]); await next(page); expect(await fits(page)).toBe(true); await fill(page, 'Pracodawca', [['Nazwa pracodawcy', 'Firma Testowa'], ['NIP pracodawcy', NIP]]); await next(page); await expect(page.getByRole('radio', { name: 'Nie', exact: true })).toBeChecked(); await next(page);
  await expect(page.getByRole('heading', { name: 'Wszystko wypełnione' })).toBeVisible(); await issues(page, 0);
  const pdf = await create(page);
  expect(pdf.name).toBe('20270107_Z-15_OLA.pdf'); expect(pdf.pages).toBe(5);
  for (const t of ['KOWALSKI', 'EWA', 'OLA', 'CÓRKA', '07.01.2027', 'FIRMA TESTOWA']) expect(pdf.text).toContain(t);
  const s = await stored(page); expect(s.children).toHaveLength(1); expect(s.parents).toHaveLength(1); expect(s.applicant.spouseId).toBe(s.parents[0]!.id);
});
test('H-04 Dalej działa z brakami, a druk je pokazuje', async ({ page }) => {
  await open(page); await skipDays(page); expect((await page.evaluate(() => localStorage.getItem('z15.state')))).toBeNull();
  await expect(page.locator('.need')).toHaveCount(0); await to(page, 'druk');
  expect(await gaps(page)).toEqual(['me', 'address', 'payer', 'period', 'child', 'disability', 'household']);
  for (let i = 0; i < 5; i++) await page.getByRole('link', { name: 'Wstecz' }).click();
  await expect(card(page, 'Twoje dane').getByText('Uzupełnij teraz albo później, na podglądzie druku').first()).toBeVisible(); await to(page, 'konto'); await expect(card(page, 'Konto do wypłaty').locator('.need')).toHaveCount(0);
  await to(page, 'druk'); expect((await create(page)).pages).toBe(5); expect((await stored(page)).applications).toHaveLength(1);
});
test('literówka w numerze pokazuje się przy polu', async ({ page }) => {
  await open(page); await next(page); await first(page).fill('2027-01-07'); await to(page, 'dziecko'); const box = card(page, 'Dziecko'); await box.getByLabel('PESEL', { exact: true }).fill('12345678901');
  await expect(box.locator('.judge')).toHaveText(/jest błędny|w\skalendarzu/); await box.getByRole('radio', { name: 'syn', exact: true }).check(); await expect(box.locator('.need')).toHaveCount(0);
});
test('nowe dziecko: dni, dziecko, druk', async ({ page }) => {
  await open(page, baseState()); await page.getByRole('button', { name: 'Dodaj dziecko' }).click(); await expect(page.getByText('Pytanie 1 z 7')).toBeVisible(); await setPeriod(page, '2027-01-07'); await to(page, 'dziecko');
  await fill(page, 'Dziecko', [['Imię', 'Jan'], ['PESEL', PESEL.jan]]); await page.getByRole('radio', { name: 'syn', exact: true }).check(); await next(page); await answer(page, DISABILITY, 'Nie').check(); await to(page, 'rodzic'); await expect(page.getByRole('radio', { name: 'Ewa', exact: true })).toBeChecked(); await to(page, 'druk');
  const pdf = await create(page); expect(pdf.name).toContain('JAN'); const s = await stored(page); expect(s.children.map((c) => [c.firstName, c.lastName, c.otherParentId])).toEqual([['Ola', 'Kowalska', 'ewa'], ['Jan', 'Kowalski', 'ewa']]);
});
test('H-02 E-16 kolejny wniosek: wystarczą dni', async ({ page }) => {
  await open(page, baseState({ children: [child({ lastDisabilityAnswer: 'yes' })] })); await page.getByRole('button', { name: /^Ola/ }).click(); await expect(page.getByText('Krok 1 z 2')).toBeVisible(); await setPeriod(page, '2027-01-07', '2027-01-08'); await next(page);
  expect(await gaps(page)).toEqual([]); await expect(page.locator('.side [data-group=disability]')).toContainText('TAK'); await create(page); expect((await stored(page)).applications).toHaveLength(1);
});
test('ostatni dzień idzie za pierwszym, drugi okres osobno', async ({ page }) => {
  await open(page, baseState()); await page.getByRole('button', { name: /^Ola/ }).click(); await first(page).fill('2027-01-07'); await expect(last(page)).toHaveValue('2027-01-07');
  await page.getByRole('button', { name: '+ Dodaj kolejny okres' }).click(); const two = page.getByRole('group', { name: 'Okres 2' }); await expect(two.getByLabel('Pierwszy dzień')).toBeFocused(); await two.getByLabel('Pierwszy dzień').fill('2027-01-11'); await two.getByLabel('Ostatni dzień').fill('2027-01-12'); await expect(page.locator('.year .total')).toHaveText('3 z 60');
  await next(page); await page.getByRole('button', { name: 'Strona 2', exact: true }).click(); await expect(field(page, 'period')).toHaveText('07.01.2027; 11.01.2027–12.01.2027');
});
test('pytanie o wspólne gospodarstwo tylko przy dziecku od 14 lat', async ({ page }) => {
  await open(page); await next(page); await first(page).fill('2027-01-07'); await to(page, 'dziecko'); await fill(page, 'Dziecko', [['PESEL', PESEL.ola]]); await to(page, 'domownik'); await next(page); await expect(page).toHaveURL(/rodzic$/);
  await at(page, '#/wniosek/dziecko'); await fill(page, 'Dziecko', [['PESEL', makePesel('2010-01-05')]]); await to(page, 'gospodarstwo'); await expect(page.getByRole('group', { name: SHARED })).toBeVisible(); await expect(answer(page, SHARED, 'Tak')).toBeChecked();
});
test('nieznany drugi rodzic chowa pytanie o jego zasiłek', async ({ page }) => {
  await open(page); await skipDays(page); await to(page, 'rodzic'); await page.getByRole('radio', { name: 'Rodzic jest nieznany' }).check(); await next(page); await expect(page).toHaveURL(/malzonek$/); await expect(page.getByRole('group', { name: PARENT })).toHaveCount(0); expect((await stored(page)).children[0]!.otherParentUnknown).toBe(true);
});
test('C1 I10 zmiana dziecka: nowy wniosek bez numeru zwolnienia', async ({ page }) => {
  await open(page, baseState({ children: [child(), child({ id: 'jan', firstName: 'Jan', relationship: 'syn', identity: { pesel: PESEL.jan, birthDate: '', document: '' } })] }));
  await page.getByRole('button', { name: /^Ola/ }).click(); await setPeriod(page, '2027-01-07'); await zla(page).fill('AB1'); await next(page); await create(page);
  await page.getByRole('link', { name: 'Wróć do druku' }).click(); await page.getByRole('link', { name: 'Wstecz' }).click(); await page.getByRole('radio', { name: 'Jan' }).check(); await expect(page.getByRole('button', { name: /numer zwolnienia/ })).toBeVisible(); await expect(first(page)).toHaveValue('2027-01-07'); await next(page); await create(page);
  expect((await stored(page)).applications.map((a) => a.childName)).toEqual(['Ola Kowalska', 'Jan Kowalska']);
});
test('nazwisko z kodem HTML jest zwykłym tekstem', async ({ page }) => {
  await open(page, baseState({ children: [child({ firstName: '<img src=x onerror=alert(1)>' })] })); await expect(page.getByRole('button', { name: /^<img src=x/ })).toBeVisible(); await menu(page, 'Dane'); expect(await page.locator('main img').count()).toBe(0);
});
test('limit widać już przy dniach', async ({ page }) => {
  await open(page, baseState()); await page.getByRole('button', { name: /^Ola/ }).click(); await setPeriod(page, '2027-01-07', '2027-03-20'); await expect(page.locator('.warnings [data-code=limit]')).toBeVisible(); await next(page); await expect(page.locator('.warnings [data-code=limit]')).toBeVisible(); await openPart(page, 'shared'); await expect(dialog(page)).toBeVisible();
});
