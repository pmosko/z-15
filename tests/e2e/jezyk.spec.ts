import { expect, test } from '@playwright/test';
import { baseState, child } from '../helpers/state';
import { answer, at, dialog, done, next, open, openPart, setPeriod, to, toForm } from './helpers';
import { makePesel } from '../helpers/ids';

test('zmiana pracodawcy: to samo pytanie w kreatorze i na druku, a podpowiedź mówi, co będzie na druku', async ({ page }) => {
  await open(page); await setPeriod(page, '2027-01-07'); await to(page, 'zmiana-pracodawcy'); const ask = 'Czy w 2027 r. zmienił się Twój pracodawca?';
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/^Czy w\s2027 r\. zmienił się Twój pracodawca\?$/); await expect(answer(page, ask, 'Nie')).toBeChecked(); await expect(page.getByText(/^Na razie zaznaczyliśmy odpowiedź za Ciebie/)).toBeVisible();
  await answer(page, ask, 'Tak, ale u poprzedniego nie było zasiłku opiekuńczego').check(); await expect(page.getByText(/^Na druku zaznaczymy NIE/)).toBeVisible(); await expect(page.getByText(/^Na razie zaznaczyliśmy/)).toBeHidden();
  await answer(page, ask, 'Tak, u poprzedniego był zasiłek opiekuńczy').check(); await expect(page.getByRole('group', { name: 'Ile dni zasiłku opiekuńczego było u poprzedniego pracodawcy?' })).toBeVisible(); await expect(page.getByText(/^Na druku zaznaczymy NIE/)).toBeHidden();
  await page.getByRole('button', { name: 'Cofnij moją zmianę' }).click(); await expect(answer(page, ask, 'Nie')).toBeChecked(); await next(page); await openPart(page, 'payerChange'); await expect(answer(page, ask, 'Nie')).toBeChecked();
});
test('opieka nad małżonkiem: nie pytamy, czy ktoś ma małżonka', async ({ page }) => {
  const b = baseState(), ewa = { ...child(), id: 'zona', firstName: 'Iga', lastName: 'Nowak', identity: { pesel: makePesel('1990-05-06', '5524'), birthDate: null, document: '' }, relative: true as const, relationship: 'żona', otherParentId: null, otherParentUnknown: false };
  await open(page, { ...b, children: [ewa], applicant: { ...b.applicant, marital: 'married', spouseId: null } } as never); await toForm(page, '2027-01-07', '2027-01-07', /^Iga/); await openPart(page, 'spouse');
  await expect(dialog(page).getByText(/^Opiekujesz się małżonkiem/)).toBeVisible(); await expect(dialog(page).getByRole('group', { name: 'Czy masz męża lub żonę?' })).toBeHidden();
});
test('zdrowe dziecko: bez numeru zwolnienia, a brak dni jest nazwany na liście', async ({ page }) => {
  await open(page, baseState()); await page.getByRole('button', { name: /^Ola/ }).first().click(); const more = page.getByRole('button', { name: /numer zwolnienia/ }); await expect(more).toBeVisible();
  await answer(page, 'Powód opieki', 'Dziecko jest zdrowe, ale np. zamknięto przedszkole lub szkołę').check(); await expect(more).toBeHidden(); await setPeriod(page, '2027-01-07'); await next(page);
  await openPart(page, 'parentCare'); await expect(dialog(page).getByText(/^Zaznaczyliśmy „Nie”/)).toBeVisible(); await dialog(page).getByRole('radio', { name: 'Tak' }).check(); await done(page); await expect(page.locator('.todo')).toContainText('Zasiłek drugiego rodzica: podaj dni');
});
test('po pobraniu PDF widać treść ostrzeżeń, a nie tylko ich liczbę', async ({ page }) => {
  await open(page, baseState()); await toForm(page, '2027-01-07'); await openPart(page, 'payerChange'); await page.keyboard.press('Escape'); await at(page, '#/dane/pracodawca'); await page.getByLabel('NIP pracodawcy').fill('1234567890'); await page.goBack();
  const wait = page.waitForEvent('download'); await page.getByRole('button', { name: /^Pobierz (PDF$|mimo)/ }).click(); await wait; await expect(page.locator('.incomplete li').filter({ hasText: 'ten numer jest błędny' })).toBeVisible();
});
