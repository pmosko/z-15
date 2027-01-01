import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { baseState, manual, record } from '../helpers/state';
import { answer, at, create, field, gaps, menu, open, stored, toForm } from './helpers';

test('jeden dział naraz i pracodawca objaśniony', async ({ page }) => {
  await open(page, baseState()); await at(page, '#/dane/dzieci'); await expect(page.getByLabel('Nazwa pracodawcy')).toHaveCount(0);
  await page.getByRole('navigation', { name: 'Dane' }).getByRole('link', { name: 'Pracodawca' }).click(); await expect(page.getByLabel('Nazwa pracodawcy')).toHaveValue('Firma Testowa sp. z o.o.'); await expect(page.getByText('Na druku pracodawca nazywa się „płatnik składek”.')).toBeVisible(); await expect(page.getByLabel('Imię', { exact: true })).toHaveCount(0);
});
test('zmiana rodzaju numeru czyści poprzedni', async ({ page }) => {
  await open(page, baseState()); await at(page, '#/dane/ty'); await answer(page, 'Czy masz numer PESEL?', 'Nie').check(); await page.getByLabel('Rodzaj, seria i numer dokumentu').fill('Paszport X1'); expect((await stored(page)).applicant.identity).toEqual({ pesel: '', birthDate: '', document: 'Paszport X1' });
  await answer(page, 'Czy masz numer PESEL?', 'Tak').check(); expect((await stored(page)).applicant.identity.document).toBe('');
  await at(page, '#/dane/pracodawca'); await answer(page, 'Jaki numer pracodawcy podasz?', 'REGON').check(); await page.getByLabel('REGON pracodawcy').fill('123456785'); expect((await stored(page)).payer).toMatchObject({ nip: '', regon: '123456785' });
  await answer(page, 'Jaki numer pracodawcy podasz?', 'Dokument').check(); expect((await stored(page)).payer.regon).toBe('');
});
test('F-02 bez małżonka i F-03 nieznany rodzic', async ({ page }) => {
  await open(page, baseState()); await at(page, '#/dane/ty'); await page.getByRole('group', { name: 'Czy masz męża lub żonę?' }).getByRole('radio', { name: 'Nie', exact: true }).check(); await at(page, '#/dane/dzieci'); await page.getByLabel('Drugi rodzic dziecka').selectOption('unknown');
  await menu(page, 'Start'); await toForm(page, '2027-01-07'); expect(await gaps(page)).toEqual([]); await expect(page.locator('.side [data-group=parentCare]')).toContainText('nie dotyczy');
  await page.getByRole('button', { name: 'Strona 4', exact: true }).click(); await expect(field(page, 'spouse.none')).toHaveText('✕'); expect((await create(page)).text).not.toContain('EWA');
  expect((await stored(page)).applications[0]!.answers.checks).toEqual(expect.arrayContaining(['spouse.none', 'parent.unknown']));
});
test('H-05 H-06 eksport, pusta przeglądarka, import', async ({ page, browser }, info) => {
  await open(page, baseState({ applications: [record({}, { id: 'a1' })] })); await at(page, '#/dane/kopia');
  await page.getByLabel(/^Hasło do nowego pliku/).fill('krótkie'); await page.getByRole('button', { name: 'Zapisz plik' }).click(); await expect(page.getByText('Hasło musi mieć co najmniej 12 znaków.')).toBeVisible();
  await page.getByLabel(/^Hasło do nowego pliku/).fill('bardzo długie hasło');
  const wait = page.waitForEvent('download'); await page.getByRole('button', { name: 'Zapisz plik' }).click(); const file = { name: 'dane.z15', mimeType: 'application/json', buffer: readFileSync(await (await wait).path()) };
  const ctx = await browser.newContext({ baseURL: info.project.use.baseURL! }), other = await ctx.newPage(); await open(other); await other.getByRole('link', { name: 'Mam już dane, wczytaj plik' }).click();
  await other.getByLabel('Plik z kopią').setInputFiles(file); await other.getByLabel('Hasło do pliku').fill('nie to hasło wcale'); await other.getByRole('button', { name: 'Wczytaj plik' }).click(); await expect(other.getByText(/Złe hasło/)).toBeVisible();
  await other.getByLabel('Hasło do pliku').fill('bardzo długie hasło'); await other.getByRole('button', { name: 'Wczytaj plik' }).click(); await other.getByRole('button', { name: 'Dołącz do obecnych' }).click(); await expect(other.getByText('Dane wczytane.')).toBeVisible();
  expect(await stored(other)).toEqual(await stored(page)); expect(await other.evaluate(() => sessionStorage.getItem('z15.session'))).toBeNull();
  await menu(other, 'Start'); await expect(other.getByRole('button', { name: /^Ola/ })).toBeVisible(); await ctx.close();
});
test('H-08 zablokowana pamięć: PDF i tak powstaje', async ({ page }) => {
  await page.addInitScript(() => { Storage.prototype.setItem = () => { throw new DOMException('', 'QuotaExceededError'); }; });
  await page.addInitScript((s) => { const g = Storage.prototype.getItem; Storage.prototype.getItem = function (k) { return k === 'z15.state' ? s : g.call(this, k); }; }, JSON.stringify(baseState()));
  await page.clock.setFixedTime(new Date('2027-01-07T10:00:00+01:00')); await page.goto('./'); await toForm(page, '2027-01-07'); await create(page); await expect(page.getByText(/Przeglądarka nie pozwala zapisać danych/)).toBeVisible();
});
test('H-09 dwie karty: zmiana z jednej widoczna w drugiej', async ({ page, context }) => {
  await open(page, baseState()); const b = await context.newPage(); await b.goto('./#/dane/ty'); await b.getByLabel('Telefon', { exact: true }).fill('111'); await at(page, '#/dane/ty'); await expect(page.getByLabel('Telefon', { exact: true })).toHaveValue('111');
});
test('H-12 usuń wszystko', async ({ page }) => {
  await open(page, baseState()); await at(page, '#/dane/kopia'); await page.getByRole('button', { name: 'Usuń wszystko' }).click(); await page.getByRole('button', { name: 'Tak, usuń wszystko' }).click();
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('z15')))).toEqual([]);
});
test('I12 zapis z nowszej wersji nie jest nadpisywany', async ({ page }) => {
  await open(page, { ...baseState(), version: 3 } as unknown as ReturnType<typeof baseState>); await expect(page.getByText(/z\snowszej wersji/)).toBeVisible(); await at(page, '#/dane/ty'); await page.getByLabel('Telefon', { exact: true }).fill('1'); expect((await stored(page)).version).toBe(3);
});
test('C6 usunięcie rodzica uprzedza o jego wpisach', async ({ page }) => {
  await open(page, baseState({ manual: [manual({ days: { a: 5, b: 0, c: 0 } })] })); await at(page, '#/dane/dzieci'); await page.getByRole('button', { name: 'Usuń osobę' }).click(); await page.getByRole('button', { name: /razem z\swpisami dni: 1/ }).click(); expect((await stored(page)).manual).toEqual([]);
});
