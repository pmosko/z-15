import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { ACCOUNT, NIP, NIP2, PESEL, baseState, child, manual, period, record } from '../helpers/state';
import { answer, create, createButton, open, setPeriod, stored, tab, warnings } from './helpers';

const days = (p: { text: string }) => p.text.replaceAll(' ', '');
const DISABILITY = /orzeczenie o znacznym/, PARENT = /drugiemu rodzicowi/, HOUSEHOLD = /domownik, który/, PAYER = /zmieniłeś płatnika/;

test('H-01 H-13 od pustej przeglądarki do PDF', async ({ page }) => {
  await open(page);
  const me = page.getByRole('region', { name: 'Ty', exact: true }), payer = page.getByRole('region', { name: 'Płatnik składek' }), other = page.getByRole('region', { name: 'Drugi rodzic', exact: true }), kids = page.getByRole('region', { name: 'Dzieci' });
  for (const [l, v] of [['Imię', 'Adam'], ['Nazwisko', 'Kowalski'], ['PESEL', PESEL.me], ['Numer domu', '3'], ['Kod pocztowy', '00-950'], ['Miejscowość', 'Warszawa'], ['Numer konta', ACCOUNT]] as const) await me.getByLabel(l, { exact: true }).fill(v);
  await payer.getByLabel('Nazwa płatnika').fill('Firma Testowa'); await payer.getByLabel('NIP', { exact: true }).fill(NIP);
  await other.getByRole('button', { name: /Dodaj drugiego rodzica/ }).click();
  for (const [l, v] of [['Imię', 'Ewa'], ['Nazwisko', 'Kowalska'], ['PESEL', PESEL.parent]] as const) await other.getByLabel(l, { exact: true }).fill(v);
  await kids.getByRole('button', { name: /Dodaj dziecko/ }).click();
  for (const [l, v] of [['Imię', 'Ola'], ['Nazwisko', 'Kowalska'], ['PESEL', PESEL.ola], ['Stopień pokrewieństwa', 'córka']] as const) await kids.getByLabel(l, { exact: true }).fill(v);
  await page.getByRole('region', { name: 'Małżonek' }).getByRole('radio', { name: 'Tak: Ewa' }).check();
  await tab(page, 'Nowy wniosek');
  await setPeriod(page, '2027-01-07');
  expect(await warnings(page)).toEqual(['answer-missing']);
  await answer(page, DISABILITY, 'Nie').check();
  await expect(createButton(page)).toHaveText('Utwórz PDF');
  const pdf = await create(page);
  expect(pdf.name).toBe('20270107_Z-15_OLA.pdf'); expect(pdf.pages).toBe(5);
  for (const t of ['KOWALSKI', 'EWA', 'OLA', 'CÓRKA', '07.01.2027', 'FIRMA TESTOWA']) expect(pdf.text).toContain(t);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('H-02 E-16 drugi wniosek: wystarczą daty', async ({ page }) => {
  await open(page, baseState({ children: [child({ lastDisabilityAnswer: 'yes' })] }));
  await setPeriod(page, '2027-01-07', '2027-01-08');
  await expect(answer(page, DISABILITY, 'Tak')).toBeChecked();
  expect(await warnings(page)).toEqual([]);
  await create(page);
  expect((await stored(page)).applications).toHaveLength(1);
});
test('jedna data wypełnia też koniec okresu', async ({ page }) => {
  await open(page, baseState()); await page.getByLabel('Od', { exact: true }).fill('2027-01-07');
  await expect(page.getByLabel('Do', { exact: true })).toHaveValue('2027-01-07');
});
test('H-04 E-18 PDF mimo ostrzeżeń i bez śladu po nich', async ({ page }) => {
  await open(page, baseState({ children: [child({ lastDisabilityAnswer: null, relationship: '' })] }));
  await setPeriod(page, '2027-01-07');
  await expect(createButton(page)).toHaveText('Utwórz mimo ostrzeżeń: 2');
  const pdf = await create(page);
  expect(pdf.pages).toBe(5); expect(pdf.text).not.toMatch(/ostrze/i);
});
test('E-15 E-17 orzeczenie: najpierw puste, potem pamiętane, zmiana ostrzega', async ({ page }) => {
  await open(page, baseState({ children: [child({ lastDisabilityAnswer: null })] }));
  await setPeriod(page, '2027-01-07');
  await expect(answer(page, DISABILITY, 'Tak')).not.toBeChecked(); await expect(answer(page, DISABILITY, 'Nie')).not.toBeChecked();
  await answer(page, DISABILITY, 'Tak').check(); await create(page);
  expect((await stored(page)).children[0]!.lastDisabilityAnswer).toBe('yes');
  await page.getByRole('button', { name: 'Zacznij od nowa' }).click(); await setPeriod(page, '2027-01-20');
  await expect(answer(page, DISABILITY, 'Tak')).toBeChecked();
  await answer(page, DISABILITY, 'Nie').check();
  expect(await warnings(page)).toContain('disability-changed');
});
test('E-05 E-22 domownik: pole dni znika razem z odpowiedzią', async ({ page }) => {
  await open(page, baseState()); await setPeriod(page, '2027-01-07');
  await page.getByText('Kto się nie liczy jako domownik?').click(); await expect(page.getByText(/odpoczywająca po nocnej zmianie/)).toBeVisible();
  await answer(page, HOUSEHOLD, 'Tak').check(); await page.getByLabel('W które dni domownik').fill('07.01.2027');
  await answer(page, HOUSEHOLD, 'Nie').check(); await expect(page.getByLabel('W które dni domownik')).toBeHidden();
  expect((await create(page)).text.match(/07\.01\.2027/g)).toHaveLength(1);
});
test('E-10 C-06 zmiana płatnika objaśniona i pamiętana w tym roku', async ({ page }) => {
  await open(page, baseState()); await setPeriod(page, '2027-01-07');
  await expect(page.getByText('NIE na druku znaczy: zmieniłem płatnika, ale u poprzedniego nie brałem zasiłku.')).toBeVisible();
  await answer(page, PAYER, 'Zmieniłem, zasiłku nie brałem').check(); await create(page);
  await page.getByRole('button', { name: 'Zacznij od nowa' }).click();
  await setPeriod(page, '2027-05-04'); await expect(answer(page, PAYER, 'Zmieniłem, zasiłku nie brałem')).toBeChecked();
  await setPeriod(page, '2028-01-04'); await expect(answer(page, PAYER, 'Nie zmieniałem')).toBeChecked();
});
test('dni u poprzedniego płatnika trafiają na druk', async ({ page }) => {
  await open(page, baseState()); await setPeriod(page, '2027-01-07');
  await answer(page, PAYER, 'Zmieniłem i brałem zasiłek').check(); await page.getByLabel(/^Poprzedni płatnik: dni na dzieci/).fill('17');
  expect(days(await create(page))).toContain('17');
  expect((await stored(page)).applications[0]!.answers.text['decl.payer.days.a']).toBe('17');
});
test('C-01 C-03 grudzień i styczeń: odpowiedź o drugim rodzicu osobno', async ({ page }) => {
  await open(page, baseState({ manual: [manual({ year: 2026, childId: 'ola', period: period('2026-12-07', '2026-12-11') })] }));
  await setPeriod(page, '2026-12-28', '2026-12-31'); await expect(answer(page, PARENT, 'Tak')).toBeChecked(); await create(page);
  await page.getByRole('button', { name: 'Zacznij od nowa' }).click();
  await setPeriod(page, '2027-01-01', '2027-01-03'); await expect(answer(page, PARENT, 'Nie')).toBeChecked();
  await expect(page.locator('.year .total')).toHaveText('Z tym wnioskiem: 3 z 60 dni');
  const s = await create(page).then(() => stored(page));
  expect(s.applications.map((a) => a.answers.checks.filter((c) => c.startsWith('parent.received'))[0])).toEqual(['parent.received.yes', 'parent.received.no']);
});
test('F-02 bez małżonka i F-03 nieznany rodzic', async ({ page }) => {
  await open(page, baseState());
  await tab(page, 'Dane'); await page.getByRole('radio', { name: 'Nie mam małżonka' }).check();
  await page.getByLabel('Drugi rodzic dziecka').selectOption('unknown');
  await tab(page, 'Nowy wniosek'); await setPeriod(page, '2027-01-07');
  await expect(page.getByRole('group', { name: PARENT })).toBeHidden(); expect(await warnings(page)).toEqual([]);
  expect((await create(page)).text).not.toContain('EWA');
  expect((await stored(page)).applications[0]!.answers.checks).toEqual(expect.arrayContaining(['spouse.none', 'parent.unknown']));
});
test('F-18 małżonek spoza rodziców: ostrzeżenie z linkiem', async ({ page }) => {
  await open(page, baseState({ applicant: { ...baseState().applicant, spouseId: null } })); await setPeriod(page, '2027-01-07');
  await expect(page.locator('[data-code=spouse-not-parent] a')).toHaveAttribute('href', 'https://www.zus.pl/-/oswiadczenie-zus-z-15');
  await create(page);
});
test('B-16 poprawka i ponowny PDF to jeden wpis', async ({ page }) => {
  await open(page, baseState()); await setPeriod(page, '2027-01-04', '2027-01-07'); await create(page);
  await setPeriod(page, '2027-01-04', '2027-01-05'); expect(await warnings(page)).toEqual([]); await create(page);
  const s = await stored(page); expect(s.applications).toHaveLength(1); expect(s.applications[0]!.draft.periods[0]!.to).toBe('2027-01-05');
});
test('B-15 B-18 poprawiony wniosek zastępuje stary, B-17 usunięcie przelicza', async ({ page }) => {
  await open(page, baseState({ applications: [record({ periods: [period('2027-01-04', '2027-01-06')] }, { id: 'stary' })] }));
  await tab(page, 'Historia'); await expect(page.getByRole('row', { name: /^2027/ })).toHaveText('20273003');
  await page.getByRole('button', { name: 'Popraw' }).click(); await setPeriod(page, '2027-01-04', '2027-01-05'); expect(await warnings(page)).toEqual([]);
  await create(page); await expect(page.getByText('daj mu znać o zmianie')).toBeVisible();
  await tab(page, 'Historia'); await expect(page.getByRole('row', { name: /^2027/ })).toHaveText('20272002'); await expect(page.getByText('zastąpiony, nie liczy się')).toBeVisible();
  await page.locator('.entries li:not(.replaced)').getByRole('button', { name: 'Usuń' }).click(); await page.getByRole('button', { name: 'Na pewno usunąć?' }).click();
  await expect(page.getByRole('row', { name: /^2027/ })).toHaveText('20273003');
});
test('H-03 użyj ponownie: odpowiedzi stare, okres pusty, dane bieżące (A-26)', async ({ page }) => {
  await open(page, baseState({ applications: [record({ household: 'yes', householdDays: '02.01.2027', periods: [period('2027-01-02')] })], applicant: { ...baseState().applicant, phone: '600700800' } }));
  await tab(page, 'Historia'); await page.getByRole('button', { name: 'Użyj ponownie' }).click();
  await expect(answer(page, HOUSEHOLD, 'Tak')).toBeChecked(); await expect(page.getByLabel('Od', { exact: true })).toHaveValue(''); await expect(page.getByLabel('Data wniosku')).toHaveValue('2027-01-07');
  await setPeriod(page, '2027-01-07'); expect((await create(page)).text).toContain('600700800');
});
test('G-11 ręczny wpis dni drugiego rodzica trafia na wniosek', async ({ page }) => {
  await open(page, baseState()); await tab(page, 'Historia');
  await page.getByText('Dopisz dni', { exact: true }).first().click(); await page.getByLabel(/^Liczba: dni na dzieci/).fill('6'); await page.getByRole('button', { name: 'Dopisz dni' }).click();
  await expect(page.getByRole('row', { name: /^2027/ })).toHaveText('20270606');
  await tab(page, 'Nowy wniosek'); await setPeriod(page, '2027-01-07'); await expect(answer(page, PARENT, 'Tak')).toBeChecked(); await expect(page.getByLabel(/^Drugi rodzic: dni na dzieci/)).toHaveValue('6');
});
test('W-15 W-11 zdrowe dziecko i lista załączników', async ({ page }) => {
  await open(page, baseState()); await setPeriod(page, '2027-01-07'); await page.getByText('Więcej: zdrowe dziecko, uwagi').click(); await page.getByRole('radio', { name: /^zdrowe/ }).check();
  await create(page); await page.getByText('Jakie załączniki?').click();
  for (const t of [/niania/, /szpital/, /izolacja/, /przedszkole lub szkoła/]) await expect(page.locator('.done li').filter({ hasText: t })).toBeVisible();
  expect((await stored(page)).applications[0]!.draft.kind).toBe('healthy');
});
test('H-05 H-06 eksport, pusta przeglądarka, import', async ({ page, browser }, info) => {
  await open(page, baseState({ applications: [record({}, { id: 'a1' })] })); await tab(page, 'Dane');
  await page.getByLabel(/^Hasło do nowego pliku/).fill('krótkie'); await page.getByRole('button', { name: 'Eksportuj' }).click(); await expect(page.getByText('Hasło musi mieć co najmniej 12 znaków.')).toBeVisible();
  await page.getByLabel(/^Hasło do nowego pliku/).fill('bardzo długie hasło');
  const wait = page.waitForEvent('download'); await page.getByRole('button', { name: 'Eksportuj' }).click(); const file = { name: 'dane.z15', mimeType: 'application/json', buffer: readFileSync(await (await wait).path()) };
  const ctx = await browser.newContext({ baseURL: info.project.use.baseURL! }), other = await ctx.newPage(); await open(other);
  await other.getByLabel('Plik eksportu').setInputFiles(file); await other.getByLabel('Hasło do pliku').fill('nie to hasło wcale'); await other.getByRole('button', { name: 'Wczytaj plik' }).click(); await expect(other.getByText(/Złe hasło/)).toBeVisible();
  await other.getByLabel('Hasło do pliku').fill('bardzo długie hasło'); await other.getByRole('button', { name: 'Wczytaj plik' }).click(); await other.getByRole('button', { name: 'Dołącz do obecnych' }).click(); await expect(other.getByText('Dane wczytane.')).toBeVisible();
  expect(await stored(other)).toEqual(await stored(page)); await ctx.close();
});
test('H-08 zablokowana pamięć: PDF i tak powstaje', async ({ page }) => {
  await page.addInitScript(() => { Storage.prototype.setItem = () => { throw new DOMException('', 'QuotaExceededError'); }; });
  await page.addInitScript((s) => { const g = Storage.prototype.getItem; Storage.prototype.getItem = function (k) { return k === 'z15.state' ? s : g.call(this, k); }; }, JSON.stringify(baseState()));
  await page.clock.setFixedTime(new Date('2027-01-07T10:00:00+01:00')); await page.goto('./');
  await setPeriod(page, '2027-01-07'); await create(page); await expect(page.getByText(/Przeglądarka nie pozwala zapisać danych/)).toBeVisible();
});
test('H-09 dwie karty: zmiana z jednej widoczna w drugiej', async ({ page, context }) => {
  await open(page, baseState()); const b = await context.newPage(); await b.goto('./');
  await tab(b, 'Dane'); await b.getByRole('region', { name: 'Ty', exact: true }).getByLabel('Telefon').fill('111');
  await tab(page, 'Dane'); await expect(page.getByRole('region', { name: 'Ty', exact: true }).getByLabel('Telefon')).toHaveValue('111');
});
test('H-12 usuń wszystko', async ({ page }) => {
  await open(page, baseState()); await tab(page, 'Dane'); await page.getByRole('button', { name: 'Usuń wszystko' }).click(); await page.getByRole('button', { name: 'Tak, usuń wszystko' }).click();
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('z15')))).toEqual([]);
});
test('zbyt długa nazwa płatnika ostrzega przed utworzeniem PDF', async ({ page }) => {
  await open(page, baseState({ payer: { ...baseState().payer, nip: NIP2, name: 'BARDZO DŁUGA NAZWA '.repeat(12) } })); await setPeriod(page, '2027-01-07');
  await expect(page.locator('[data-code=text-too-long]')).toBeVisible();
});
test('nazwisko z kodem HTML jest zwykłym tekstem', async ({ page }) => {
  await open(page, baseState({ children: [child({ firstName: '<img src=x onerror=alert(1)>' })] })); await expect(page.getByRole('radio', { name: '<img src=x onerror=alert(1)>' })).toBeVisible();
});

