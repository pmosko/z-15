import { expect, test } from '@playwright/test';
import { ACCOUNT, baseState, child } from '../helpers/state';
import { at, dialog, field, first, gaps, next, skipDays, open, stored, to, toDays } from './helpers';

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
  await open(page, baseState()); await at(page, '#/dane/dzieci'); const g = page.getByRole('group', { name: 'Kim jest dla Ciebie to dziecko?' }); await expect(g.getByRole('radio', { name: 'córka' })).toBeChecked(); await expect(g.locator('.option')).toHaveText(['syn', 'córka', 'pasierb', 'pasierbica', 'dziecko w rodzinie zastępczej', 'ktoś inny, wpiszę']);
  await g.getByRole('radio', { name: 'ktoś inny, wpiszę' }).check(); await page.getByLabel('Wpisz, kim jest dla Ciebie').fill('wnuczka'); expect((await stored(page)).children[0]!.relationship).toBe('wnuczka'); await expect(page.getByText(/do 14 dni w\sroku/)).toBeVisible();
  await page.reload(); await expect(g.getByRole('radio', { name: 'ktoś inny, wpiszę' })).toBeChecked(); await expect(page.getByLabel('Wpisz, kim jest dla Ciebie')).toHaveValue('wnuczka');
});
test('małżonek jako rodzic dziecka da się wybrać, zanim wpisano jego dane', async ({ page }) => {
  await open(page); await next(page); await first(page).fill('2027-01-07'); await to(page, 'dziecko'); await page.getByRole('region', { name: 'Dziecko', exact: true }).getByLabel('Imię').fill('Ola'); await to(page, 'malzonek');
  await page.getByRole('radio', { name: 'Tak, drugi rodzic dziecka' }).check(); const s = await stored(page); expect(s.parents).toHaveLength(1); expect(s.applicant).toMatchObject({ marital: 'married', spouseId: s.parents[0]!.id }); expect(s.children[0]!.otherParentId).toBe(s.parents[0]!.id);
  await to(page, 'druk'); expect(await gaps(page)).toContain('parent'); expect(await gaps(page)).not.toContain('spouse');
});
test('kreator: Zacznij od nowa czyści wniosek, a na życzenie też wpisane dane', async ({ page }) => {
  await open(page); await next(page); await first(page).fill('2027-01-07'); await to(page, 'dziecko'); await page.getByRole('region', { name: 'Dziecko', exact: true }).getByLabel('Imię').fill('Ola');
  await page.getByRole('button', { name: 'Zacznij od nowa' }).click(); await dialog(page).getByRole('button', { name: 'Wróć do niedokończonego' }).click(); await expect(page.getByText(/Pytanie 3 z/)).toBeVisible();
  await page.getByRole('button', { name: 'Zacznij od nowa' }).click(); await dialog(page).getByRole('button', { name: 'Wyczyść też wpisane dane' }).click(); await toDays(page); await expect(first(page)).toHaveValue(''); expect(await page.evaluate(() => localStorage.getItem('z15.state'))).toBeNull(); await skipDays(page); await expect(page.getByRole('region', { name: 'Dziecko', exact: true }).getByLabel('Imię')).toHaveValue('');
});
test('kreator przy zapisanych danych czyści tylko wniosek', async ({ page }) => {
  await open(page, baseState()); await page.getByRole('button', { name: /^Ola/ }).click(); await first(page).fill('2027-01-07'); await page.getByRole('button', { name: 'Zacznij od nowa' }).click(); await expect(dialog(page).getByRole('button', { name: /wpisane dane/ })).toHaveCount(0); await dialog(page).getByRole('button', { name: 'Porzuć i zacznij nowy' }).click(); await expect(page.getByRole('heading', { name: 'Na kogo składasz wniosek?' })).toBeVisible(); expect((await stored(page)).children).toHaveLength(1);
});
test('okienko nie zasłania części, której dotyczy, a ona jest zaznaczona', async ({ page }, info) => {
  test.skip(info.project.name.endsWith('telefon'), 'na telefonie okienko leży na dole'); await open(page, baseState({ children: [child()] }));
  for (const [w, h] of [[1280, 800], [1920, 1080], [900, 700]] as const) {
    await page.setViewportSize({ width: w, height: h }); await at(page, '#/'); await page.getByRole('button', { name: /^Ola/ }).click(); if (await dialog(page).count()) await dialog(page).getByRole('button', { name: 'Porzuć i zacznij nowy' }).click(); await first(page).fill('2027-01-07'); await next(page); const lefts = new Set<number>();
    for (const [n, key] of [[1, 'me.lastName'], [2, 'child.lastName'], [3, 'parent.received.no'], [3, 'decl.payer.yes'], [5, 'notes']] as const) {
      await page.getByRole('button', { name: `Strona ${n}`, exact: true }).click(); await field(page, key).click(); await expect(page.locator('.spot')).toBeVisible();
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
test('PESEL oceniany od razu, także w Danych: płeć i data albo co poprawić', async ({ page }) => {
  await open(page, baseState()); await at(page, '#/dane/ty'); const card = page.getByRole('region', { name: 'Ty', exact: true }), box = card.getByLabel('PESEL', { exact: true }), note = card.locator('.judge');
  await expect(note).toHaveText('♂ mężczyzna, ur. 17.05.1990'); await box.fill('23333333333'); await expect(note).toHaveText(/datę, której nie ma w\skalendarzu/); await expect(note).toHaveClass(/bad/); await expect(box).toHaveAttribute('aria-invalid', 'true');
  await box.fill('900517'); await expect(note).toHaveCount(0); await box.blur(); await expect(note).toHaveText('PESEL powinien mieć 11 cyfr, a wpisano 6.');
  await at(page, '#/dane/dzieci'); await expect(page.locator('[data-child=ola] .judge')).toHaveText('♀ dziewczynka, ur. 01.06.2021');
});
test('konto: suma kontrolna i nazwa banku', async ({ page }) => {
  await open(page, baseState()); await at(page, '#/dane/ty'); const box = page.getByLabel('Numer konta'), note = page.getByRole('region', { name: 'Konto do wypłaty' }).locator('.judge'); await expect(note).toHaveText('✓ Numer poprawny: NBP');
  await box.fill('12' + '2'.repeat(24)); await expect(note).toHaveText(/jest błędny/);
  await at(page, '#/dane/pracodawca'); await expect(page.locator('.judge')).toHaveText('✓ Numer poprawny'); await page.getByLabel('NIP pracodawcy').fill('1234567855'); await expect(page.locator('.judge')).toHaveText(/NIP: ten numer jest błędny/);
});
test('błędny PESEL jest na czerwono na druku, a „Pokaż” do niego prowadzi', async ({ page }) => {
  await open(page, baseState({ children: [child({ identity: { pesel: '23333333333', birthDate: '', document: '' } })] })); await page.getByRole('button', { name: /^Ola/ }).click(); await first(page).fill('2027-01-07'); await next(page); await page.getByRole('button', { name: 'Strona 2', exact: true }).click();
  await expect(field(page, 'child.pesel')).toHaveClass(/wrong/); await expect(field(page, 'child.pesel')).toHaveAttribute('aria-label', /do poprawy/); await expect(page.locator('.said [data-group=shared]')).toContainText('czeka na PESEL dziecka');
  await page.locator('.said [data-group=shared]').click(); await expect(dialog(page).getByText(/wyliczymy, gdy podasz poprawny PESEL/)).toBeVisible(); await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Pokaż na druku: PESEL dziecka' }).click(); await dialog(page).getByLabel('PESEL', { exact: true }).fill(baseState().children[0]!.identity.pesel); await page.keyboard.press('Escape'); await expect(field(page, 'child.pesel')).not.toHaveClass(/wrong/); await expect(page.locator('.said [data-group=shared]')).toContainText('NIE'); expect(await gaps(page)).toEqual([]);
});
test('dni małżonka spoza rodziców od razu wchodzą do licznika', async ({ page }) => {
  await open(page, baseState({ applicant: { ...baseState().applicant, spouseId: null } })); await page.getByRole('button', { name: /^Ola/ }).click(); await first(page).fill('2027-01-07'); await next(page); await expect(page.locator('.year .total')).toHaveText('1 z 60');
  await page.locator('.todo [data-group=spouse]').click(); await expect(dialog(page).getByText(/Limit dni jest wspólny dla całej rodziny/)).toBeVisible(); await dialog(page).getByRole('group', { name: /małżonek.* dostał/ }).getByRole('radio', { name: 'Tak' }).check(); await dialog(page).getByLabel('Na dzieci do 14 lat').fill('5'); await page.keyboard.press('Escape'); await expect(page.locator('.year .total')).toHaveText('6 z 60');
});
test('dymek przy przycisku: mysz i klawiatura, a w okienku nie jest ucięty', async ({ page }, info) => {
  test.skip(info.project.name.endsWith('telefon'), 'dymki są dla myszy i klawiatury'); await open(page, baseState()); await page.getByRole('button', { name: /^Ola/ }).click(); const b = page.getByRole('button', { name: '+ Dodaj numer zwolnienia' }), t = page.getByRole('tooltip');
  await b.hover(); await expect(t).toHaveText(/jeśli pamiętasz/); const over = (await t.boundingBox())!, day = (await first(page).boundingBox())!; expect(over.x > day.x + day.width || over.y > day.y + day.height || over.x + over.width < day.x || over.y + over.height < day.y || over.x > (await b.boundingBox())!.x + 100).toBe(true); expect(over.y + over.height).toBeLessThan(800); await expect(b).toHaveAccessibleDescription(/jeśli pamiętasz/); await page.mouse.move(2, 2); await expect(t).toBeHidden(); await last5(page); await expect(page.getByRole('button', { name: '+ Dodaj kolejny okres' })).toBeFocused(); await expect(t).toHaveText(/opieka miała przerwę/);
  const r = (await t.boundingBox())!; expect(r.x).toBeGreaterThanOrEqual(0); expect(r.y).toBeGreaterThanOrEqual(0);
});
const last5 = async (page: import('@playwright/test').Page) => { await page.getByRole('button', { name: '+ Dodaj numer zwolnienia' }).focus(); await page.keyboard.press('Tab'); };
test('przewijane okienko: nagłówek i „Gotowe” zawsze widać, pasek nie dotyka ramki', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 520 }); await open(page, baseState()); await page.getByRole('button', { name: /^Ola/ }).click(); await first(page).fill('2027-01-07'); await next(page); await page.getByRole('button', { name: 'Strona 2', exact: true }).click(); await field(page, 'child.relationship').click(); const d = dialog(page), box = (await d.boundingBox())!, s = (await d.locator('.scroll').boundingBox())!;
  expect(await d.locator('.scroll').evaluate((e) => e.scrollHeight > e.clientHeight)).toBe(true); expect(s.y - box.y).toBeGreaterThan(30); expect(box.y + box.height - (s.y + s.height)).toBeGreaterThan(40); await expect(d.getByRole('heading', { name: 'Dziecko' })).toBeInViewport(); await expect(d.getByRole('button', { name: 'Gotowe' })).toBeInViewport();
});
