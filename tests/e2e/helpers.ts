import { expect, type Download, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { State } from '../../src/domain/types';
import { readPdf } from '../helpers/readPdf';

export async function open(page: Page, state?: State, now = '2027-01-07T10:00:00+01:00') {
  await page.clock.setFixedTime(new Date(now));
  // Testy nigdy nie pytają prawdziwych rejestrów; podstawione odpowiedzi mają pierwszeństwo.
  await page.context().route(/^https:\/\//, (r) => r.abort());
  if (state) await page.addInitScript((s) => { if (!sessionStorage.getItem('seed')) { localStorage.setItem('z15.state', s); localStorage.setItem('z15.rev', '1'); sessionStorage.setItem('seed', '1'); } }, JSON.stringify(state));
  await page.goto('./');
}
export const stored = (page: Page): Promise<State> => page.evaluate(() => JSON.parse(localStorage.getItem('z15.state')!));
export const at = async (page: Page, hash: string) => { await page.evaluate((h) => { location.hash = h; }, hash); await expect(page).toHaveURL(new RegExp(`${hash.replace(/[/#]/g, '\\$&')}$`)); };
export const menu = (page: Page, name: string) => page.getByRole('navigation', { name: 'Główna' }).getByRole('link', { name, exact: true }).click();
/** Adres zmienia się od razu, a ekran chwilę później. Bez czekania następny krok testu trafiłby w poprzednie pytanie. */
export async function next(page: Page) {
  const old = await page.locator('.step .next').elementHandle(), hash = await page.evaluate(() => location.hash); await page.locator('.step .next').click();
  if (await page.evaluate(() => location.hash) !== hash) await page.waitForFunction((el) => !el!.isConnected, old);
}
/** Idzie kreatorem do wskazanego pytania; po drodze pomija puste. */
export async function to(page: Page, question: string) {
  for (let i = 0; i < 18; i++) {
    const now = await page.evaluate(() => location.hash); if (now === `#/wniosek/${question}`) return;
    await next(page); await page.waitForTimeout(20);
  }
  throw new Error(`Nie ma pytania ${question}`);
}
/** Kreator najpierw pyta, kim się opiekujesz. */
export const toDays = async (page: Page) => { await page.locator('.step .next').waitFor(); if (!await first(page).count()) await next(page); };
/** Pierwsze „Dalej” bez dni tylko przypomina o dacie. */
export const skipDays = async (page: Page) => { await toDays(page); await next(page); await page.getByRole('button', { name: 'Kontynuuj bez dni' }).click(); };
export const answer = (page: Page, question: string | RegExp, option: string) => page.getByRole('group', { name: question }).getByRole('radio', { name: option, exact: true });
export const first = (page: Page) => page.getByLabel('Pierwszy dzień', { exact: true });
export const last = (page: Page) => page.getByLabel('Ostatni dzień', { exact: true });
export async function setPeriod(page: Page, from: string, to = from) { await toDays(page); await first(page).fill(from); await last(page).fill(to); }
/** Pulpit → dziecko → dni → druk. */
export async function toForm(page: Page, from: string, to = from, child = /^Ola/) { await page.getByRole('button', { name: child }).first().click(); await setPeriod(page, from, to); await next(page); await expect(createButton(page)).toBeVisible(); }
/** Na komputerze przycisk jest obok druku, a na telefonie na dolnym pasku. */
export const createButton = (page: Page) => page.getByRole('button', { name: /^Pobierz (PDF$|mimo)/ });
/** Ile uwag widać przy pobieraniu. */
export const issues = async (page: Page, n: number) => { const look = page.locator('.get-bar button').first(); if (await page.locator('.get-bar').isVisible()) await (n ? expect(look).toHaveText(`Do sprawdzenia: ${n}`) : expect(look).toBeHidden()); else await expect(createButton(page)).toHaveText(n ? `Pobierz mimo ostrzeżeń: ${n}` : 'Pobierz PDF'); };
export const languages = (page: Page) => page.locator('header').getByRole('button', { name: /Language/ });
export const pickLanguage = async (page: Page, name: string) => { await languages(page).click(); await page.locator('.langs').getByRole('button', { name }).click(); };
export async function pdfFrom(d: Download) { return { name: d.suggestedFilename(), ...(await readPdf(new Uint8Array(readFileSync(await d.path())))) }; }
export async function create(page: Page) {
  const wait = page.waitForEvent('download');
  await createButton(page).click();
  const r = await pdfFrom(await wait);
  await expect(page.getByRole('heading', { name: /^PDF gotowy/ })).toBeVisible();
  return r;
}
export const field = (page: Page, key: string) => page.locator(`.layer [data-key="${key}"]`);
export const dialog = (page: Page) => page.getByRole('dialog');
export const done = async (page: Page) => { await dialog(page).getByRole('button', { name: 'Gotowe' }).click(); await expect(dialog(page)).toHaveCount(0); };
/** Otwiera część druku z listy oświadczeń albo braków. */
export const openPart = async (page: Page, id: string) => { await page.locator(`.side [data-group="${id}"]`).first().click(); await expect(dialog(page)).toBeVisible(); };
/** Kody uwag i grupy żółtych pól, tak jak widzi je użytkownik. */
export const warnings = (page: Page) => page.locator('.warnings li').evaluateAll((l) => l.map((x) => (x as HTMLElement).dataset.code));
export const gaps = (page: Page) => page.locator('.todo button').evaluateAll((l) => l.map((x) => (x as HTMLElement).dataset.group));
export const fits = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
/** Numer zwolnienia jest nieobowiązkowy, więc pole trzeba najpierw rozwinąć. */
export const zla = (page: Page) => ({ fill: async (v: string) => { await page.getByRole('button', { name: /numer zwolnienia/ }).first().click(); await page.getByLabel('Seria i numer zwolnienia').first().fill(v); } });