test.describe('po recenzji', () => {
  const two = () => baseState({ children: [child(), child({ id: 'jan', firstName: 'Jan', relationship: 'syn', identity: { pesel: PESEL.jan, birthDate: '', document: '' } })] });
  const ids = async (p: Parameters<typeof stored>[0]) => (await stored(p)).applications.map((a) => a.childName);
  test('C1 I10 drugi wniosek na inne dziecko nie kasuje pierwszego i nie bierze numeru zwolnienia', async ({ page }) => {
    await open(page, two()); await setPeriod(page, '2027-01-07'); await page.getByLabel('Seria i numer zwolnienia').fill('AB1'); await create(page);
    await page.getByRole('radio', { name: 'Jan' }).check(); await expect(page.getByLabel('Seria i numer zwolnienia')).toHaveValue(''); await create(page);
    expect(await ids(page)).toEqual(['Ola Kowalska', 'Jan Kowalska']);
  });
  test('C1 inne dni po powrocie z historii albo od razu to nowy wniosek', async ({ page }) => {
    await open(page, two()); await setPeriod(page, '2027-01-04'); await create(page);
    await tab(page, 'Historia'); await tab(page, 'Nowy wniosek'); await setPeriod(page, '2027-01-05'); await create(page);
    await setPeriod(page, '2027-01-07'); await create(page);
    expect(await ids(page)).toHaveLength(3);
  });
  test('C2 dni u poprzedniego płatnika na ekranie i druku są te same', async ({ page }) => {
    const m = (y: number, a: number) => manual({ who: 'me', personId: null, year: y, days: { a, b: 0, c: 0 }, atPreviousPayer: true });
    await open(page, baseState({ manual: [m(2027, 4), m(2026, 10)] })); await answer(page, PAYER, 'Zmieniłem i brałem zasiłek').check();
    await expect(page.getByLabel(/^Poprzedni płatnik: dni na dzieci/)).toHaveValue('4');
    await setPeriod(page, '2026-12-28'); await expect(page.getByLabel(/^Poprzedni płatnik: dni na dzieci/)).toHaveValue('10');
    await create(page); expect((await stored(page)).applications[0]!.answers.text['decl.payer.days.a']).toBe('10');
  });
  test('C4 poprawka zostawia dawnego płatnika i nie rusza ustawień roku', async ({ page }) => {
    const old = baseState().payer;
    await open(page, baseState({ payer: { ...old, nip: NIP2, name: 'Nowa Firma' }, payerChange: { year: 2027, answer: 'yes' }, applications: [record({ periods: [period('2027-01-04', '2027-01-06')], payerChange: 'unchanged' }, { payer: old })] }));
    await tab(page, 'Historia'); await page.getByRole('button', { name: 'Popraw' }).click(); await expect(page.getByText(/płatnikiem Firma Testowa/)).toBeVisible();
    await setPeriod(page, '2027-01-04', '2027-01-05'); const pdf = await create(page); expect(pdf.text).toContain('FIRMA TESTOWA');
    const s = await stored(page); expect(s.payerChange).toEqual({ year: 2027, answer: 'yes' }); expect(s.applications[1]!.answers.checks).toContain('decl.payer.unchanged'); expect(s.applications[1]!.payer.nip).toBe(NIP);
  });
  test('I6 szybkie kliknięcie nie tworzy uciętego PDF po cichu', async ({ page }) => {
    await open(page, baseState({ payer: { ...baseState().payer, name: 'BARDZO DŁUGA NAZWA '.repeat(12) } }));
    await page.getByLabel('Od', { exact: true }).fill('2027-01-07'); await createButton(page).click();
    await expect(page.locator('[data-code=text-too-long]')).toBeVisible(); await expect(page.getByRole('heading', { name: 'PDF gotowy' })).toBeHidden();
    await create(page);
  });
  test('I12 zapis z nowszej wersji nie jest nadpisywany', async ({ page }) => {
    await open(page, { ...baseState(), version: 2 } as unknown as ReturnType<typeof baseState>); await expect(page.getByText(/z nowszej wersji/)).toBeVisible();
    await page.getByRole('region', { name: 'Ty', exact: true }).getByLabel('Telefon').fill('1'); expect((await stored(page)).version).toBe(2);
  });
  test('C6 usunięcie rodzica uprzedza o jego wpisach', async ({ page }) => {
    await open(page, baseState({ manual: [manual({ days: { a: 5, b: 0, c: 0 } })] })); await tab(page, 'Dane'); await page.getByRole('button', { name: 'Usuń osobę' }).click();
    await page.getByRole('button', { name: /razem z wpisami dni: 1/ }).click(); expect((await stored(page)).manual).toEqual([]);
  });
});
