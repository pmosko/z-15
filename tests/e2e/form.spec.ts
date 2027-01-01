import { expect, test, type Page } from '@playwright/test';
import { FIELDS } from '../../src/pdf/fields';
import { GROUPS, groupOf } from '../../src/ui/groups';
import { makePesel } from '../helpers/ids';
import { NIP, PESEL, baseState, child, period, record } from '../helpers/state';
import { create, dialog, done, field, gaps, open, openPart, stored, toForm, warnings, issues } from './helpers';

const stranger = () => baseState({ applicant: { ...baseState().applicant, spouseId: null } });
const show = (page: Page, n: number) => page.getByRole('button', { name: `Strona ${n}`, exact: true }).click();
const openField = async (page: Page, key: string) => { await show(page, FIELDS.find((f) => f.key === key)!.page); await field(page, key).click(); await expect(dialog(page)).toBeVisible(); };
const radio = (page: Page, group: RegExp | string, name: string) => dialog(page).getByRole('group', { name: group }).getByRole('radio', { name, exact: true });
const DAYS = { a: /do 14 lat/, b: /od 14 lat albo inną/, c: /z\sorzeczeniem/ };

/** Co kliknąć i wpisać w okienku, żeby zmienić dany klucz. Zwraca oczekiwany tekst pola. */
async function change(page: Page, key: string): Promise<string> {
  const d = dialog(page), put = async (label: string | RegExp, v: string) => { await d.getByLabel(label, typeof label === 'string' ? { exact: true } : {}).fill(v); return v.toLocaleUpperCase('pl'); };
  const [part, name = ''] = [key.split('.')[0]!, key.slice(key.indexOf('.') + 1)], pesel = (yes: boolean) => d.getByRole('group', { name: 'Numer PESEL' }).getByRole('radio').nth(yes ? 0 : 1).check();
  if (key === 'account') return put('Numer konta', '11112222333344445555666677');
  if (key === 'period') { await put('Pierwszy dzień', '2027-01-11'); return '11.01.2027'; }
  if (key === 'notes') return put('Uwagi na druku', 'uwaga testowa');
  if (key === 'date.place') return put('Miejsce podpisania', 'żory');
  if (key === 'date') { await put('Data wniosku', '2027-01-06'); return '06012027'; }
  if (part === 'payer') { const kind = { nip: 'NIP', regon: 'REGON', pesel: 'PESEL', document: 'Dokument' }[name]; if (!kind) return put('Nazwa pracodawcy', 'inna firma'); await radio(page, 'Jaki numer pracodawcy podasz?', kind).check(); return put(name === 'document' ? 'Rodzaj, seria i numer dokumentu' : `${kind} pracodawcy`, name === 'document' ? 'paszport p1' : '1234567890'); }
  const yes = name.endsWith('yes'), tick = async (g: RegExp, o: string) => { await radio(page, g, o).check(); return '✕'; };
  if (key.startsWith('child.disability')) return tick(/orzeczenie o\sznacznym/, yes ? 'Tak' : 'Nie');
  if (key === 'decl.household.days') { await tick(/kto z\sTobą mieszka/, 'Tak'); return put(/W\sktóre dni/, '07.01.2027'); }
  if (key.startsWith('decl.household')) return tick(/kto z\sTobą mieszka/, yes ? 'Tak' : 'Nie');
  if (key.startsWith('decl.shared')) return tick(/powyżej 14 lat/, yes ? 'Tak' : 'Nie');
  const m = /(days|row)\.([abc])$/.exec(key), typeDays = async () => { const r = m![2] as 'a'; const v = await put(DAYS[r], '4'); return m![1] === 'row' ? '✕' : v; };
  if (key.startsWith('decl.payer')) { if (m) { await tick(/zmienił się Twój pracodawca/, 'Tak, u poprzedniego był zasiłek opiekuńczy'); return typeDays(); } return tick(/zmienił się Twój pracodawca/, { yes: 'Tak, u poprzedniego był zasiłek opiekuńczy', no: 'Tak, ale u poprzedniego nie było zasiłku opiekuńczego', unchanged: 'Nie' }[name.split('.')[1]!]!); }
  if (key === 'parent.unknown') return tick(/drugim rodzicem dziecka/, 'Rodzic jest nieznany');
  if (key === 'spouse.none') return tick(/Czy masz męża lub żonę/, 'Nie');
  if (part === 'parent' && (await d.getByRole('radio', { name: 'Ewa', exact: true }).count())) await d.getByRole('radio', { name: 'Ewa', exact: true }).check();
  const received = part === 'spouse' ? /małżonek.* dostał/ : /drugi rodzic.* dostał/;
  if (name.startsWith('received')) return tick(received, yes ? 'Tak' : 'Nie');
  if (m) { if (part !== 'rel2') await tick(received, 'Tak'); return typeDays(); }
  if (key === 'rel1.days') return put('Dni zasiłku', '5');
  if (name === 'pesel') { await pesel(true); return put('PESEL', '99010112345'); }
  if (name === 'birthDate') { await pesel(false); await put('Data urodzenia', '1980-02-03'); return '03021980'; }
  if (name === 'document') { await pesel(false); return put('Rodzaj, seria i numer dokumentu', 'dowód abc'); }
  if (name === 'relationship') { await d.getByRole('radio', { name: 'ktoś inny, wpiszę' }).check(); return put('Wpisz, kim jest dla Ciebie', 'zmiana'); }
  const label = { firstName: 'Imię', lastName: 'Nazwisko', street: 'Ulica', house: 'Numer domu', flat: 'Numer lokalu', postcode: 'Kod pocztowy', city: 'Miejscowość', country: 'Państwo', phone: 'Telefon', caregiverRelation: 'Kto się opiekował?', caredRelation: 'Kim się opiekowała ta osoba?' }[name]!;
  return put(label, name === 'postcode' ? '11-111' : name === 'phone' ? '600 700 800' : 'zmiana');
}
for (const n of [1, 2, 3, 4, 5]) test(`H-20 każde pole ze strony ${n} da się zmienić w okienku`, async ({ page }) => {
  test.setTimeout(120_000); await open(page, stranger()); await toForm(page, '2027-01-07');
  for (const f of FIELDS.filter((x) => x.page === n)) {
    await openField(page, f.key); const want = await change(page, f.key); await done(page);
    await expect(field(page, f.key), f.key).toHaveText(want); await expect(field(page, f.key), f.key).toBeFocused();
  }
});

