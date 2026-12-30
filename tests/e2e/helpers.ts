import { expect, type Download, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { State } from '../../src/domain/types';
import { readPdf } from '../helpers/readPdf';

export async function open(page: Page, state?: State, now = '2027-01-07T10:00:00+01:00') {
  await page.clock.setFixedTime(new Date(now));
  if (state) await page.addInitScript((s) => { if (!sessionStorage.getItem('seed')) { localStorage.setItem('z15.state', s); localStorage.setItem('z15.rev', '1'); sessionStorage.setItem('seed', '1'); } }, JSON.stringify(state));
  await page.goto('./');
}
export const stored = (page: Page): Promise<State> => page.evaluate(() => JSON.parse(localStorage.getItem('z15.state')!));
export const tab = (page: Page, name: string) => page.getByRole('navigation').getByRole('button', { name }).click();
export const answer = (page: Page, question: string | RegExp, option: string) => page.getByRole('group', { name: question }).getByRole('radio', { name: option, exact: true });
export const createButton = (page: Page) => page.getByRole('button', { name: /^Utwórz/ });
export async function pdfFrom(d: Download) { return { name: d.suggestedFilename(), ...(await readPdf(new Uint8Array(readFileSync(await d.path())))) }; }
export async function create(page: Page) {
  const wait = page.waitForEvent('download');
  await createButton(page).click();
  const r = await pdfFrom(await wait);
  await expect(page.getByRole('heading', { name: 'PDF gotowy' })).toBeVisible();
  return r;
}
export async function setPeriod(page: Page, from: string, to = from) { await page.getByLabel('Od', { exact: true }).fill(from); await page.getByLabel('Do', { exact: true }).fill(to); }
export const warnings = (page: Page) => page.locator('.warnings li').evaluateAll((l) => l.map((x) => (x as HTMLElement).dataset.code));
