import { expect, test, type Locator, type Page } from '@playwright/test';
import { NIP, PESEL, baseState, child } from '../helpers/state';
import { makePesel } from '../helpers/ids';
import { answer, at, create, field, first, fits, gaps, next, open, setPeriod, skipDays, stored, to, toForm } from './helpers';

const button = (page: Page) => page.locator('.step .next'), radio = (page: Page, name: string | RegExp) => page.getByRole('radio', { name });
const person = async (at: Page | Locator, name: string, last: string, pesel: string) => { await at.getByLabel('Imię', { exact: true }).fill(name); await at.getByLabel('Nazwisko', { exact: true }).fill(last); await at.getByLabel('PESEL', { exact: true }).fill(pesel); };
const fresh = () => baseState({ children: [], parents: [], applicant: { ...baseState().applicant, lastName: '', marital: null, spouseId: null } });
const page5 = (page: Page, n: number) => page.getByRole('button', { name: `Strona ${n}`, exact: true }).click();
/** Od pustych danych do wskazanego pytania, z dzieckiem o podanym numerze. */
async function start(page: Page, question: string, pesel = PESEL.ola) { await open(page, fresh()); await setPeriod(page, '2027-01-07'); await to(page, 'dziecko'); await person(page, 'Ola', 'Kowalska', pesel); await radio(page, 'córka').check(); await to(page, question); }