test('H-21 podgląd równa się PDF, także przy za długim tekście i dziwnym znaku', async ({ page }) => {
  await open(page, baseState({ payer: { ...baseState().payer, name: 'BARDZO DŁUGA NAZWA '.repeat(12) }, applicant: { ...baseState().applicant, lastName: 'Kowalski語' } })); await toForm(page, '2027-01-07', '2027-01-08');
  await expect(page.locator('[data-code=text-too-long]')).toBeVisible(); await expect(page.locator('[data-code=glyph-missing]')).toBeVisible();
  const seen: string[] = [];
  for (const n of [1, 2, 3, 4, 5]) { await show(page, n); seen.push(...(await page.locator('.layer .f:not(.box)').evaluateAll((l) => l.map((x) => x.textContent ?? '')))); }
  const bare = (s: string) => s.replace(/\s/g, ''), text = bare((await create(page)).text), typed = seen.filter(Boolean);
  expect(typed.length).toBeGreaterThan(12); expect(typed).toContain('KOWALSKI?'); for (const t of typed) expect(text).toContain(bare(t));
  const a = (await stored(page)).applications[0]!.answers; expect(typed).toHaveLength(Object.keys(a.text).length);
});
test('pola leżą na kratkach obrazu strony', async ({ page }) => {
  await open(page, baseState()); await toForm(page, '2027-01-07'); await show(page, 2);
  const sheet = (await page.locator('.sheet').boundingBox())!, nip = (await field(page, 'payer.nip').boundingBox())!, f = FIELDS.find((x) => x.key === 'payer.nip')!;
  expect((nip.x - sheet.x) / sheet.width).toBeCloseTo(f.rect[0]! / 595.276, 2); expect((nip.y - sheet.y) / sheet.height).toBeCloseTo(1 - f.rect[3]! / 841.89, 2); expect(sheet.height / sheet.width).toBeCloseTo(841.89 / 595.276, 2);
});
test('żółte znikają po uzupełnieniu', async ({ page }) => {
  await open(page, baseState({ children: [child({ lastDisabilityAnswer: null, relationship: '' })] })); await toForm(page, '2027-01-07'); expect(await gaps(page)).toEqual(['child', 'disability']); await expect(page.getByRole('heading', { name: 'Do uzupełnienia: 2' })).toBeVisible();
  await expect(field(page, 'child.relationship')).toHaveClass(/missing/); await expect(field(page, 'child.disability.no')).toHaveClass(/missing/); await expect(field(page, 'child.lastName')).not.toHaveClass(/missing/);
  await openPart(page, 'child'); await expect(dialog(page).getByRole('radio', { name: 'syn', exact: true })).toBeFocused(); await dialog(page).getByRole('radio', { name: 'córka' }).check(); await done(page);
  await openPart(page, 'disability'); await dialog(page).getByRole('radio', { name: 'Nie', exact: true }).check(); await done(page); expect(await gaps(page)).toEqual([]); await expect(page.locator('.f.missing')).toHaveCount(0);
});
test('H-04 E-18 PDF mimo ostrzeżeń i bez śladu po nich', async ({ page }) => {
  await open(page, baseState({ children: [child({ lastDisabilityAnswer: null, relationship: '' })] })); await toForm(page, '2027-01-07'); await issues(page, 2);
  const pdf = await create(page); expect(pdf.pages).toBe(5); expect(pdf.text).not.toMatch(/ostrze/i);
});
test('zmiana trafia tam, gdzie mówi okienko', async ({ page }) => {
  await open(page, baseState()); await toForm(page, '2027-01-07');
  await openField(page, 'child.lastName'); await expect(dialog(page).getByText('Zmieni się też w Twoich danych')).toBeVisible(); await dialog(page).getByLabel('Nazwisko').fill('Nowa'); await done(page); expect((await stored(page)).children[0]!.lastName).toBe('Nowa');
  await openField(page, 'decl.household.yes'); await expect(dialog(page).getByText('Tylko w tym wniosku')).toBeVisible(); await done(page);
});
test('C4 poprawka: pracodawca zmienia się tylko we wniosku, ustawienia roku zostają', async ({ page }) => {
  const old = { ...baseState().payer, name: 'Dawna Firma' };
  await open(page, baseState({ payerChange: { year: 2027, answer: 'yes' }, applications: [record({ periods: [period('2027-01-04', '2027-01-06')], payerChange: 'unchanged' }, { payer: old })] })); await page.getByRole('button', { name: 'Popraw' }).click();
  await openField(page, 'payer.name'); await expect(dialog(page).getByText('Tylko w tym wniosku')).toBeVisible(); await dialog(page).getByLabel('Nazwa pracodawcy').fill('Dawna Firma SA'); await done(page);
  expect((await create(page)).text).toContain('DAWNA FIRMA SA'); const s = await stored(page);
  expect(s.payer.name).toBe('Firma Testowa sp. z o.o.'); expect(s.payerChange).toEqual({ year: 2027, answer: 'yes' }); expect(s.applications[1]!.payer).toMatchObject({ name: 'Dawna Firma SA', nip: NIP }); expect(s.applications[1]!.answers.checks).toContain('decl.payer.unchanged');
});
test('F-18 małżonek: rodzic dziecka, ktoś inny i brak', async ({ page }) => {
  await open(page, baseState()); await toForm(page, '2027-01-07'); await openField(page, 'spouse.lastName'); await expect(dialog(page).getByText(/druk każe zostawić tę część pustą/)).toBeVisible(); await expect(dialog(page).getByLabel('Nazwisko')).toHaveCount(0);
  await dialog(page).getByRole('radio', { name: /to nie jest rodzic/ }).check(); await dialog(page).getByLabel('Nazwisko').fill('Nowak'); await done(page); expect((await stored(page)).applicant).toMatchObject({ marital: 'married', spouseId: null }); expect(await gaps(page)).toEqual(['spouse']);
  await openPart(page, 'spouse'); await expect(dialog(page).getByLabel('Imię')).toBeFocused(); await page.keyboard.type('Iga'); await dialog(page).getByLabel('PESEL', { exact: true }).fill(PESEL.parent); await radio(page, /małżonek.* dostał/, 'Nie').check(); await done(page); expect(await gaps(page)).toEqual([]);
  await openField(page, 'spouse.none'); await dialog(page).getByRole('group', { name: 'Czy masz męża lub żonę?' }).getByRole('radio', { name: 'Nie', exact: true }).check(); await done(page); await expect(field(page, 'spouse.lastName')).toHaveText(''); await create(page); expect((await stored(page)).applications[0]!.draft.extra).toEqual({ text: {}, checks: [] });
});
test('brak drugiego rodzica: okienko go tworzy i przypisuje dziecku', async ({ page }) => {
  await open(page, baseState({ parents: [], children: [child({ otherParentId: null })], applicant: { ...baseState().applicant, marital: 'single', spouseId: null } })); await toForm(page, '2027-01-07'); expect(await gaps(page)).toEqual(['parent']);
  await openPart(page, 'parent'); await dialog(page).getByLabel('Imię').fill('Ewa'); await dialog(page).getByLabel('Nazwisko').fill('Nowak'); await done(page); const s = await stored(page); expect(s.parents).toHaveLength(1); expect(s.children[0]!.otherParentId).toBe(s.parents[0]!.id); await expect(field(page, 'parent.lastName')).toHaveText('NOWAK');
});
test('nieznany drugi rodzic: okienko o zasiłku wyjaśnia, czemu jest puste', async ({ page }) => {
  await open(page, baseState({ children: [child({ otherParentUnknown: true, otherParentId: null })] })); await toForm(page, '2027-01-07'); await openField(page, 'parent.received.yes'); await expect(dialog(page).getByText('Drugi rodzic jest nieznany')).toBeVisible();
});
test('Sprawdź odpowiedzi pokazuje pięć oświadczeń i prowadzi do pól', async ({ page }) => {
  await open(page, baseState()); await toForm(page, '2027-01-07'); await expect(page.locator('.said strong')).toHaveText(['NIE', 'NIE', 'nie dotyczy, na druku NIE', 'nie', 'NIE']);
  for (const g of ['disability', 'household', 'shared', 'payerChange', 'parentCare']) { await page.locator(`.said [data-group=${g}]`).click(); await expect(dialog(page)).toBeVisible(); await expect(page.locator('.pages [aria-current]')).toHaveText(String(GROUPS.find((x) => x.id === g)!.page)); await done(page); }
});
test('Esc i kliknięcie obok zostawiają wpis, fokus wraca na pole', async ({ page }) => {
  await open(page, baseState()); await toForm(page, '2027-01-07'); await openField(page, 'child.firstName'); await dialog(page).getByLabel('Imię').fill('Ala'); await page.keyboard.press('Escape'); await expect(field(page, 'child.firstName')).toHaveText('ALA'); await expect(field(page, 'child.firstName')).toBeFocused();
  await field(page, 'child.firstName').click(); await dialog(page).getByLabel('Imię').fill('Ela'); await page.mouse.click(4, 4); await expect(dialog(page)).toHaveCount(0); await expect(field(page, 'child.firstName')).toHaveText('ELA');
});
test('odświeżenie podglądu nie podmienia przycisków pod palcem', async ({ page }) => {
  let go = () => {}; const gate = new Promise<void>((f) => { go = f; }); await page.route('**/*.ttf', async (r) => { await gate; await r.continue(); });
  await open(page, baseState()); await toForm(page, '2027-01-07'); const b = page.locator('.said [data-group=household]'), h = await b.elementHandle();
  await b.hover(); await page.mouse.down(); const font = page.waitForResponse(/\.ttf/); go(); await font; await page.waitForTimeout(400); await page.mouse.up(); await expect(dialog(page)).toBeVisible(); expect(await h!.evaluate((x) => x.isConnected)).toBe(true);
});
test('nazwa przycisku pola mówi, co w nim jest', async ({ page }) => {
  await open(page, baseState()); await toForm(page, '2027-01-07'); await show(page, 2); await expect(page.getByRole('button', { name: 'Nazwisko dziecka: KOWALSKA, zmień' })).toBeVisible(); await expect(page.getByRole('button', { name: 'REGON pracodawcy: puste, zmień' })).toBeVisible();
  for (const g of GROUPS) for (const k of g.keys) expect(groupOf(k).id).toBe(g.id);
});
test('E-15 E-17 orzeczenie: najpierw puste, potem pamiętane, zmiana ostrzega', async ({ page }) => {
  await open(page, baseState({ children: [child({ lastDisabilityAnswer: null })] })); await toForm(page, '2027-01-07'); await openPart(page, 'disability'); await expect(dialog(page).locator('input:checked')).toHaveCount(0); await dialog(page).getByRole('radio', { name: 'Tak' }).check(); await done(page); await create(page);
  expect((await stored(page)).children[0]!.lastDisabilityAnswer).toBe('yes'); await page.getByRole('link', { name: 'Wróć na start' }).click(); await toForm(page, '2027-01-20'); await expect(page.locator('.said [data-group=disability]')).toContainText('TAK');
  await openPart(page, 'disability'); await dialog(page).getByRole('radio', { name: 'Nie', exact: true }).check(); await done(page); expect(await warnings(page)).toContain('disability-changed');
});
test('E-05 E-22 domownik: pole dni znika razem z odpowiedzią', async ({ page }) => {
  await open(page, baseState()); await toForm(page, '2027-01-07'); await openPart(page, 'household'); const d = dialog(page), days = d.getByLabel('W które dni domownik'); await d.getByText('Kiedy zaznaczyć „Nie”, choć ktoś jest w domu?').click(); await expect(d.getByText(/odpoczywa po nocnej zmianie/)).toBeVisible();
  await d.getByRole('radio', { name: 'Tak' }).check(); await days.fill('07.01.2027'); await d.getByRole('radio', { name: 'Nie', exact: true }).check(); await expect(days).toBeHidden(); await done(page); expect((await create(page)).text.match(/07\.01\.2027/g)).toHaveLength(1);
});
test('E-10 C-06 zmiana pracodawcy objaśniona i pamiętana w tym roku', async ({ page }) => {
  await open(page, baseState()); await toForm(page, '2027-01-07'); await openPart(page, 'payerChange'); await expect(dialog(page).getByText(/^Na razie zaznaczyliśmy odpowiedź/)).toBeVisible(); await dialog(page).getByRole('radio', { name: 'Tak, ale u poprzedniego nie było zasiłku opiekuńczego' }).check(); await expect(dialog(page).getByText(/^Na druku zaznaczymy NIE/)).toBeVisible(); await done(page); await create(page);
  const again = async (d: string, text: string | RegExp) => { await page.evaluate(() => { location.hash = '#/'; }); await toForm(page, d); await expect(page.locator('.said [data-group=payerChange]')).toContainText(text); await create(page); };
  await again('2027-01-05', 'tak, bez zasiłku u poprzedniego'); await again('2026-12-04', /nie$/);
});
test('C2 dni u poprzedniego pracodawcy na ekranie i druku są te same', async ({ page }) => {
  await open(page, baseState()); await toForm(page, '2027-01-07'); await openPart(page, 'payerChange'); await dialog(page).getByRole('radio', { name: 'Tak, u poprzedniego był zasiłek opiekuńczy' }).check(); await dialog(page).getByLabel(/^Na dzieci do\s14 lat/).fill('17'); await done(page);
  await expect(field(page, 'decl.payer.days.a')).toHaveText('17'); expect((await create(page)).text.replaceAll(' ', '')).toContain('17'); expect((await stored(page)).applications[0]!.answers.text['decl.payer.days.a']).toBe('17');
});
test('C-01 C-03 grudzień i styczeń: odpowiedź o drugim rodzicu osobno', async ({ page }) => {
  await open(page, baseState({ manual: [{ id: 'm', who: 'parent', personId: 'ewa', childId: 'ola', label: '', year: 2026, days: { a: 0, b: 0, c: 0 }, period: period('2026-12-07', '2026-12-11'), row: 'a', lastDay: null, atPreviousPayer: false }] }));
  await toForm(page, '2026-12-28', '2026-12-31'); await expect(page.locator('.said [data-group=parentCare]')).toHaveText(/2026.*TAK/); await create(page); await page.getByRole('link', { name: 'Wróć na start' }).click();
  await toForm(page, '2027-01-01', '2027-01-03'); await expect(page.locator('.said [data-group=parentCare]')).toHaveText(/2027.*NIE/); await expect(page.locator('.year .total')).toHaveText('3 z 60'); await create(page);
  expect((await stored(page)).applications.map((a) => a.answers.checks.find((c) => c.startsWith('parent.received')))).toEqual(['parent.received.yes', 'parent.received.no']);
});
test('W-15 zdrowe dziecko', async ({ page }) => {
  await open(page, baseState()); await page.getByRole('button', { name: /^Ola/ }).click(); await page.getByRole('radio', { name: /^Dziecko jest zdrowe/ }).check(); await page.getByLabel('Pierwszy dzień').fill('2027-01-07'); await page.getByRole('button', { name: 'Dalej', exact: true }).click(); await create(page); expect((await stored(page)).applications[0]!.draft.kind).toBe('healthy');
});
test('I6 szybkie kliknięcie nie tworzy uciętego PDF po cichu', async ({ page }) => {
  await page.route('**/*.ttf', async (r) => { await new Promise((f) => setTimeout(f, 1500)); await r.continue(); });
  await open(page, baseState({ payer: { ...baseState().payer, name: 'BARDZO DŁUGA NAZWA '.repeat(12) } })); await toForm(page, '2027-01-07'); await page.getByRole('button', { name: /^Pobierz/ }).click();
  await expect(page.getByText(/Nie wszystko zmieściło się na druku/)).toBeVisible(); await expect(page.locator('[data-code=text-too-long]')).toBeVisible(); await expect(page.getByRole('heading', { name: /PDF gotowy/ })).toHaveCount(0); await create(page);
});
test('dziecko od 14 lat: wspólne gospodarstwo z danych', async ({ page }) => {
  await open(page, baseState({ children: [child({ identity: { pesel: makePesel('2010-01-05'), birthDate: '', document: '' } })] })); await toForm(page, '2027-01-07'); await expect(page.locator('.said [data-group=shared]')).toContainText('TAK');
});
