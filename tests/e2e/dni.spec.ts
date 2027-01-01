import { expect, test } from '@playwright/test';
import { baseState, child, manual, record } from '../helpers/state';
import { at, fits, open, stored, toForm, next } from './helpers';

const list = (page: import('@playwright/test').Page) => page.locator('.entries li').filter({ has: page.getByRole('button', { name: /^Zmień: / }) });
test('H-51 dopisany wpis da się zmienić, anulować i nie liczy się dwa razy', async ({ page }) => {
  await open(page, baseState({ manual: [manual({ days: { a: 12, b: 0, c: 0 } })] })); await page.getByRole('link', { name: 'Zobacz i popraw dni' }).click();
  await expect(page.getByRole('heading', { name: 'Dni spoza tej strony' })).toBeFocused(); const change = page.getByRole('button', { name: 'Zmień: Ewa, 12 dni w 2027 r.' });
  await change.click(); const days = page.locator('.editing').getByLabel(/^Na dzieci do\s14 lat/); await expect(days).toHaveValue('12'); await days.fill('99'); await page.getByRole('button', { name: 'Anuluj' }).click();
  await expect(change).toBeFocused(); expect((await stored(page)).manual[0]!.days.a).toBe(12);
  await change.click(); await days.fill('7'); await page.getByRole('button', { name: 'Zapisz zmianę' }).click();
  await expect(page.getByRole('button', { name: 'Zmień: Ewa, 7 dni w 2027 r.' })).toBeFocused(); await expect(list(page)).toHaveCount(1); await expect(page.getByRole('row', { name: /^2027/ })).toHaveText('20270707'); expect((await stored(page)).manual).toHaveLength(1);
});
test('H-51 zmiana liczby na daty i błędna wartość', async ({ page }) => {
  await open(page, baseState({ manual: [manual({ days: { a: 3, b: 0, c: 0 } })] })); await at(page, '#/dni/dopisane'); await page.getByRole('button', { name: /^Zmień: / }).click(); const form = page.locator('.editing');
  await form.getByRole('radio', { name: 'Znam daty' }).check(); await form.getByRole('button', { name: 'Zapisz zmianę' }).click(); await expect(form.getByRole('alert')).toHaveText('Podaj poprawny pierwszy i ostatni dzień.');
  await form.getByLabel('Pierwszy dzień').fill('2027-01-04'); await form.getByLabel('Ostatni dzień').fill('2027-01-05'); await form.getByRole('button', { name: 'Zapisz zmianę' }).click(); await expect(page.getByRole('row', { name: /^2027/ })).toHaveText('20270202');
});
test('H-53 dni ponad limit: suma, kreska, skutek i osobne limity', async ({ page }) => {
  await open(page, baseState({ manual: [manual({ days: { a: 60, b: 20, c: 0 } })] })); const box = page.locator('.page.home .days');
  await expect(box.locator('.left')).toHaveText('80 z 60'); await expect(box.locator('.mark-limit')).toHaveText('limit 60'); await expect(box).toContainText('20 dni ponad limit. Za te dni zasiłek może nie przysługiwać.'); await expect(box.locator('.row-limits li')).toHaveText(['Inne chore osoby i dzieci od 14 lat: 20 z 14']);
  const [mark, bar] = [await box.locator('.mark-limit').boundingBox(), await box.locator('.bar').boundingBox()]; expect((mark!.x - bar!.x) / bar!.width).toBeCloseTo(0.75, 1);
  await box.getByRole('button', { name: /^Dlaczego\?/ }).click(); await expect(page.getByRole('dialog')).toContainText('Co, jeśli przekroczę limit dni?');
});
test('H-53 jeden dzień ponad limit: podpis kreski mieści się na telefonie', async ({ page }) => { await page.setViewportSize({ width: 320, height: 700 }); await open(page, baseState({ manual: [manual({ days: { a: 61, b: 0, c: 0 } })] })); expect(await fits(page)).toBe(true); const [m, b] = [(await page.locator('.mark-limit').boundingBox())!, (await page.locator('.bar').boundingBox())!]; expect(m.x + m.width).toBeLessThanOrEqual(b.x + b.width + 1); await expect(page.locator('.page.home .days')).toContainText('1 dzień ponad limit'); });
test('H-53 w limicie nie ma ostrzeżenia', async ({ page }) => { await open(page, baseState({ applications: [record({})] })); const box = page.locator('.page.home .days'); await expect(box.locator('.left')).toHaveText('zostało 59 z 60'); await expect(box.locator('.mark-limit, .note, .row-limits')).toHaveCount(0); });
test('H-52 druk na wąskim telefonie: jeden rząd stron, informacja ZUS pod drukiem', async ({ page }) => {
  for (const width of [320, 360, 390]) {
    await page.setViewportSize({ width, height: 760 }); if (width === 320) { await open(page, baseState()); await toForm(page, '2027-01-07'); }
    const tops = await page.locator('.pages > button').evaluateAll((l) => l.map((b) => Math.round(b.getBoundingClientRect().top))); expect(tops).toHaveLength(6); expect(new Set(tops).size, `${width}`).toBe(1); expect(await fits(page)).toBe(true); await expect(page.locator('.pages .info')).toBeHidden();
  }
  await page.getByRole('button', { name: 'Informacja ZUS (4 strony)' }).click(); await expect(page.locator('.turn')).toContainText('Informacja, strona 6'); await expect(page.locator('.turn button').last()).toBeFocused(); await expect(page.getByRole('button', { name: 'Informacja ZUS (4 strony)' })).toBeHidden();
  await page.getByRole('button', { name: 'Strona 1', exact: true }).click(); await expect(page.locator('.turn')).toContainText('Strona 1 z 5');
});
const MUM = { id: 'mama', relative: true as const, firstName: 'Zofia', lastName: 'Kowalska', relationship: 'matka', identity: { pesel: '', birthDate: '1955-03-04' as const, document: 'ABC 123' }, otherParentId: null };
test('H-54 G-16 wniosek na mamę: licznik, pasek i ostrzeżenie mówią o limicie 14 dni', async ({ page }) => {
  const mine = record({ childId: 'mama', kind: 'relative', periods: [{ from: '2027-01-08', to: '2027-01-15', zla: '' }] }, { childName: 'Zofia Kowalska' });
  await open(page, baseState({ children: [child(), child(MUM)], applications: [mine] })); await expect(page.locator('.left')).toHaveText('zostało 52 z 60'); await expect(page.locator('.row-limits')).toHaveText('Inne chore osoby i dzieci od 14 lat: 8 z 14');
  await page.getByRole('button', { name: /^Zofia/ }).click(); const year = page.locator('.year'); await expect(year.locator('.total')).toHaveText('8 z 14'); await expect(year).toContainText(/Inne chore osoby i\sdzieci od 14 lat, 2027/);
  await page.getByLabel('Pierwszy dzień').fill('2027-01-09'); await page.getByLabel('Ostatni dzień').fill('2027-01-30'); await expect(year.locator('.total')).toHaveText('23 z 14'); await expect(year).toHaveClass(/over/); await expect(year.locator('.mark-limit')).toHaveText('limit 14'); await expect(year.locator('.legend')).toContainText('ten wniosek: 15'); await expect(year.locator('.row-limits')).toHaveCount(0);
  await expect(page.locator('[data-code=limit]')).toContainText('6 dni mieści się w limicie, 9 ponad limit. Dni z innego wniosku nie liczymy drugi raz: 7.');
});
test('H-54 nowa osoba bez dat: od razu limit 14, a przy dziecku 60', async ({ page }) => {
  await open(page, baseState()); await page.getByRole('button', { name: 'Ktoś inny z rodziny' }).click(); await next(page); await expect(page.locator('.year .total')).toHaveText('0 z 14');
  await page.getByRole('link', { name: 'Start', exact: true }).click(); await page.getByRole('button', { name: /^Ola/ }).click(); await expect(page.locator('.year .total')).toHaveText('0 z 60');
});
test('H-54 dni z dwóch limitów: pod paskiem jest też suma rodziny', async ({ page }) => {
  await open(page, baseState({ children: [child(), child(MUM)], manual: [manual({ days: { a: 50, b: 0, c: 0 } })] })); await page.getByRole('button', { name: /^Zofia/ }).click(); await page.getByLabel('Pierwszy dzień').fill('2027-01-04'); await page.getByLabel('Ostatni dzień').fill('2027-01-15');
  await expect(page.locator('.year .total')).toHaveText('12 z 14'); await expect(page.locator('.row-limits .over')).toHaveText('Razem w rodzinie: 62 z 60');
});
