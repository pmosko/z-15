import { expect, test, type Page } from '@playwright/test';
import { NIP, NIP2, baseState, period, record } from '../helpers/state';
import { createButton, at, dialog, done, field, first, open, stored, toForm, to, next } from './helpers';

const json = (body: unknown, status = 200) => ({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(body) });
const rows = (...r: object[]) => ({ results: Object.fromEntries(r.map((x, i) => [i + 1, x])) });
/** Podstawione rejestry: testy nigdy nie pytają prawdziwych. Zwraca listę zapytań, które wyszły ze strony. */
async function registers(page: Page, slow = 0) {
  const asked: string[] = [];
  await page.route(/^https:\/\//, async (r) => {
    const u = new URL(r.request().url()), q = Object.fromEntries(u.searchParams); asked.push(decodeURIComponent(r.request().url().replaceAll('+', ' '))); expect(r.request().headers()).not.toHaveProperty('referer');
    if (u.host === 'services.gugik.gov.pl') {
      if (q.request === 'GetStreet') { if (slow && q.street === 'edu') await new Promise((f) => setTimeout(f, slow)); return r.fulfill(json(rows(...['ulica Edukacji', 'ulica Edwarda', 'Aleja Edukacji Narodowej'].filter((s) => s.toLowerCase().includes(q.street!.toLowerCase())).map((street) => ({ street }))))); }
      const [, city, house] = /^(\D+?)(?: ([\d]\S*))?$/.exec(q.address!)!;
      if (!house) return r.fulfill(json(city === 'Tychy' ? rows({ city: 'Tychy', simc: '0000001', commune: 'Tychy', voivodeship: 'śląskie' }) : city === 'Testowo' ? rows({ city: 'Testowo', simc: '0000002', commune: 'A', voivodeship: 'śląskie' }, { city: 'Testowo', simc: '0000003', commune: 'B', voivodeship: 'lubuskie' }) : { results: null }));
      return r.fulfill(json(rows({ simc: '0000001', number: '7', code: '43-100' }, { simc: '0000001', number: '9', code: '43-109' }, { simc: '0000003', number: '7', code: '65-001' })));
    }
    if (u.host === 'api.gleif.org') { const e = (name: string, id: string, krs: string) => ({ attributes: { entity: { legalName: { name }, registeredAt: { id }, registeredAs: krs, legalAddress: { city: 'Katowice' } } } }); return r.fulfill(json({ data: q['filter[entity.legalName]'] === 'przykład.pl' ? [e('PRZYKŁAD.PL SPÓŁKA AKCYJNA', 'RA000484', '0000000001'), e('<img src=x onerror=alert(1)>', 'RA000654', '1')] : [] })); }
    if (u.host === 'api-krs.ms.gov.pl') return r.fulfill(json({ odpis: { dane: { dzial1: { danePodmiotu: { identyfikatory: { nip: NIP2 } } } } } }));
    if (u.host === 'wykazpodatnikowvat.mf.gov.pl') return r.fulfill(json({ result: { subject: u.pathname.endsWith(NIP2) ? { name: 'FIRMA Z WYKAZU', workingAddress: 'LIPOWA 1, KATOWICE' } : null } }));
    return r.abort();
  });
  return asked;
}
const empty = () => baseState({ applicant: { ...baseState().applicant, address: { street: '', house: '', flat: '', postcode: '', city: '', country: '' } } });
const label = (page: Page, l: string) => page.getByLabel(l, { exact: true });
const consent = (page: Page) => page.getByRole('checkbox', { name: 'Podpowiadaj adresy' });