test.describe('H-56 kreator', () => {
  test('puste pytanie się pomija, a wypełnione prowadzi dalej; postęp pokazuje część', async ({ page }) => {
    await open(page); await skipDays(page); await expect(page).toHaveURL(/dziecko$/); await expect(button(page)).toHaveText('Pomiń na razie'); await expect(button(page)).not.toHaveClass(/primary/); await expect(page.locator('.parts-bar [aria-current=step]')).toHaveText('Osoba');
    await person(page, 'Ola', 'Kowalska', PESEL.ola); await radio(page, 'córka').check(); await expect(button(page)).toHaveText('Dalej'); await expect(button(page)).toHaveClass(/primary/);
  });
  test('W-17 noworodek: od razu pusty druk, a „zwykły zasiłek” idzie dalej', async ({ page }) => {
    await open(page); await setPeriod(page, '2027-01-07'); await next(page); await radio(page, /^Noworodek/).check(); await expect(page.getByText(/osobne 56\sdni/)).toBeVisible(); await expect(page.getByRole('link', { name: /Otwórz cały druk ZUS/ })).toHaveAttribute('href', /z15.*\.pdf$/); await expect(button(page)).toHaveText('To jednak zwykły zasiłek, dalej');
    await next(page); await page.getByRole('link', { name: 'Wstecz' }).click(); await expect(radio(page, /^Dziecko jest chore/)).toBeChecked(); await expect(page.getByText(/osobne 56\sdni/)).toBeHidden();
  });
  test('W-11 zdrowe dziecko trafia do wniosku', async ({ page }) => { await open(page); await setPeriod(page, '2027-01-07'); await next(page); await radio(page, /^Dziecko jest zdrowe/).check(); await to(page, 'druk'); await create(page); expect((await stored(page)).applications[0]!.draft.kind).toBe('healthy'); });
  test('W-04 W-08 nastolatek: orzeczenie i wspólne gospodarstwo', async ({ page }) => {
    await start(page, 'orzeczenie', makePesel('2011-01-05', '0002')); await answer(page, /orzeczenie o\sznacznym/, 'Tak').check(); await to(page, 'gospodarstwo'); await expect(page.getByRole('heading', { level: 1 })).toHaveText('Czy mieszkasz razem z tym dzieckiem?'); await expect(radio(page, 'Tak')).toBeChecked(); await radio(page, 'Nie').check();
    await to(page, 'druk'); await page5(page, 3); await expect(field(page, 'decl.shared.no')).toHaveText('✕'); await expect(page.locator('.year')).toContainText(/Dzieci z\sorzeczeniem, 2027/); await expect(page.locator('.year .total')).toHaveText('1 z 30');
  });
  test('E-02 domownik może w jednym dniu', async ({ page }) => { await start(page, 'domownik'); await radio(page, 'Tak').check(); await expect(button(page)).toHaveText('Pomiń na razie'); await page.getByLabel(/W\sktóre dni domownik/).fill('09.01.2027'); await expect(button(page)).toHaveText('Dalej'); await to(page, 'druk'); await page5(page, 3); await expect(field(page, 'decl.household.days')).toHaveText('09.01.2027'); });
  test('F-09 drugi rodzic brał zasiłek', async ({ page }) => {
    await start(page, 'rodzic'); await person(page, 'Ewa', 'Nowak', PESEL.parent); await next(page); await radio(page, 'Tak').check(); await expect(button(page)).toHaveText('Pomiń na razie'); await page.getByLabel(/dni na dzieci do\s14 lat/).fill('3'); await expect(button(page)).toHaveText('Dalej');
    await to(page, 'druk'); await page5(page, 3); await expect(field(page, 'parent.days.a')).toHaveText('3'); await expect(page.locator('.year .total')).toHaveText('4 z 60');
  });
  test('F-03 nieznany rodzic i brak małżonka', async ({ page }) => { await start(page, 'rodzic'); await radio(page, 'Nieznany').check(); await expect(button(page)).toHaveText('Dalej'); await next(page); await expect(page).toHaveURL(/malzonek$/); await radio(page, 'Nie mam małżonka').check(); await to(page, 'druk'); await page5(page, 3); await expect(field(page, 'parent.unknown')).toHaveText('✕'); await page5(page, 4); await expect(field(page, 'spouse.none')).toHaveText('✕'); });
  test('F-05 małżonek spoza rodziców: jego dane i dni', async ({ page }) => {
    await start(page, 'malzonek'); await radio(page, 'Tak, ktoś inny niż rodzic dziecka').check(); await expect(button(page)).toHaveText('Pomiń na razie'); await person(page, 'Iga', 'Nowak', PESEL.parent); await radio(page, 'Nie').last().check(); await expect(button(page)).toHaveText('Dalej');
    await to(page, 'druk'); await page5(page, 4); await expect(field(page, 'spouse.firstName')).toHaveText('IGA'); await expect(field(page, 'spouse.received.no')).toHaveText('✕');
  });
  test('F-17 babcia brała na to samo dziecko, a „Nie” czyści wpis', async ({ page }) => {
    await start(page, 'krewni'); await radio(page, 'Tak').check(); await page.getByText('Inny krewny: opieka nad tą samą osobą').click(); await person(page.locator('details[open]'), 'Maria', 'Nowak', PESEL.parent); await page.getByLabel('Dni zasiłku', { exact: true }).fill('2'); await expect(button(page)).toHaveText('Dalej'); expect(await fits(page)).toBe(true);
    await to(page, 'druk'); await page5(page, 4); await expect(field(page, 'rel1.firstName')).toHaveText('MARIA'); await expect(page.locator('.year .total')).toHaveText('3 z 60');
    await at(page, '#/wniosek/krewni'); await expect(answer(page, /ktoś jeszcze z\srodziny/, 'Tak')).toBeChecked(); await answer(page, /ktoś jeszcze z\srodziny/, 'Nie').check(); await to(page, 'druk'); await page5(page, 4); await expect(field(page, 'rel1.firstName')).toHaveText(''); await expect(page.locator('.year .total')).toHaveText('1 z 60');
  });
  test('E-11 zmiana pracodawcy z dniami u poprzedniego', async ({ page }) => {
    await start(page, 'pracodawca'); await page.getByLabel('Nazwa pracodawcy', { exact: true }).fill('Nowa Firma'); await page.getByLabel('NIP pracodawcy', { exact: true }).fill(NIP); await next(page); await radio(page, 'Była, z zasiłkiem').check(); await expect(button(page)).toHaveText('Pomiń na razie'); await page.getByLabel(/dni na dzieci do\s14 lat/).fill('4'); await next(page);
    await page5(page, 3); await expect(field(page, 'decl.payer.days.a')).toHaveText('4');
  });
  test('od razu do druku i z powrotem do tego samego pytania', async ({ page }) => { await start(page, 'domownik'); await page.getByRole('link', { name: 'Przejdź od razu do druku' }).click(); expect(await gaps(page)).toContain('household'); await page.getByRole('link', { name: 'Wstecz' }).click(); await expect(page).toHaveURL(/domownik$/); });
  test('odświeżenie w środku zostawia pytanie i odpowiedzi', async ({ page }) => { await start(page, 'domownik'); await radio(page, 'Nie').check(); await page.reload(); await expect(page.getByRole('heading', { level: 1 })).toHaveText('Czy ktoś w domu może się wtedy zająć dzieckiem?'); await expect(radio(page, 'Nie')).toBeChecked(); });
  test('nowe dziecko: bez pytań o Ciebie i pracodawcę', async ({ page }) => {
    await open(page, baseState()); await page.getByRole('button', { name: 'Dodaj dziecko' }).click(); await setPeriod(page, '2027-01-07'); const seen: string[] = [];
    for (let i = 0; i < 12 && !/druk$/.test(page.url()); i++) { seen.push(page.url().split('/').pop()!); await next(page); await expect.poll(() => page.url().split('/').pop()).not.toBe(seen.at(-1)); }
    expect(seen).toEqual(['dni', 'powod', 'dziecko', 'orzeczenie', 'domownik', 'rodzic', 'malzonek', 'krewni'].filter((q) => q !== 'malzonek'));
  });
  test('kolejny wniosek omija kreator', async ({ page }) => { await open(page, baseState({ children: [child()] })); await toForm(page, '2027-01-07'); await expect(page.getByText('Krok 2 z 2')).toBeVisible(); await expect(page.getByRole('link', { name: 'Przejdź od razu do druku' })).toHaveCount(0); });
  test('na wąskim telefonie każde pytanie się mieści, a „Dalej” jest obok „Wstecz”', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 }); await open(page); await first(page).fill('2027-01-07'); await next(page);
    for (let i = 0; i < 12; i++) { expect(await fits(page), page.url()).toBe(true); const [a, b] = await page.locator('.step > .actions').first().locator('> *').evaluateAll((l) => l.map((x) => Math.round(x.getBoundingClientRect().bottom))); expect(Math.abs(a! - b!), page.url()).toBeLessThan(12); await next(page); await page.waitForTimeout(30); }
  });
  for (const [lang, name, skip] of [['en-GB', 'Question 2 of 13', 'Skip for now'], ['uk-UA', 'Питання 2 з 13', 'Поки пропустити']] as const) test.describe(lang, () => {
    test.use({ locale: lang }); test('pytania są przetłumaczone', async ({ page }) => { await open(page); await page.locator('input[type=date]').first().fill('2027-01-07'); await next(page); await expect(page.getByText(name)).toBeVisible(); await next(page); await expect(button(page)).toHaveText(skip); });
  });
});
