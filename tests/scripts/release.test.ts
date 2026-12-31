import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { bump, entries, notesFor, problems } from '../../scripts/release.mjs';

const LOG = '# Lista zmian\n\nWstęp.\n\n## 1.1.0 – 2026-12-31\n\n### Nowe\n- Pomoc\n\n## 1.0.0 – 2026-12-31\n\nPierwsze.\n';
test('numer wersji ma wpis na górze listy zmian', () => {
  const pkg = JSON.parse(readFileSync('package.json', 'utf8')), lock = JSON.parse(readFileSync('package-lock.json', 'utf8'));
  expect(problems(pkg.version, readFileSync('CHANGELOG.md', 'utf8'))).toEqual([]); expect(lock.version).toBe(pkg.version); expect(lock.packages[''].version).toBe(pkg.version);
});
test('wpisy i opis jednego wydania', () => { expect(entries(LOG).map((e: { version: string }) => e.version)).toEqual(['1.1.0', '1.0.0']); expect(notesFor('1.1.0', LOG)).toBe('### Nowe\n- Pomoc'); expect(notesFor('1.0.0', LOG)).toBe('Pierwsze.'); expect(notesFor('9.9.9', LOG)).toBeNull(); });
test('błędy: brak wpisu, zła kolejność, zła data, pusty opis', () => {
  expect(problems('1.1.0', LOG)).toEqual([]); expect(problems('1.2.0', LOG)[0]).toContain('1.2.0'); expect(problems('1.0.0', LOG)).toHaveLength(1);
  expect(problems('1.0.0', '## 1.0.0 – 2026-12-31\n\nA\n\n## 1.0.1 – 2026-12-31\n\nB\n')).toHaveLength(1); expect(problems('1.0.0', '## 1.0.0 – 31.12.2026\n\nA\n')).toHaveLength(1); expect(problems('1.0.0', '## 1.0.0 – 2026-12-31\n')).toHaveLength(1); expect(problems('1.10.0', '## 1.10.0 – 2026-12-31\n\nA\n\n## 1.9.0 – 2026-12-31\n\nB\n')).toEqual([]);
});
test('automat podbija ostatnią cyfrę i dopisuje, co się zmieniło', () => {
  const r = bump('1.1.0', LOG, 'Nowy wykaz banków.', '2027-01-04'); expect(r.version).toBe('1.1.1'); expect(problems('1.1.1', r.changelog)).toEqual([]); expect(notesFor('1.1.1', r.changelog)).toBe('### Zmienione\n- Nowy wykaz banków.'); expect(notesFor('1.1.0', r.changelog)).toBe(notesFor('1.1.0', LOG)); expect(r.changelog.startsWith('# Lista zmian\n\nWstęp.\n\n## 1.1.1')).toBe(true);
});
