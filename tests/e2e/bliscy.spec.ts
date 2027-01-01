import { expect, test, type Page } from '@playwright/test';
import { makePesel } from '../helpers/ids';
import { ACCOUNT, NIP, PESEL, baseState, child, record } from '../helpers/state';
import { answer, at, create, dialog, field, first, fits, gaps, next, open, openPart, stored, to, issues } from './helpers';

const card = (page: Page, name: string) => page.getByRole('region', { name, exact: true });
const MUM = makePesel('1955-03-04', '5524');
const fillPerson = async (page: Page, box: string, first: string, last: string, pesel: string) => { const b = card(page, box); await b.getByLabel('Imię').fill(first); await b.getByLabel('Nazwisko').fill(last); await b.getByLabel('PESEL', { exact: true }).fill(pesel); };

test('W-18 pierwszy wniosek na mamę: od pustej przeglądarki do PDF', async ({ page }) => {
  await open(page); await answer(page, 'Kim się opiekujesz?', 'Kimś innym z rodziny').check(); await expect(page.getByRole('group', { name: 'Powód opieki' })).toHaveCount(0); await expect(page.getByText(/Pytanie 1 z/)).toBeVisible();
  await next(page); await first(page).fill('2027-01-07'); await next(page); await expect(page.getByRole('heading', { level: 1 })).toHaveText('Osoba pod opieką');
  for (const gone of ['Orzeczenie dziecka', 'Drugi rodzic', 'Zasiłek drugiego rodzica']) await expect(card(page, gone)).toHaveCount(0);
  await page.getByLabel('Kim jest dla Ciebie?').selectOption('matka'); await fillPerson(page, 'Osoba pod opieką', 'Zofia', 'Kowalska', MUM); await next(page); await answer(page, /kto z\sTobą mieszka/, 'Nie').check(); expect(await fits(page)).toBe(true); await next(page); await expect(page.getByRole('radio', { name: 'Tak, drugi rodzic dziecka' })).toHaveCount(0); await page.getByRole('radio', { name: 'Nie', exact: true }).check(); await to(page, 'ty');
  await fillPerson(page, 'Twoje dane', 'Adam', 'Kowalski', PESEL.me); await next(page); const home = card(page, 'Adres i telefon'); await home.getByLabel('Numer domu').fill('3'); await home.getByLabel('Kod pocztowy').fill('00-950'); await home.getByLabel('Miejscowość').fill('Warszawa');
  await next(page); await card(page, 'Konto do wypłaty').getByLabel('Numer konta').fill(ACCOUNT); await next(page);
  await page.getByLabel('Nazwa pracodawcy', { exact: true }).fill('Firma Testowa'); await page.getByLabel('NIP pracodawcy', { exact: true }).fill(NIP); await to(page, 'druk');
  await expect(page.getByRole('heading', { name: 'Wszystko wypełnione' })).toBeVisible(); await expect(page.locator('.said')).toContainText('Wspólne gospodarstwo z tą osobąTAK'); await expect(page.locator('.said')).not.toContainText('orzeczenie');
  const pdf = await create(page); expect(pdf.name).toBe('20270107_Z-15_ZOFIA.pdf'); expect(pdf.text).toContain('MATKA'); const s = await stored(page); expect(s.children[0]).toMatchObject({ relative: true, relationship: 'matka' }); expect(s.applications[0]!.draft.kind).toBe('relative');
  await page.getByRole('link', { name: 'Wróć na start' }).click(); await page.getByRole('button', { name: /^Zofia/ }).click(); await expect(page.getByText('Wniosek na osobę: Zofia')).toBeVisible(); await expect(page.getByRole('group', { name: 'Powód opieki' })).toHaveCount(0); await expect(page.getByText('Krok 1 z 2')).toBeVisible();
});
test('W-18 W-21 z pulpitu: „Ktoś inny z rodziny”, małżonek i jego dni same na stronie 4', async ({ page }) => {
  await open(page, baseState({ manual: [{ id: 'm', who: 'parent', personId: 'ewa', childId: null, label: '', year: 2027, days: { a: 5, b: 0, c: 0 }, period: null, row: 'a', lastDay: null, atPreviousPayer: false }] }));
  await page.getByRole('button', { name: 'Ktoś inny z rodziny' }).click(); await expect(answer(page, 'Kim się opiekujesz?', 'Kimś innym z rodziny')).toBeChecked(); await next(page); await first(page).fill('2027-01-07'); await next(page);
  await page.getByLabel('Kim jest dla Ciebie?').selectOption('wnuk'); await expect(page.getByText(/Wnuk to dla ZUS/)).toBeVisible(); await fillPerson(page, 'Osoba pod opieką', 'Leon', 'Nowak', PESEL.jan); await next(page); await answer(page, /kto z\sTobą mieszka/, 'Nie').check(); await to(page, 'druk');
  expect(await gaps(page)).toEqual([]); await page.getByRole('button', { name: 'Strona 4', exact: true }).click(); await expect(field(page, 'spouse.firstName')).toHaveText('EWA'); await expect(field(page, 'spouse.days.a')).toHaveText('5'); await expect(page.locator('.legend')).toContainText('ten wniosek: 1'); await expect(page.locator('.side .row-limits')).toHaveText('Razem w rodzinie: 6 z 60');
  await openPart(page, 'spouse'); await expect(dialog(page).getByRole('group', { name: 'Czy w 2027 r. małżonek (Ewa) dostał zasiłek opiekuńczy?' }).getByRole('radio', { name: 'Tak' })).toBeChecked(); await expect(dialog(page).getByLabel(/^Na dzieci do\s14 lat/)).toHaveValue('5'); await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Strona 3', exact: true }).click(); await field(page, 'parent.firstName').click(); await expect(dialog(page)).toContainText('Ta część druku dotyczy tylko opieki nad dzieckiem'); await page.keyboard.press('Escape'); await expect(field(page, 'decl.shared.yes')).toHaveText('✕');
});
test('W-20 opieka nad żoną: jej dane dwa razy, bez uwagi o numerze', async ({ page }) => {
  await open(page, baseState()); await page.getByRole('button', { name: 'Ktoś inny z rodziny' }).click(); await next(page); await first(page).fill('2027-01-07'); await next(page); await page.getByLabel('Kim jest dla Ciebie?').selectOption('żona'); await fillPerson(page, 'Osoba pod opieką', 'Ewa', 'Kowalska', PESEL.parent);
  await card(page, 'Osoba pod opieką').getByLabel('PESEL', { exact: true }).blur(); await expect(card(page, 'Osoba pod opieką').locator('.judge')).toHaveText(/kobieta/); await next(page); await answer(page, /kto z\sTobą mieszka/, 'Nie').check(); await to(page, 'druk');
  await expect(page.getByRole('heading', { name: 'Wszystko wypełnione' })).toBeVisible(); await expect(page.locator('[data-code=duplicate-pesel]')).toHaveCount(0); await issues(page, 0);
});
test('zmiana odpowiedzi „kim się opiekujesz” po wpisaniu osoby', async ({ page }) => {
  await open(page); await next(page); await first(page).fill('2027-01-07'); await to(page, 'dziecko'); await card(page, 'Dziecko').getByLabel('Imię').fill('Zofia'); for (let i = 0; i < 2; i++) await page.getByRole('link', { name: 'Wstecz' }).click(); await answer(page, 'Kim się opiekujesz?', 'Kimś innym z rodziny').check(); await expect(answer(page, 'Kim się opiekujesz?', 'Kimś innym z rodziny')).toBeFocused();
  await next(page); await expect(first(page)).toHaveValue('2027-01-07'); await next(page); await expect(card(page, 'Osoba pod opieką').getByLabel('Imię')).toHaveValue('Zofia'); expect((await stored(page)).children).toHaveLength(1); expect((await stored(page)).children[0]!.relative).toBe(true);
});
test('zmiana osoby w kroku 1: dziecko i mama mają swoje pytania', async ({ page }) => {
  const mum = child({ id: 'mama', relative: true, firstName: 'Zofia', relationship: 'matka', identity: { pesel: MUM, birthDate: '', document: '' }, otherParentId: null });
  await open(page, baseState({ children: [child(), mum], applications: [record({ childId: 'mama', kind: 'relative', periods: [{ from: '2027-01-04', to: '2027-01-05', zla: '' }] }, { childName: 'Zofia Kowalska' })] })); await expect(page.locator('.row-limits')).toHaveText('Inne chore osoby i dzieci od 14 lat: 2 z 14');
  await page.getByRole('button', { name: /^Zofia/ }).click(); await expect(page.getByRole('group', { name: 'Powód opieki' })).toHaveCount(0); await answer(page, 'Kogo dotyczy wniosek?', 'Ola').check(); await expect(page.getByRole('group', { name: 'Powód opieki' })).toBeVisible(); await expect(page.getByRole('radio', { name: /Dziecko jest chore/ })).toBeChecked();
  await answer(page, 'Kogo dotyczy wniosek?', 'Zofia').check(); await expect(page.getByRole('group', { name: 'Powód opieki' })).toHaveCount(0);
});
test('Dane: inna osoba osobno od dzieci, pasierb z objaśnieniem (F-06)', async ({ page }) => {
  await open(page, baseState()); await at(page, '#/dane/dzieci'); await page.getByRole('button', { name: '+ Dodaj inną osobę' }).click(); const box = page.locator('[data-child]').last(); await box.getByLabel('Kim jest dla Ciebie?').selectOption('teść'); await box.getByLabel('Imię').fill('Jerzy'); expect((await stored(page)).children[1]).toMatchObject({ relative: true, relationship: 'teść', firstName: 'Jerzy', otherParentId: null });
  await expect(page.getByText(/Składasz wniosek jako ojczym/)).toBeHidden(); await card(page, 'Ola').getByRole('radio', { name: 'pasierbica' }).check(); await expect(card(page, 'Ola').getByText(/Składasz wniosek jako ojczym/)).toBeVisible();
});
test('zapamiętanego dziecka nie zamieniamy w kogoś innego', async ({ page }) => {
  const b = baseState(); await open(page, { ...b, applicant: { ...b.applicant, lastName: '' } }); await answer(page, 'Kim się opiekujesz?', 'Kimś innym z rodziny').check(); await next(page); await first(page).fill('2027-01-07'); await next(page);
  await expect(card(page, 'Osoba pod opieką').getByLabel('Imię')).toHaveValue(''); expect((await stored(page)).children).toEqual(b.children);
  for (let i = 0; i < 2; i++) await page.getByRole('link', { name: 'Wstecz' }).click(); await answer(page, 'Kim się opiekujesz?', 'Chorym dzieckiem').check(); await to(page, 'dziecko'); await expect(card(page, 'Dziecko').getByLabel('Imię')).toHaveValue('Ola'); await expect(page.getByRole('radio', { name: 'córka', exact: true })).toBeChecked();
});
test('przejście przez „żona” na liście nie zmienia odpowiedzi o małżeństwie', async ({ page }) => {
  const b = baseState(); await open(page, { ...b, applicant: { ...b.applicant, marital: 'single', spouseId: null } }); await page.getByRole('button', { name: 'Ktoś inny z rodziny' }).click(); await next(page); await first(page).fill('2027-01-07'); await next(page);
  for (const v of ['żona', 'mąż', 'matka']) await page.getByLabel('Kim jest dla Ciebie?').selectOption(v); const s = await stored(page); expect(s.applicant.marital).toBe('single'); expect(s.children[1]!.relationship).toBe('matka');
});
test('W-22 drugi rodzic bez ślubu: okienko mówi, kogo wpisać, i wpisuje go jednym kliknięciem', async ({ page }) => {
  const b = baseState(), mum = child({ id: 'mama', relative: true, firstName: 'Zofia', relationship: 'matka', identity: { pesel: MUM, birthDate: '', document: '' }, otherParentId: null });
  await open(page, { ...b, children: [child(), mum], applicant: { ...b.applicant, marital: 'single', spouseId: null }, manual: [{ id: 'm', who: 'parent', personId: 'ewa', childId: null, label: '', year: 2027, days: { a: 5, b: 0, c: 0 }, period: null, row: 'a', lastDay: null, atPreviousPayer: false }] });
  await page.getByRole('button', { name: /^Zofia/ }).click(); await first(page).fill('2027-01-07'); await next(page); expect(await gaps(page)).toEqual(['rel2']); await openPart(page, 'rel2'); await expect(dialog(page)).toContainText('Drugi rodzic Twojego dziecka też brał w tym roku zasiłek');
  await dialog(page).getByRole('button', { name: 'Wpisz: Ewa, 5 dni' }).click(); await expect(dialog(page).getByLabel('Imię')).toHaveValue('Ewa'); await expect(dialog(page).getByLabel('Kto się opiekował?')).toHaveValue('rodzic dziecka'); await expect(dialog(page).getByLabel('Kim się opiekowała ta osoba?')).toHaveValue('córka'); await page.keyboard.press('Escape');
  expect(await gaps(page)).toEqual([]); await expect(page.locator('.row-limits')).toHaveText('Razem w rodzinie: 6 z 60'); await expect(page.locator('.legend')).not.toContainText('inni');
});
test('brak pokrewieństwa prowadzi do listy, a podpowiedź o domowniku nie przechodzi na inną osobę', async ({ page }) => {
  const mum = child({ id: 'mama', relative: true, firstName: 'Zofia', relationship: '', identity: { pesel: MUM, birthDate: '', document: '' }, otherParentId: null, lastHouseholdAnswer: 'yes' });
  await open(page, baseState({ children: [child(), mum] })); await page.getByRole('button', { name: /^Ola/ }).click(); await answer(page, 'Kogo dotyczy wniosek?', 'Zofia').check(); await first(page).fill('2027-01-07'); await next(page); await expect(page.locator('.said [data-group=household]')).toContainText('TAK');
  await openPart(page, 'child'); await expect(dialog(page).getByLabel('Kim jest dla Ciebie?')).toBeFocused();
});
for (const locale of ['en-GB', 'uk-UA']) test.describe(locale, () => {
  test.use({ locale });
  test('wniosek na inną osobę nie ma polskich tekstów poza drukiem', async ({ page }) => {
    const mum = child({ id: 'mama', relative: true, firstName: 'Zofia', relationship: '', identity: { pesel: '', birthDate: '', document: '' }, otherParentId: null, sharedHousehold: false }); await open(page, baseState({ children: [mum] }));
    await page.getByRole('button', { name: /^Zofia/ }).click(); await first2(page).fill('2027-01-07'); await page.locator('.btn.primary.big').click(); await expect(page.locator('.side')).toBeVisible();
    const polish = await page.locator('.side').evaluate((el) => [...el.querySelectorAll('span, small, strong, p, h1, h2, button')].map((x) => x.textContent!).filter((t) => /[ąęłśżźćń]|\b(nie|osoby|dni|oraz|albo|jest)\b/i.test(t.replace(/\((NIE|TAK)\)|matka|mąż/g, '')))); expect(polish).toEqual([]);
  });
});
const first2 = (page: Page) => page.locator('input[type=date]').first();
