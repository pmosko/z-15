import { expect, test, type Page } from '@playwright/test';
import { NIP, NIP2, PESEL, baseState, child, manual, period, record } from '../helpers/state';
import { at, create, dialog, done, field, first, gaps, last, menu, next, skipDays, open, openPart, setPeriod, stored, toForm, zla, to } from './helpers';

const back = async (page: Page) => { await page.getByRole('link', { name: 'Wróć do druku' }).click(); await page.getByRole('link', { name: 'Wstecz' }).click(); };
const active = async (page: Page) => (await stored(page)).applications.filter((r) => !r.replacedBy);
const two = () => baseState({ children: [child(), child({ id: 'jan', firstName: 'Jan', relationship: 'syn', identity: { pesel: PESEL.jan, birthDate: '', document: '' } })] });
/** Wpisywanie z klawiatury po drodze daje inne daty, np. 01.01 zamiast 12.01. */
const through = async (page: Page, ...values: string[]) => { for (const v of values) await last(page).fill(v); };

test('B-16 R1 wpisywanie dnia cyfra po cyfrze nie rozdziela wniosku', async ({ page }) => {
  await open(page, baseState()); await toForm(page, '2027-01-04', '2027-01-07'); await create(page); await back(page); await through(page, '2027-01-01', '2027-01-12'); await next(page); await create(page);
  expect(await active(page)).toHaveLength(1); expect((await active(page))[0]!.draft.periods[0]).toMatchObject({ from: '2027-01-04', to: '2027-01-12' });
});
test('B-16 R1 to samo w okienku na druku', async ({ page }) => {
  await open(page, baseState()); await toForm(page, '2027-01-04', '2027-01-07'); await create(page); await page.getByRole('link', { name: 'Wróć do druku' }).click(); await page.getByRole('button', { name: 'Strona 2', exact: true }).click(); await field(page, 'period').click(); await through(page, '2027-01-01', '2027-01-12'); await done(page); await create(page);
  expect(await active(page)).toHaveLength(1);
});
test('R1 poprawka zostaje u dawnego pracodawcy', async ({ page }) => {
  const old = baseState().payer; await open(page, baseState({ payer: { ...old, nip: NIP2, name: 'Nowa Firma' }, applications: [record({ periods: [period('2027-01-04', '2027-01-07')] }, { payer: old })] })); await page.getByRole('button', { name: 'Popraw' }).click(); await create(page);
  await back(page); await expect(page.getByText(/Poprawiasz wcześniejszy wniosek/)).toBeVisible(); await through(page, '2027-01-01', '2027-01-12'); await next(page); expect((await create(page)).text).toContain('FIRMA TESTOWA'); expect(await active(page)).toHaveLength(1); expect((await active(page))[0]!.payer.nip).toBe(NIP);
});
test('R3 zupełnie inne dni: nowy wniosek mówi o tym i nie bierze starych odpowiedzi', async ({ page }) => {
  await open(page, baseState()); await toForm(page, '2026-12-28'); await page.getByRole('link', { name: 'Wstecz' }).click(); await zla(page).fill('AB1'); await next(page);
  await openPart(page, 'parentCare'); await dialog(page).getByRole('radio', { name: 'Tak' }).check(); await dialog(page).getByLabel(/^Drugi rodzic: dni na dzieci/).fill('5'); await done(page); await create(page);
  await back(page); await setPeriod(page, '2027-01-04'); await next(page); await expect(page.getByText(/to nowy wniosek/)).toBeVisible(); await expect(page.locator('.said [data-group=parentCare]')).toContainText('NIE'); await create(page);
  const a = await active(page); expect(a).toHaveLength(2); expect(a[1]!.answers.text.period).toBe('04.01.2027'); expect(a[1]!.answers.checks).toContain('parent.received.no');
});
test('R3 zmiana roku przed PDF: odpowiedzi o dniach liczą się od nowa', async ({ page }) => {
  await open(page, baseState()); await toForm(page, '2026-12-28'); await openPart(page, 'parentCare'); await dialog(page).getByRole('radio', { name: 'Tak' }).check(); await dialog(page).getByLabel(/^Drugi rodzic: dni na dzieci/).fill('5'); await done(page);
  await page.getByRole('link', { name: 'Wstecz' }).click(); await setPeriod(page, '2027-01-04'); await next(page); await expect(page.locator('.said [data-group=parentCare]')).toHaveText(/2027.*NIE/);
});
test('R2 inny drugi rodzic nie dziedziczy dni poprzedniego', async ({ page }) => {
  await open(page, baseState({ parents: [...baseState().parents, { id: 'iga', firstName: 'Iga', lastName: 'Nowak', identity: { pesel: PESEL.jan, birthDate: '', document: '' } }] })); await toForm(page, '2027-01-07'); await openPart(page, 'parentCare'); await dialog(page).getByRole('radio', { name: 'Tak' }).check(); await dialog(page).getByLabel(/^Drugi rodzic: dni na dzieci/).fill('5'); await done(page);
  await page.getByRole('button', { name: 'Strona 3', exact: true }).click(); await field(page, 'parent.lastName').click(); await dialog(page).getByRole('radio', { name: 'Iga' }).check(); await done(page); await expect(field(page, 'parent.received.no')).toHaveText('✕'); await expect(field(page, 'parent.days.a')).toHaveText('');
});
test('odpowiedź o nowym drugim rodzicu nie ginie przy przejściu dalej', async ({ page }) => {
  await open(page); await next(page); await first(page).fill('2027-01-07'); await to(page, 'rodzic'); const box = page.getByRole('region', { name: 'Drugi rodzic', exact: true }); await box.getByLabel('Imię').fill('Ewa'); await box.getByLabel('Nazwisko').fill('Nowak'); await next(page); await page.getByRole('group', { name: /drugiemu rodzicowi/ }).getByRole('radio', { name: 'Tak' }).check(); await page.getByLabel(/^Drugi rodzic: dni na dzieci/).fill('5');
  await to(page, 'druk'); await expect(page.locator('.said [data-group=parentCare]')).toContainText('TAK');
});
test.describe('R4 wolne tworzenie PDF', () => {
  const slow = (page: Page) => page.route('**/z15-*.pdf', async (r) => { await new Promise((f) => setTimeout(f, 2500)); await r.continue(); });
  test('wyjście w trakcie nie kasuje następnego wniosku', async ({ page }) => {
    await slow(page); await open(page, two()); await toForm(page, '2027-01-07'); const wait = page.waitForEvent('download'); await page.getByRole('button', { name: /^Pobierz PDF/ }).click(); await menu(page, 'Start'); const jan = page.getByRole('button', { name: /^Jan/ }); await jan.click();
    if (await dialog(page).count()) await dialog(page).getByRole('button', { name: 'Porzuć i zacznij nowy' }).click();
    await setPeriod(page, '2027-01-08'); await wait; await expect.poll(async () => (await page.evaluate(() => localStorage.getItem('z15.state')))?.includes('"createdAt"')).toBe(true); await expect(first(page)).toHaveValue('2027-01-08'); await next(page); await expect(page.getByRole('heading', { name: 'Wniosek: Jan' })).toBeVisible();
  });
  test('w trakcie nie da się zmienić druku', async ({ page }) => { await slow(page); await open(page, baseState()); await toForm(page, '2027-01-07'); await page.getByRole('button', { name: /^Pobierz PDF/ }).click(); await expect(page.locator('.paper')).toHaveAttribute('inert', ''); await expect(page.getByRole('heading', { name: /PDF gotowy/ })).toBeVisible(); });
});
test('R5 uszkodzona sesja nie zostawia pustej strony', async ({ page }) => {
  await open(page, baseState()); await toForm(page, '2027-01-07');
  for (const breakIt of ['d.periods = [null]', 'd.periods = [{ from: "2027-01-07" }]', 'd.extra = {}', 'delete d.notes; delete d.householdDays', 'd.periods = [{ from: 5, to: {}, zla: null }]']) {
    await page.evaluate((code) => { const s = JSON.parse(sessionStorage.getItem('z15.session')!); if (code.includes('null]')) s.draft.periods = [null]; else if (code.includes('extra')) s.draft.extra = {}; else if (code.includes('delete')) { delete s.draft.notes; delete s.draft.householdDays; } else if (code.includes('from: 5')) s.draft.periods = [{ from: 5, to: {}, zla: null }]; else s.draft.periods = [{ from: '2027-01-07' }]; sessionStorage.setItem('z15.session', JSON.stringify(s)); }, breakIt);
    await page.reload(); await expect(page.locator('h1'), breakIt).toBeVisible(); await menu(page, 'Dane'); await expect(page.getByRole('heading', { level: 1, name: 'Ty' })).toBeVisible(); await menu(page, 'Start'); await page.getByRole('button', { name: /^Ola/ }).click(); if (await dialog(page).count()) await dialog(page).getByRole('button', { name: 'Porzuć i zacznij nowy' }).click(); await setPeriod(page, '2027-01-07'); await next(page);
  }
});
test('R6 przeciąganie paska przewijania nie zamyka okienka', async ({ page }, info) => {
  test.skip(info.project.name.endsWith('telefon'), 'na telefonie nie ma paska'); await page.setViewportSize({ width: 1280, height: 500 }); await open(page, baseState()); await toForm(page, '2027-01-07'); await page.getByRole('button', { name: 'Strona 2', exact: true }).click(); await field(page, 'child.firstName').click();
  const b = (await dialog(page).boundingBox())!; await dialog(page).evaluate((d, [x, y]) => d.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, clientX: x, clientY: y })), [b.x + b.width - 3, b.y + 40] as const); await expect(dialog(page)).toBeVisible(); await page.mouse.click(5, 5); await expect(dialog(page)).toHaveCount(0);
});
test('R7 Usuń wszystko w drugiej karcie czyści też wniosek w pierwszej', async ({ page, context }) => {
  await open(page, baseState()); await toForm(page, '2027-01-07'); const b = await context.newPage(); await b.goto('./#/dane/kopia'); await b.getByRole('button', { name: 'Usuń wszystko' }).click(); await b.getByRole('button', { name: 'Tak, usuń wszystko' }).click();
  await expect(page.getByRole('heading', { name: /Dziecko chore/ })).toBeVisible(); await expect(page.getByText(/Pytanie 1 z/)).toBeVisible(); expect(await page.evaluate(() => sessionStorage.getItem('z15.session') ?? '')).not.toContain('2027-01-07');
});
test('wniosek poprawiony w innej karcie nie wraca jako obowiązujący', async ({ page, context }) => {
  await open(page, baseState()); await toForm(page, '2027-01-07'); await create(page); const b = await context.newPage(); await b.clock.setFixedTime(new Date('2027-01-07T10:00:00+01:00')); await b.goto('./'); await b.getByRole('button', { name: 'Popraw' }).click(); await create(b);
  await page.getByRole('link', { name: 'Wróć do druku' }).click(); await create(page); expect(await active(page)).toHaveLength(1);
});
test('pierwsza wizyta: dziecko dodane w Danych nie powstaje drugi raz', async ({ page }) => {
  await open(page); await at(page, '#/dane/dzieci'); await page.getByRole('button', { name: '+ Dodaj dziecko' }).click(); await page.getByLabel('Imię').fill('Ola'); await menu(page, 'Start'); await skipDays(page); await expect(page.getByRole('region', { name: 'Dziecko', exact: true }).getByLabel('Imię')).toHaveValue('Ola'); await page.getByRole('region', { name: 'Dziecko', exact: true }).getByLabel('Nazwisko').fill('Nowak'); expect((await stored(page)).children).toHaveLength(1);
});
test('zmiana po PDF i wyjście: aplikacja pamięta, że coś zostało', async ({ page }) => {
  await open(page, baseState()); await toForm(page, '2027-01-07'); await create(page); await page.getByRole('link', { name: 'Wróć do druku' }).click(); await openPart(page, 'household'); await dialog(page).getByRole('radio', { name: 'Tak' }).check(); await done(page); await menu(page, 'Start'); await page.getByRole('button', { name: 'Wróć do niego' }).click(); await create(page);
  const a = await active(page); expect(a).toHaveLength(1); expect(a[0]!.draft.household).toBe('yes');
});
test('wniosek z wczoraj dostaje dzisiejszą datę, chyba że ktoś ją wpisał', async ({ page }) => {
  await open(page, baseState()); await toForm(page, '2027-01-07'); await page.clock.setFixedTime(new Date('2027-01-09T10:00:00+01:00')); await page.reload(); await expect(page.getByLabel('Data wniosku')).toHaveValue('2027-01-09');
  await page.getByLabel('Data wniosku').fill('2027-01-08'); await page.clock.setFixedTime(new Date('2027-01-10T10:00:00+01:00')); await page.reload(); await expect(page.getByLabel('Data wniosku')).toHaveValue('2027-01-08');
});
test('bez dziecka: „nie mam małżonka” jest na druku, a wniosek da się poprawić', async ({ page }) => {
  await open(page); await skipDays(page); await to(page, 'malzonek'); await page.getByRole('radio', { name: 'Nie mam małżonka' }).check(); await to(page, 'druk'); await page.getByRole('button', { name: 'Strona 4', exact: true }).click(); await expect(field(page, 'spouse.none')).toHaveText('✕'); expect(await gaps(page)).not.toContain('spouse'); await create(page); await page.getByRole('link', { name: 'Wróć na start' }).click();
  await page.getByRole('link', { name: /Utworzone wnioski/ }).click(); await expect(page.getByRole('button', { name: 'Popraw' })).toBeVisible();
});
test('orzeczenie zmienione w tym samym wniosku nie udaje różnicy z poprzednim', async ({ page }) => {
  await open(page, baseState({ children: [child({ lastDisabilityAnswer: null })] })); await toForm(page, '2027-01-07'); await openPart(page, 'disability'); await dialog(page).getByRole('radio', { name: 'Tak' }).check(); await done(page); await create(page); await page.getByRole('link', { name: 'Wróć do druku' }).click(); await openPart(page, 'disability'); await dialog(page).getByRole('radio', { name: 'Nie' }).check(); await done(page); await expect(page.locator('[data-code=disability-changed]')).toHaveCount(0);
});
test('adres pytania spoza ścieżki prowadzi do najbliższego następnego', async ({ page }) => { await open(page, baseState()); await toForm(page, '2027-01-07'); await page.evaluate(() => { location.hash = '#/wniosek/3'; }); await expect(page).toHaveURL(/#\/wniosek\/druk$/); await expect(page.getByText('Krok 2 z 2')).toBeVisible(); });
test('telefon poziomo ma układ telefonu', async ({ page }, info) => {
  test.skip(info.project.name !== 'chromium-telefon', 'wymaga ekranu dotykowego'); await page.setViewportSize({ width: 844, height: 390 }); await open(page, baseState()); await toForm(page, '2027-01-07'); const sheet = page.locator('.sheet'); test.skip(!(await page.evaluate(() => matchMedia('(pointer: coarse)').matches)), 'przeglądarka testowa nie udaje palca');
  await expect(page.getByRole('button', { name: 'Powiększ' })).toBeVisible(); expect((await sheet.boundingBox())!.width).toBeGreaterThan(700);
});
test('uwaga przy polu jest z nim połączona dla czytnika ekranu', async ({ page }) => {
  await open(page, baseState({ applicant: { ...baseState().applicant, identity: { pesel: '12345678901', birthDate: '', document: '' } } })); await toForm(page, '2027-01-07'); await page.getByRole('button', { name: 'Strona 1', exact: true }).click(); await field(page, 'me.lastName').click(); await expect(dialog(page).getByLabel('PESEL', { exact: true })).toHaveAccessibleDescription(/której nie ma w\skalendarzu/);
});
test('zmiana w drugiej karcie nie zamyka okienka', async ({ page, context }) => {
  await open(page, baseState()); await toForm(page, '2027-01-07'); await openPart(page, 'household'); const b = await context.newPage(); await b.goto('./#/dane/ty'); await b.getByLabel('Telefon', { exact: true }).fill('111'); await page.waitForTimeout(300); await expect(dialog(page)).toBeVisible(); await done(page); await page.getByRole('button', { name: 'Strona 1', exact: true }).click(); await expect(field(page, 'me.phone')).toHaveText('111');
});
test('Popraw i inne dziecko: nadal poprawka', async ({ page }) => {
  await open(page, { ...two(), applications: [record({ periods: [period('2027-01-07')] })], manual: [manual({ year: 2025 })] }); await page.getByRole('button', { name: 'Popraw' }).click(); await page.getByRole('link', { name: 'Wstecz' }).click(); await page.getByRole('radio', { name: 'Jan' }).check(); await expect(page.getByText(/Poprawiasz wcześniejszy wniosek/)).toBeVisible(); await next(page); await create(page); const a = await active(page); expect(a.map((r) => r.childName)).toEqual(['Jan Kowalska']);
});
