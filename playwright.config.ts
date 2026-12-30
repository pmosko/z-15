import { defineConfig, devices } from '@playwright/test';
const ci = !!process.env.CI, phone = { width: 390, height: 844 }, desk = { width: 1280, height: 800 };
const chrome = ci ? {} : { channel: 'chrome' };
const engines = [['chromium', { ...devices['Desktop Chrome'], ...chrome }], ...(ci ? [['firefox', devices['Desktop Firefox']], ['webkit', devices['Desktop Safari']]] as const : [])] as const;
export default defineConfig({
  testDir: 'tests/e2e', fullyParallel: true, forbidOnly: ci, retries: ci ? 1 : 0, reporter: [['line']], timeout: 45_000,
  use: { baseURL: 'http://localhost:4173/z-15/', timezoneId: 'Europe/Warsaw', locale: 'pl-PL', acceptDownloads: true, trace: 'retain-on-failure' },
  webServer: { command: 'npx vite preview --port 4173 --strictPort --base /z-15/', url: 'http://localhost:4173/z-15/', reuseExistingServer: !ci },
  projects: engines.flatMap(([name, use]) => [{ name, use: { ...use, viewport: desk } }, { name: `${name}-telefon`, use: { ...use, viewport: phone, hasTouch: true } }]),
});