test('H-11 po wyłączeniu podpowiedzi i bez „Szukaj” nic nie wychodzi', async ({ page }) => {
  const asked = await registers(page); await open(page, empty()); await at(page, '#/ustawienia'); await expect(consent(page)).toBeChecked(); await consent(page).uncheck(); await at(page, '#/dane/ty'); await expect(consent(page)).toHaveCount(0); await label(page, 'Miejscowość').fill('Tychy'); await label(page, 'Ulica').fill('edu'); await label(page, 'Numer domu').fill('7'); await label(page, 'Numer domu').blur();
  await at(page, '#/dane/pracodawca'); await label(page, 'Znajdź pracodawcę').fill('przykład'); await page.waitForTimeout(1500); expect(asked).toEqual([]);
});
test('H-28 adres: miejscowość, trzy litery ulicy, numer, a kod wpisuje się sam', async ({ page }) => {
  const asked = await registers(page); await open(page, empty()); await at(page, '#/dane/ty'); await label(page, 'Miejscowość').fill('Tychy'); await label(page, 'Ulica').pressSequentially('eduk', { delay: 60 });
  const list = page.getByRole('listbox'); await expect(list.getByRole('option')).toHaveText(['Edukacji', 'Aleja Edukacji Narodowej']); expect(asked.filter((u) => u.includes('GetStreet'))).toEqual(['https://services.gugik.gov.pl/uug/?request=GetStreet&simc=0000001&street=eduk']);
  await page.keyboard.press('ArrowDown'); await expect(label(page, 'Ulica')).toHaveAttribute('aria-activedescendant', /-0$/); await page.keyboard.press('Enter'); await expect(label(page, 'Ulica')).toHaveValue('Edukacji'); await expect(list).toBeHidden();
  await label(page, 'Numer lokalu').fill('55'); await label(page, 'Numer domu').fill('7'); await expect(label(page, 'Kod pocztowy')).toHaveValue('43-100'); await label(page, 'Numer domu').fill('9'); await expect(label(page, 'Kod pocztowy')).toHaveValue('43-109');
  expect((await stored(page)).applicant.address).toMatchObject({ city: 'Tychy', street: 'Edukacji', house: '9', postcode: '43-109' }); for (const u of asked) { expect(u).toMatch(/^https:\/\/services\.gugik\.gov\.pl\/uug\/\?/); expect(u).not.toMatch(/55|Kowalski|9005/); }
});
test('kod wpisany ręcznie zostaje, a rejestr tylko proponuje', async ({ page }) => {
  await registers(page); const s = empty(); s.applicant.address = { ...s.applicant.address, city: 'Tychy', street: 'Edukacji', postcode: '00-001' }; await open(page, s); await at(page, '#/dane/ty'); await label(page, 'Numer domu').fill('7'); await page.getByRole('button', { name: 'Wstaw 43-100' }).waitFor(); await expect(label(page, 'Kod pocztowy')).toHaveValue('00-001'); await page.getByRole('button', { name: 'Wstaw 43-100' }).click(); await expect(label(page, 'Kod pocztowy')).toHaveValue('43-100');
});
test('miejscowości o tej samej nazwie i wieś bez ulic', async ({ page }) => {
  await registers(page); await open(page, empty()); await at(page, '#/dane/ty'); await label(page, 'Miejscowość').fill('Testowo'); await label(page, 'Miejscowość').blur(); await page.getByLabel('Która to miejscowość?').selectOption({ label: 'Testowo, gm. B, woj. lubuskie' }); await label(page, 'Numer domu').fill('7'); await expect(label(page, 'Kod pocztowy')).toHaveValue('65-001');
  await label(page, 'Miejscowość').fill('Nigdzie'); await label(page, 'Miejscowość').blur(); await expect(page.getByText(/Nie ma takiej miejscowości/)).toBeVisible(); await expect(page.getByLabel('Która to miejscowość?')).toHaveCount(0);
});
test('spóźniona odpowiedź nie zmienia nowszego tekstu', async ({ page }) => {
  await registers(page, 1500); await open(page, empty()); await at(page, '#/dane/ty'); await label(page, 'Miejscowość').fill('Tychy'); await label(page, 'Ulica').fill('edu'); await page.waitForTimeout(900); await label(page, 'Ulica').fill('edw'); const o = page.locator('.combo').getByRole('option'); await expect(o).toHaveText(['Edwarda']); await page.waitForTimeout(1200); await expect(o).toHaveText(['Edwarda']); await page.keyboard.press('Escape'); await expect(o).toHaveCount(0); await expect(label(page, 'Ulica')).toHaveValue('edw');
});
test('H-40 podpowiedzi są włączone od razu, wyłącza się je w Ustawieniach, a za granicą ich nie ma', async ({ page }) => {
  const asked = await registers(page); await open(page, empty()); await at(page, '#/dane/ty'); await expect(consent(page)).toHaveCount(0); await expect(page.getByText(/państwowy rejestr adresów/)).toBeVisible(); await label(page, 'Miejscowość').fill('Tychy'); const start = Date.now(); await label(page, 'Ulica').fill('edu'); await expect(page.getByRole('option').first()).toBeVisible(); expect(Date.now() - start).toBeLessThan(2500);
  await label(page, 'Państwo').fill('Czechy'); await expect(page.getByText(/państwowy rejestr adresów/)).toBeHidden(); let n = asked.length; await label(page, 'Ulica').fill('edukacji'); await page.waitForTimeout(1500); expect(asked).toHaveLength(n); await label(page, 'Państwo').fill('');
  await page.getByRole('link', { name: 'Ustawieniach' }).click(); await consent(page).uncheck(); expect(await page.evaluate(() => localStorage.getItem('z15.podpowiedzi'))).toBe('0'); await page.reload(); await expect(consent(page)).not.toBeChecked(); await at(page, '#/dane/ty'); n = asked.length; await label(page, 'Ulica').fill('edw'); await page.waitForTimeout(1500); expect(asked).toHaveLength(n);
});
test('H-27 firma po nazwie: NIP dochodzi z KRS, a nazwa to zwykły tekst', async ({ page }) => {
  const asked = await registers(page); await open(page, baseState()); await at(page, '#/dane/pracodawca'); await label(page, 'Znajdź pracodawcę').fill('Przykład S. A.'); await page.keyboard.press('Enter'); const list = page.locator('.found button'); await expect(list).toHaveCount(0);
  await label(page, 'Znajdź pracodawcę').fill('przykład'); await page.getByRole('button', { name: 'Szukaj' }).click(); await expect(list).toHaveCount(2); await expect(list.nth(1)).toContainText('<img src=x'); await list.first().click(); await expect(label(page, 'Nazwa pracodawcy')).toHaveValue('PRZYKŁAD.PL SPÓŁKA AKCYJNA'); await expect(label(page, 'NIP pracodawcy')).toHaveValue(NIP2.replace(/^(...)(...)(..)(..)$/, '$1 $2 $3 $4')); expect((await stored(page)).payer).toMatchObject({ name: 'PRZYKŁAD.PL SPÓŁKA AKCYJNA', nip: NIP2 });
  expect(asked.at(-1)).toContain('/OdpisAktualny/0000000001'); await label(page, 'Znajdź pracodawcę').fill('przykład'); await page.getByRole('button', { name: 'Szukaj' }).click(); await list.nth(1).click(); await expect(page.getByText(/NIP-u\snie ma w\srejestrze/)).toBeVisible(); await expect(label(page, 'NIP pracodawcy')).toHaveValue('');
});
test('firma po NIP, zły NIP i brak wyniku', async ({ page }) => {
  const asked = await registers(page); await open(page, baseState()); await at(page, '#/dane/pracodawca'); const q = label(page, 'Znajdź pracodawcę'), go = page.getByRole('button', { name: 'Szukaj' });
  await q.fill('1234567890'); await go.click(); await expect(page.getByText(/Ten NIP jest błędny/)).toBeVisible(); expect(asked).toEqual([]); await q.fill(NIP); await go.click(); await expect(page.getByText(/Nic nie znaleziono/)).toBeVisible(); await q.fill(NIP2); await go.click(); await page.locator('.found button').click(); expect((await stored(page)).payer).toMatchObject({ name: 'FIRMA Z WYKAZU', nip: NIP2 });
});
test('przy „Popraw” znaleziona firma zmienia tylko wniosek', async ({ page }) => {
  await registers(page); await open(page, baseState({ applications: [record({ periods: [period('2027-01-04')] })] })); await page.getByRole('button', { name: 'Popraw' }).click(); await page.getByRole('button', { name: 'Strona 2', exact: true }).click(); await field(page, 'payer.name').click(); await label(page, 'Znajdź pracodawcę').fill(NIP2); await dialog(page).getByRole('button', { name: 'Szukaj' }).click(); await page.locator('.found button').click(); await done(page); await expect(field(page, 'payer.name')).toHaveText('FIRMA Z WYKAZU'); expect((await stored(page)).payer.nip).toBe(NIP);
});
test('H-29 awaria rejestrów: komunikat, a wpisane dane zostają', async ({ page }) => {
  await page.route(/^https:\/\//, (r) => r.abort()); await open(page, empty()); await at(page, '#/dane/ty'); await label(page, 'Miejscowość').fill('Tychy'); await label(page, 'Ulica').fill('Edukacji'); await expect(page.getByText(/Rejestr adresów teraz nie odpowiada/)).toBeVisible(); expect((await stored(page)).applicant.address).toMatchObject({ city: 'Tychy', street: 'Edukacji' });
  await at(page, '#/dane/pracodawca'); await label(page, 'Znajdź pracodawcę').fill('przykład'); await page.getByRole('button', { name: 'Szukaj' }).click(); await expect(page.getByText(/Rejestr teraz nie odpowiada/)).toBeVisible(); expect((await stored(page)).payer.nip).toBe(NIP);
});
test('nawigacja pod drukiem i pobranie z ostatniej strony', async ({ page }) => {
  await open(page, baseState()); await toForm(page, '2027-01-07'); const on = page.locator('.pages [aria-current]'), turn = page.locator('.turn'); await expect(on).toHaveText('1'); await expect(turn.getByRole('button')).toHaveCount(1); await turn.getByRole('button', { name: 'Strona 2 →' }).click(); await expect(on).toHaveText('2'); await expect(on).toBeInViewport(); await turn.getByRole('button', { name: '← Strona 1' }).click(); await expect(on).toHaveText('1');
  for (let i = 2; i <= 5; i++) await turn.getByRole('button', { name: `Strona ${i} →` }).click(); const wait = page.waitForEvent('download'); await expect(turn.getByRole('button')).toHaveText(['← Strona 4']); await createButton(page).click(); expect((await wait).suggestedFilename()).toMatch(/\.pdf$/); await expect(page.getByRole('heading', { name: 'PDF gotowy. Teraz go podpisz' })).toBeVisible();
});
test('wersja w stopce prowadzi do wydania z listą zmian, a wygląd jest w ustawieniach', async ({ page }) => {
  await open(page, baseState()); const v = page.locator('footer a[href*="/releases/"]'); await expect(v).toHaveText(/^\d+\.\d+\.\d+$/); await expect(v).toHaveAttribute('href', /^https:\/\/github\.com\/pmosko\/z-15\/releases\/tag\/v\d+\.\d+\.\d+$/); await page.getByRole('navigation', { name: 'Główna' }).getByRole('link', { name: 'Ustawienia' }).click(); await expect(page.getByRole('group', { name: 'Motyw' }).last()).toBeVisible(); await at(page, '#/dane/ty'); await expect(page.getByRole('navigation', { name: 'Dane' }).getByRole('link')).toHaveCount(5);
});
test('kreator: adres z podpowiedzi trafia na druk', async ({ page }) => {
  await registers(page); await open(page); await next(page); await first(page).fill('2027-01-07'); await to(page, 'adres'); await label(page, 'Miejscowość').fill('Tychy'); await label(page, 'Ulica').fill('edu'); await page.getByRole('option', { name: 'Edukacji', exact: true }).click(); await label(page, 'Numer domu').fill('7'); await expect(label(page, 'Kod pocztowy')).toHaveValue('43-100'); await to(page, 'druk'); await page.getByRole('button', { name: 'Strona 1', exact: true }).click(); await expect(field(page, 'me.postcode')).toHaveText('43-100'); await expect(field(page, 'me.street')).toHaveText('EDUKACJI');
});
test('H-28 miasto podpowiada strona, bez pytania rejestru o początek nazwy', async ({ page }) => {
  const asked = await registers(page); await open(page, empty()); await at(page, '#/dane/ty'); const town = label(page, 'Miejscowość'), option = page.getByRole('option');
  await town.pressSequentially('Biel', { delay: 20 }); await expect(option).toHaveText(['Bielsko-Biała', 'Bielawa', 'Bielsk Podlaski']); expect(asked).toEqual([]); await option.first().click(); await expect(town).toHaveValue('Bielsko-Biała'); await expect(option).toHaveCount(0); await expect.poll(() => asked.length).toBeGreaterThan(0); expect(asked.every((u) => u.includes('Bielsko-Bia'))).toBe(true);
  await town.fill('tych'); await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter'); await expect(town).toHaveValue('Tychy');
});
