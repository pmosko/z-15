import { expect, test, type Page } from '@playwright/test';
import { baseState, child, manual, period, record } from '../helpers/state';
import { at, createButton, fits, languages, open, pdfFrom, pickLanguage, stored } from './helpers';

const full = () => baseState({ children: [child({ lastDisabilityAnswer: null, relationship: '' })], applicant: { ...baseState().applicant, spouseId: null }, applications: [record({ periods: [period('2027-01-04')] }, { id: 'a1' })], manual: [manual({ days: { a: 2, b: 0, c: 0 } })] });
/** Polskie teksty poza drukiem i danymi osób zdradzają brak tłumaczenia. */
const polish = (page: Page) => page.evaluate(() => {
  const out: string[] = [], walk = document.createTreeWalker(document.getElementById('app')!, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) { const n = walk.currentNode, el = n.parentElement!; if (el.closest('[lang=pl]')) continue; out.push(n.textContent!); }
  for (const e of document.querySelectorAll('[aria-label]')) if (!e.closest('[lang=pl]')) out.push(e.getAttribute('aria-label')!);
  return out.filter((t) => /\sz\s/.test(` ${t} `) || /[ąęłśżźćń]|\b(nie|dziecko|wniosek|dni|pracodawcy|strona|oraz|albo|jest)\b/i.test(t.replace(/\(NIE\)|oświadczenie|płatnik składek|zasiłek opiekuńczy|umowa uaktywniająca|Usługi|urzędowe/g, '')));
});
for (const [lang, words] of [['en', { days: 'First day', next: 'Next', title: "Who is today's application for?", ready: 'The PDF is ready, but incomplete' }], ['uk', { days: 'Перший день', next: 'Далі', title: 'На кого сьогодні заява?', ready: 'PDF готовий, але неповний' }]] as const) {
  test.describe(lang, () => {
    test.use({ locale: lang === 'en' ? 'en-GB' : 'uk-UA' });
    test(`H-38 ${lang}: cały interfejs, a PDF po polsku`, async ({ page }) => {
      await open(page, full()); await expect(page.locator('html')).toHaveAttribute('lang', lang); await expect(page.getByRole('heading', { name: words.title })).toBeVisible(); expect(await polish(page)).toEqual([]); const bar = (await page.locator('#app > header').boundingBox())!; expect(bar.height).toBeLessThan(bar.width > 700 ? 80 : 135); expect(await fits(page)).toBe(true);
      for (const h of ['#/dni', '#/pomoc', '#/ustawienia', '#/dane/ty', '#/dane/dzieci', '#/dane/pracodawca', '#/dane/osoby', '#/dane/kopia']) { await at(page, h); await expect(page.locator('h1')).toBeVisible(); expect(await polish(page), h).toEqual([]); }
      await at(page, '#/'); await page.getByRole('button', { name: /^Ola/ }).click(); await page.getByLabel(words.days).fill('2027-01-07'); expect(await polish(page)).toEqual([]); await page.getByRole('button', { name: words.next, exact: true }).click(); await expect(createButton2(page)).toBeVisible(); expect(await polish(page)).toEqual([]);
      const wait = page.waitForEvent('download'); await createButton2(page).click(); const pdf = await pdfFrom(await wait); expect(pdf.text).toContain('Wniosek o zasiłek'); expect(pdf.name).toBe('20270107_Z-15_OLA.pdf'); await expect(page.getByRole('heading', { name: words.ready })).toBeVisible(); expect(await polish(page)).toEqual([]);
    });
  });
}
const createButton2 = (page: Page) => page.locator('.side .save, .get-bar .primary').filter({ visible: true });
test('H-38 przełączenie języka zostawia zaczęty wniosek, a pokrewieństwo zapisuje się po polsku', async ({ page }) => {
  await open(page, baseState()); await page.getByRole('button', { name: /^Ola/ }).click(); await page.getByLabel('Pierwszy dzień').fill('2027-01-07'); await pickLanguage(page, 'English');
  await expect(page.getByLabel('First day')).toHaveValue('2027-01-07'); await at(page, '#/dane/dzieci'); await expect(page.getByRole('radio', { name: 'daughter', exact: true })).toBeChecked(); await page.getByRole('radio', { name: 'son', exact: true }).check(); expect((await stored(page)).children[0]!.relationship).toBe('syn');
  await at(page, '#/ustawienia'); await page.getByRole('radio', { name: 'Polski' }).check(); await expect(page.getByRole('heading', { name: 'Ustawienia' })).toBeVisible();
});
test('H-38 adres z językiem i imię cyrylicą', async ({ page }) => {
  await open(page, baseState({ children: [child({ firstName: 'Оля' })] })); await page.goto('./?lang=uk'); await expect(page.getByRole('heading', { name: 'На кого сьогодні заява?' })).toBeVisible(); expect(page.url()).not.toContain('lang'); await page.getByRole('button', { name: /^Оля/ }).click(); await page.getByLabel('Перший день').fill('2027-01-07'); await page.getByRole('button', { name: 'Далі', exact: true }).click(); await expect(page.locator('[data-code=cyrillic]')).toContainText('латинськими'); await expect(createButton(page)).toHaveCount(0);
});
test('język w nagłówku: flaga, lista z klawiatury i zamykanie', async ({ page }) => {
  await open(page, baseState()); const b = languages(page), list = page.locator('.langs'); await expect(b.locator('svg.flag')).toHaveCount(1); await expect(b).toHaveText(''); await expect(list).toBeHidden(); await b.focus(); await page.keyboard.press('Enter'); await expect(list.locator('svg.flag')).toHaveCount(3); await expect(list.getByRole('button', { name: 'Polski' })).toBeFocused();
  await page.keyboard.press('Escape'); await expect(list).toBeHidden(); await expect(b).toBeFocused(); await b.click(); await page.locator('footer').click({ position: { x: 5, y: 5 } }); await expect(list).toBeHidden(); expect(await fits(page)).toBe(true); await b.click(); expect(await fits(page)).toBe(true); await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter'); await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});
