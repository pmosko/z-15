import { expect, test } from '@playwright/test';
import { baseState, child } from '../helpers/state';
import { answer, create, dialog, open, openPart, setPeriod, next, stored, toForm } from './helpers';

test('zdrowe dziecko: po PDF pytamy o powód, a odpowiedź zostaje tylko na ekranie', async ({ page }) => {
  await open(page, baseState()); await page.getByRole('button', { name: /^Ola/ }).first().click(); await answer(page, 'Powód opieki', 'Dziecko jest zdrowe, ale np. zamknięto przedszkole lub szkołę').check(); await setPeriod(page, '2027-01-07'); await next(page); await create(page);
  const ask = 'Dlaczego opiekujesz się zdrowym dzieckiem?', papers = page.locator('.papers li'); await expect(papers).toHaveCount(0); const before = JSON.stringify(await stored(page));
  await answer(page, ask, 'Zamknięto żłobek, przedszkole lub szkołę').check(); await expect(papers).toHaveText([/^Twoje oświadczenie/]);
  await answer(page, ask, 'Dziecko jest w izolacji').check(); await expect(papers).toHaveText([/^decyzja/]); expect(JSON.stringify(await stored(page))).toBe(before);
});
test('chore dziecko od 14 lat z orzeczeniem: na liście jest też orzeczenie', async ({ page }) => {
  const b = baseState(), ola = { ...child(), identity: { pesel: '', birthDate: '2011-03-04', document: 'AB 123456' } };
  await open(page, { ...b, children: [ola] } as never); await toForm(page, '2027-01-07'); await openPart(page, 'disability'); await dialog(page).getByRole('radio', { name: 'Tak' }).check(); await page.keyboard.press('Escape'); await create(page);
  await expect(page.locator('.papers li').last()).toHaveText(/^orzeczenie o\sniepełnosprawności/);
});
test('profil drugiego rodzica powstaje po kliknięciu, a wnioskodawca się nie zmienia', async ({ page }) => {
  await open(page, baseState()); await toForm(page, '2027-01-07'); await create(page); expect((await stored(page)).profiles ?? []).toHaveLength(0); const me = (await stored(page)).applicant.firstName;
  await page.getByRole('button', { name: 'Utwórz profil: Ewa' }).click(); await expect(page.getByText(/^Profil gotowy: Ewa/)).toBeFocused(); const s = await stored(page); expect(s.profiles).toHaveLength(1); expect(s.applicant.firstName).toBe(me); expect(s.applications).toHaveLength(1);
  await expect(page.getByRole('button', { name: 'Pobierz PDF jeszcze raz' })).toBeVisible(); await page.getByRole('link', { name: 'Wróć na start' }).click(); await expect(page.getByRole('group', { name: 'Kto składa wniosek?' }).getByRole('radio', { name: /^Ewa/ })).toBeVisible();
});
test('miejsce podpisania podpowiada miasta, a przyciski stron mają stałe miejsca', async ({ page }) => {
  await open(page, baseState()); await toForm(page, '2027-01-07'); await page.getByLabel('Miejsce podpisania', { exact: true }).fill(''); await page.getByLabel('Miejsce podpisania', { exact: true }).pressSequentially('Ryb'); await page.getByRole('option', { name: 'Rybnik' }).click();
  await expect(page.getByLabel('Miejsce podpisania', { exact: true })).toHaveValue('Rybnik'); expect((await stored(page)).applicant.address.city).not.toBe('Rybnik');
  const turn = page.locator('.turn'), x = async (name: string) => (await turn.getByRole('button', { name }).boundingBox())!; const row = (await turn.boundingBox())!;
  await turn.scrollIntoViewIfNeeded(); await expect(turn).toBeVisible(); const a = await x('Strona 2 →'); expect(Math.abs(a.x + a.width - row.x - row.width)).toBeLessThan(2);
  await turn.getByRole('button', { name: 'Strona 2 →' }).click(); const [l, r] = [await x('← Strona 1'), await x('Strona 3 →')]; expect(Math.abs(l.x - row.x)).toBeLessThan(2); expect(Math.abs(r.x + r.width - row.x - row.width)).toBeLessThan(2); expect(Math.abs(l.y - r.y)).toBeLessThan(2);
});
