import { expect, test, type Page } from '@playwright/test';
import { makePesel } from '../helpers/ids';
import { PESEL, baseState, child } from '../helpers/state';
import { at, create, dialog, done, field, gaps, open, openPart, stored, toForm, warnings, setPeriod, to } from './helpers';

const show = (page: Page, n: number) => page.getByRole('button', { name: `Strona ${n}`, exact: true }).click();
const clear = (page: Page, label: string) => page.locator('.field', { has: page.getByLabel(label, { exact: true }) }).getByRole('button', { name: 'Wyczyść' });
const id = (pesel: string) => ({ pesel, birthDate: '' as const, document: '' });

test('H-30 Dane: ten sam PESEL u dwóch osób, zły wiek i płeć widać przy polu', async ({ page }) => {
  await open(page, baseState()); await at(page, '#/dane/dzieci'); const kid = page.locator('[data-child=ola]'), other = page.getByRole('region', { name: 'Drugi rodzic', exact: true });
  await other.getByLabel('PESEL', { exact: true }).fill(PESEL.ola); await expect(other.locator('.judge')).toHaveText('Ten sam PESEL ma już ktoś inny: Ola (dziecko).'); await expect(kid.locator('.judge')).toHaveText(/ma już ktoś inny: Ewa/);
  await other.getByLabel('PESEL', { exact: true }).fill(makePesel('2016-03-04')); await expect(other.locator('.judge')).toHaveText(/Ta osoba ma 10 lat.*drugiego rodzica/); await expect(kid.locator('.judge')).toHaveText(/dziewczynka/);
  await kid.getByLabel('PESEL', { exact: true }).fill(makePesel('1989-08-19', '1111')); await expect(kid.locator('.judge')).toHaveText(/ma 37 lat.*dziecka/);
  await kid.getByLabel('PESEL', { exact: true }).fill(makePesel('2020-08-19', '1111')); await kid.getByLabel('Imię').focus(); await expect(kid.getByText(/PESEL dziecka należy do chłopca/)).toBeVisible();
});
test('wniosek: PESEL małżonka taki sam jak dziecka', async ({ page }) => {
  await open(page, baseState({ applicant: { ...baseState().applicant, spouseId: null } })); await toForm(page, '2027-01-07'); await openPart(page, 'spouse'); await dialog(page).getByLabel('PESEL', { exact: true }).fill(PESEL.ola);
  await expect(dialog(page).locator('.judge')).toHaveText('Ten sam PESEL ma już ktoś inny: dziecko.'); await done(page); expect(await warnings(page)).toEqual(expect.arrayContaining(['duplicate-pesel', 'age']));
});
test('H-31 nieznany rodzic i małżonek jako ten rodzic wykluczają się', async ({ page }) => {
  await open(page, baseState()); await toForm(page, '2027-01-07'); await show(page, 3); await field(page, 'parent.unknown').click(); await dialog(page).getByRole('radio', { name: 'Rodzic jest nieznany' }).check(); await done(page);
  expect((await stored(page)).applicant).toMatchObject({ marital: 'married', spouseId: null }); expect(await gaps(page)).toEqual(['spouse']);
  await openPart(page, 'spouse'); await expect(dialog(page).getByRole('radio', { name: /to nie jest rodzic/ })).toBeChecked(); await dialog(page).getByRole('radio', { name: 'Tak, Ewa (drugi rodzic)' }).check(); await expect(dialog(page).getByText(/druk każe zostawić tę część pustą/)).toBeVisible(); await done(page);
  expect((await stored(page)).children[0]).toMatchObject({ otherParentUnknown: false, otherParentId: 'ewa' }); expect(await gaps(page)).toEqual([]);
});
test('H-32 każde pole da się wyczyścić jednym kliknięciem, data też', async ({ page }) => {
  await open(page, baseState()); await at(page, '#/dane/ty');
  for (const label of ['Imię', 'PESEL', 'Numer konta', 'Kod pocztowy', 'Miejscowość']) { const f = page.getByLabel(label, { exact: true }); await expect(f).not.toHaveValue(''); await clear(page, label).click(); await expect(f).toHaveValue(''); await expect(f).toBeFocused(); await expect(clear(page, label)).toBeHidden(); }
  expect((await stored(page)).applicant).toMatchObject({ firstName: '', account: '', identity: { pesel: '' }, address: { city: '', postcode: '' } });
  await at(page, '#/'); await page.getByRole('button', { name: /^Ola/ }).click(); await setPeriod(page, '2027-01-07'); await to(page, 'druk'); await clear(page, 'Data wniosku').click(); await expect(page.getByLabel('Data wniosku', { exact: true })).toHaveValue(''); await show(page, 5); await expect(field(page, 'date')).toHaveText('');
});
test('odpowiedzi da się cofnąć: własna znika, podpowiedziana wraca', async ({ page }) => {
  await open(page, baseState()); await toForm(page, '2027-01-07');
  await openPart(page, 'disability'); await dialog(page).getByRole('button', { name: 'Wyczyść odpowiedź' }).click(); await expect(dialog(page).locator('input:checked')).toHaveCount(0); await done(page); expect(await gaps(page)).toEqual(['disability']);
  await openPart(page, 'payerChange'); await expect(dialog(page).getByRole('button', { name: 'Cofnij moją zmianę' })).toBeHidden(); await dialog(page).getByRole('radio', { name: 'Tak, u poprzedniego był zasiłek opiekuńczy' }).check(); await dialog(page).getByRole('button', { name: 'Cofnij moją zmianę' }).click(); await expect(dialog(page).getByRole('radio', { name: 'Nie', exact: true })).toBeChecked(); await done(page);
  await expect(page.locator('.said [data-group=payerChange]')).toContainText(/nie$/);
});
test('strona 5: dni to tylko cyfry, a krzyżyk znika razem z nimi', async ({ page }) => {
  await open(page, baseState()); await toForm(page, '2027-01-07'); await show(page, 5); await field(page, 'rel2.row.a').click(); const d = dialog(page), days = d.getByLabel('Na dzieci do 14 lat'); await expect(days).toBeFocused();
  await days.pressSequentially('ss'); await expect(days).toHaveValue(''); await expect(field(page, 'rel2.row.a')).toHaveText(''); await days.pressSequentially('7x55'); await expect(days).toHaveValue('75'); await expect(d.getByText(/limit w\stym wierszu to 60 dni/)).toBeVisible(); await expect(field(page, 'rel2.row.a')).toHaveText('✕');
  await clear(page, 'Na dzieci do 14 lat').click(); await expect(field(page, 'rel2.row.a')).toHaveText(''); await days.fill('5'); await d.getByLabel('Imię').fill('Iga'); await d.getByRole('button', { name: 'Wyczyść tę część' }).click(); await expect(d.getByLabel('Imię')).toHaveValue(''); await done(page); expect(await gaps(page)).toEqual([]);
});
test('H-33 miejscowość przy podpisie: z adresu, własna, pusta, na ekranie i w PDF', async ({ page }) => {
  await open(page, baseState()); await toForm(page, '2027-01-07'); await show(page, 5); const place = page.getByLabel('Miejsce podpisania', { exact: true }); await expect(place).toHaveValue('Warszawa'); await expect(field(page, 'date.place')).toHaveText('WARSZAWA');
  await place.fill('Żory'); await expect(field(page, 'date.place')).toHaveText('ŻORY'); expect((await create(page)).pieces.filter((p) => p.page === 5).map((p) => p.text)).toContain('ŻORY'); expect((await stored(page)).applicant.address.city).toBe('Warszawa');
});
test('H-34 strony 6–9 druku są pod ręką, ale nie w PDF', async ({ page }, info) => {
  const phone = info.project.name.endsWith('telefon'), next = page.locator('.turn button').last(); await open(page, baseState()); await toForm(page, '2027-01-07');
  if (phone) { await page.getByRole('button', { name: 'Informacja ZUS (4 strony)' }).click(); await next.click(); await expect(page.locator('.turn')).toContainText('Informacja, strona 7'); } else await show(page, 7);
  await expect(page.getByText('Nie trafia do Twojego PDF')).toBeVisible(); await expect(page.locator('.layer .f')).toHaveCount(0); await expect.poll(() => page.locator('.sheet img').evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(100);
  await expect(page.getByRole('link', { name: /Otwórz pusty druk ZUS/ })).toHaveAttribute('href', /z15.*\.pdf$/); if (phone) { await next.click(); await next.click(); await expect(page.locator('.turn')).toContainText('Informacja, strona 9'); } else await show(page, 9); await page.getByRole('button', { name: 'Wróć do wniosku' }).click(); await expect(page.locator('.turn')).toContainText('Strona 1 z 5'); expect((await create(page)).pages).toBe(5);
});
test('kod i telefon przyjmują tylko to, co ma sens', async ({ page }) => {
  await open(page, baseState()); await at(page, '#/dane/ty'); const code = page.getByLabel('Kod pocztowy'), phone = page.getByLabel('Telefon', { exact: true });
  await code.fill(''); await code.pressSequentially('4a3x100'); await expect(code).toHaveValue('43-100'); await code.evaluate((e: HTMLInputElement) => e.setSelectionRange(3, 3)); await page.keyboard.press('Backspace'); await expect(code).toHaveValue('41-00');
  await phone.pressSequentially('+48 6oo 700'); await expect(phone).toHaveValue('+48 6 700'); await page.getByLabel('Państwo').fill('Niemcy'); await code.fill('AB1 2CD'); await expect(code).toHaveValue('AB1 2CD');
});
test('zaznaczenie obejmuje podpis pod polem', async ({ page }, info) => {
  test.skip(info.project.name.endsWith('telefon'), 'na telefonie okienko leży na dole'); await open(page, baseState({ children: [child({ identity: id(PESEL.ola) })] })); await toForm(page, '2027-01-07'); await show(page, 5); await field(page, 'rel2.caregiverRelation').click();
  const spot = (await page.locator('.spot').boundingBox())!, s = (await page.locator('.sheet').boundingBox())!; expect(((s.y + s.height - spot.y - spot.height) / s.height) * 841.89).toBeCloseTo(393.1, 0);
});
test('dni kalendarzowe są nazwane po imieniu', async ({ page }) => { await open(page, baseState()); await page.getByRole('button', { name: /^Ola/ }).click(); await expect(page.getByText(/dni kalendarzowe, więc także weekendy/)).toBeVisible(); await at(page, '#/pomoc/weekendy'); await expect(page.getByText(/kalendarzowe, a\snie robocze/)).toBeVisible(); });
