import { expect, test } from '@playwright/test';
import { ACCOUNT, baseState, child } from '../helpers/state';
import { at, dialog, field, first, gaps, next, open, stored } from './helpers';

test('konto: tylko cyfry, w grupach, najwyżej 26', async ({ page }) => {
  await open(page, baseState({ applicant: { ...baseState().applicant, account: '' } })); await at(page, '#/dane/ty'); const box = page.getByLabel('Numer konta'), card = page.getByRole('region', { name: 'Konto do wypłaty' });
  await box.pressSequentially('12ab3456s7890'); await expect(box).toHaveValue('12 3456 7890'); await expect(card.getByText('Wpisano 10 z 26 cyfr')).toBeVisible();
  await box.fill(`PL${ACCOUNT}`); await expect(box).toHaveValue(ACCOUNT.replace(/^(..)(.{4})(.{4})(.{4})(.{4})(.{4})(.{4})$/, '$1 $2 $3 $4 $5 $6 $7')); expect((await stored(page)).applicant.account).toBe(ACCOUNT);
  await box.fill(''); await box.pressSequentially('4'.repeat(40)); expect((await box.inputValue()).replaceAll(' ', '')).toHaveLength(26);
});
test('konto: poprawka w środku nie rzuca kursorem na koniec', async ({ page }) => {
  await open(page, baseState({ applicant: { ...baseState().applicant, account: '' } })); await at(page, '#/dane/ty'); const box = page.getByLabel('Numer konta'); await box.pressSequentially('1234567890'); await box.evaluate((e: HTMLInputElement) => e.setSelectionRange(4, 4)); await page.keyboard.type('00'); await expect(box).toHaveValue('12 3004 5678 90'); expect(await box.evaluate((e: HTMLInputElement) => e.selectionStart)).toBe(6);
  await box.evaluate((e: HTMLInputElement) => e.setSelectionRange(3, 3)); await page.keyboard.press('Backspace'); await expect(box).toHaveValue('13 0045 6789 0');
});
test('konto zagraniczne nie zamienia się po cichu w inny numer', async ({ page }) => {
  await open(page, baseState()); await at(page, '#/dane/ty'); const box = page.getByLabel('Numer konta'); await box.fill('DE89370400440532013000'); await expect(box).toHaveValue(''); await expect(page.getByText(/mieści tylko polski numer konta/)).toBeVisible(); expect((await stored(page)).applicant.account).toBe('');
});
test('PESEL i NIP też przyjmują tylko cyfry', async ({ page }) => {
  await open(page, baseState()); await at(page, '#/dane/ty'); await page.getByLabel('PESEL', { exact: true }).fill('90a05 17-1111'); await expect(page.getByLabel('PESEL', { exact: true })).toHaveValue('90051711' + '11'); await at(page, '#/dane/pracodawca'); await page.getByLabel('NIP pracodawcy').fill('123-456-78-54x'); await expect(page.getByLabel('NIP pracodawcy')).toHaveValue('123 456 78 54'); expect((await stored(page)).payer.nip).toBe('1234567854');
});
test('pokrewieństwo: gotowe odpowiedzi albo własna', async ({ page }) => {
  await open(page, baseState()); await at(page, '#/dane/dzieci'); const g = page.getByRole('group', { name: 'Stopień pokrewieństwa' }); await expect(g.getByRole('radio', { name: 'córka' })).toBeChecked(); await expect(g.locator('.option')).toHaveText(['syn', 'córka', 'pasierb', 'pasierbica', 'dziecko w rodzinie zastępczej', 'Inne, wpiszę']);
  await g.getByRole('radio', { name: 'Inne, wpiszę' }).check(); await page.getByLabel('Wpisz stopień pokrewieństwa').fill('wnuczka'); expect((await stored(page)).children[0]!.relationship).toBe('wnuczka'); await expect(page.getByText(/do 14 dni w roku/)).toBeVisible();
  await page.reload(); await expect(g.getByRole('radio', { name: 'Inne, wpiszę' })).toBeChecked(); await expect(page.getByLabel('Wpisz stopień pokrewieństwa')).toHaveValue('wnuczka');
});
test('małżonek jako rodzic dziecka da się wybrać, zanim wpisano jego dane', async ({ page }) => {
  await open(page); await first(page).fill('2027-01-07'); await next(page); await page.getByRole('region', { name: 'Dziecko', exact: true }).getByLabel('Imię').fill('Ola'); await next(page);
  await page.getByRole('radio', { name: 'Tak, drugi rodzic dziecka' }).check(); const s = await stored(page); expect(s.parents).toHaveLength(1); expect(s.applicant).toMatchObject({ marital: 'married', spouseId: s.parents[0]!.id }); expect(s.children[0]!.otherParentId).toBe(s.parents[0]!.id);
  await next(page); expect(await gaps(page)).toContain('parent'); expect(await gaps(page)).not.toContain('spouse');
});
test('kreator: Zacznij od nowa czyści wniosek, a na życzenie też wpisane dane', async ({ page }) => {
  await open(page); await first(page).fill('2027-01-07'); await next(page); await page.getByRole('region', { name: 'Dziecko', exact: true }).getByLabel('Imię').fill('Ola');
  await page.getByRole('button', { name: 'Zacznij od nowa' }).click(); await dialog(page).getByRole('button', { name: 'Wróć do niedokończonego' }).click(); await expect(page.getByText('Krok 2 z 4')).toBeVisible();
  await page.getByRole('button', { name: 'Zacznij od nowa' }).click(); await dialog(page).getByRole('button', { name: 'Wyczyść też wpisane dane' }).click(); await expect(first(page)).toHaveValue(''); expect(await page.evaluate(() => localStorage.getItem('z15.state'))).toBeNull(); await next(page); await expect(page.getByRole('region', { name: 'Dziecko', exact: true }).getByLabel('Imię')).toHaveValue('');
});
test('kreator przy zapisanych danych czyści tylko wniosek', async ({ page }) => {
  await open(page, baseState()); await page.getByRole('button', { name: /^Ola/ }).click(); await first(page).fill('2027-01-07'); await page.getByRole('button', { name: 'Zacznij od nowa' }).click(); await expect(dialog(page).getByRole('button', { name: /wpisane dane/ })).toHaveCount(0); await dialog(page).getByRole('button', { name: 'Porzuć i zacznij nowy' }).click(); await expect(page.getByRole('heading', { name: 'Na kogo dziś wniosek?' })).toBeVisible(); expect((await stored(page)).children).toHaveLength(1);
});
test('okienko nie zasłania części, której dotyczy, a ona jest zaznaczona', async ({ page }, info) => {
  test.skip(info.project.name.endsWith('telefon'), 'na telefonie okienko leży na dole'); await open(page, baseState({ children: [child()] }));
  for (const [w, h] of [[1280, 800], [1920, 1080], [900, 700]] as const) {
    await page.setViewportSize({ width: w, height: h }); await at(page, '#/'); await page.getByRole('button', { name: /^Ola/ }).click(); if (await dialog(page).count()) await dialog(page).getByRole('button', { name: 'Porzuć i zacznij nowy' }).click(); await first(page).fill('2027-01-07'); await next(page); const lefts = new Set<number>();
    for (const [n, key] of [[1, 'me.lastName'], [2, 'child.lastName'], [3, 'parent.received.no'], [3, 'decl.payer.yes'], [5, 'notes']] as const) {
      await page.getByRole('button', { name: `Strona ${n}` }).click(); await field(page, key).click(); await expect(page.locator('.spot')).toBeVisible();
      const d = (await dialog(page).boundingBox())!, s = (await page.locator('.spot').boundingBox())!, f = (await field(page, key).boundingBox())!; lefts.add(Math.round(d.x));
      expect(d.x + d.width, `${w} ${key}`).toBeLessThanOrEqual(s.x + 1); expect(d.y).toBeGreaterThanOrEqual(0); expect(d.y + d.height).toBeLessThanOrEqual(h); expect(f.x).toBeGreaterThanOrEqual(s.x - 1); expect(f.x + f.width).toBeLessThanOrEqual(s.x + s.width + 1);
      await page.keyboard.press('Escape'); await expect(page.locator('.spot')).toHaveCount(0);
    }
    expect(lefts.size, 'zawsze w tym samym miejscu').toBe(1);
  }
});
test('okresy są osobnymi kartami, daty obok siebie, usuwanie dotyczy właściwego', async ({ page }) => {
  await open(page, baseState()); await page.getByRole('button', { name: /^Ola/ }).click(); await expect(page.getByRole('button', { name: /Usuń okres/ })).toHaveCount(0); await first(page).fill('2027-01-04'); const add = page.getByRole('button', { name: '+ Dodaj kolejny okres' });
  for (const [n, d] of [[2, '2027-01-11'], [3, '2027-01-18']] as const) { await add.click(); await page.getByRole('group', { name: `Okres ${n}` }).getByLabel('Pierwszy dzień').fill(d); }
  const g = page.getByRole('group', { name: 'Okres 2' }), a = (await g.getByLabel('Pierwszy dzień').boundingBox())!, b = (await g.getByLabel('Ostatni dzień').boundingBox())!; expect(Math.abs(a.y - b.y)).toBeLessThan(2); expect((await g.boundingBox())!.height).toBeLessThan(230);
  await page.getByRole('button', { name: 'Usuń okres 2' }).click(); await expect(page.getByRole('group', { name: /^Okres/ })).toHaveCount(2); await expect(page.getByRole('group', { name: 'Okres 2' }).getByLabel('Pierwszy dzień')).toHaveValue('2027-01-18'); await expect(page.locator('.year .total')).toHaveText('2 z 60');
  await page.getByRole('button', { name: 'Usuń okres 1' }).click(); await expect(page.getByRole('group', { name: /^Okres/ })).toHaveCount(0); await expect(first(page)).toHaveValue('2027-01-18');
});
