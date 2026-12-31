import { expect, test, vi } from 'vitest';

vi.stubGlobal('__BUILD__', { version: '9.9.9', date: '2027-01-07', repo: 'pmosko/z-15' });
const { reportUrl } = await import('../../src/ui/report');

test('H-48 formularz dostaje wersję, ekran i język', () => {
  const u = new URL(reportUrl('#/wniosek/4', 'https://docs.google.com/forms/d/e/x/viewform?usp=pp_url&entry.1=WERSJA'));
  expect(u.searchParams.get('entry.1')).toBe('v9.9.9, #/wniosek/4, pl'); expect(u.hash).toBe('');
});
test('bez formularza zgłoszenie idzie na GitHub', () => expect(reportUrl('#/', '')).toBe('https://github.com/pmosko/z-15/issues/new'));
test('kopia repozytorium nie wysyła zgłoszeń do autora', async () => {
  vi.resetModules(); vi.stubGlobal('__BUILD__', { version: '9.9.9', date: '2027-01-07', repo: 'ktos/z-15' });
  expect((await import('../../src/ui/report')).reportUrl('#/')).toBe('https://github.com/ktos/z-15/issues/new');
});
