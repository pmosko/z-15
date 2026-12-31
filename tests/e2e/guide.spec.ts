import { expect, test } from '@playwright/test';
import { fits } from './helpers';

for (const [dir, lang, cta] of [['poradnik', 'pl', 'Wypełnij wniosek'], ['en', 'en', 'Fill in the application'], ['uk', 'uk', 'Заповнити заяву']] as const) test(`poradnik ${dir}: czytelny bez skryptów, prowadzi do aplikacji w tym języku`, async ({ page, browser }, info) => {
  const errors: string[] = []; page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); }); await page.goto(`./${dir}/`);
  await expect(page.locator('html')).toHaveAttribute('lang', lang); await expect(page.locator('h1')).toHaveCount(1); expect(await page.locator('details summary').count()).toBeGreaterThan(6); await expect(page.locator('details[open]')).toHaveCount(0); await page.locator('summary').first().click(); await expect(page.locator('details p').first()).toBeVisible(); await expect(page.locator('a.ask')).toHaveAttribute('href', /#\/pomoc$/); expect(await fits(page)).toBe(true); expect(errors).toEqual([]); await expect(page.locator('link[rel=manifest]')).toHaveCount(0);
  const ld = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!); expect(ld.mainEntity.map((q: { name: string }) => q.name)).toEqual(await page.locator('details summary').allTextContents());
  await expect(page.locator('link[rel=alternate]')).toHaveCount(4); await page.getByRole('link', { name: cta }).first().click(); await expect(page.locator('#app main h1')).toBeVisible(); await expect(page.locator('html')).toHaveAttribute('lang', lang);
  const ctx = await browser.newContext({ javaScriptEnabled: false, baseURL: info.project.use.baseURL! }), plain = await ctx.newPage(); await plain.goto('./'); await expect(plain.getByRole('link', { name: 'Jak wypełnić wniosek Z-15' })).toBeVisible(); await ctx.close();
});
test('poradnik działa też po zainstalowaniu trybu offline', async ({ page, context }) => {
  await page.goto('./'); await page.evaluate(() => navigator.serviceWorker.ready); await page.reload(); await page.goto('./en/'); await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Z-15 form/);
  await context.setOffline(true); await page.reload(); await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Z-15 form/);
});
test('mapa witryny wymienia wszystkie strony', async ({ page }) => { const r = await page.request.get('./sitemap.xml'); expect(((await r.text()).match(/<loc>/g) ?? []).length).toBe(4); });
test('z poradnika do wyszukiwarki w tym samym języku', async ({ page }) => { await page.goto('./uk/'); await page.locator('a.ask').click(); await expect(page.locator('.answers details')).toHaveCount(33); await expect(page.locator('html')).toHaveAttribute('lang', 'uk'); expect(page.url()).toMatch(/#\/pomoc$/); });
