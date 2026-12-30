import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { findPersonalNumbers } from '../../scripts/check-pii.mjs';
import { missingScenarios } from '../../scripts/check-scenarios.mjs';
import { ACCOUNT, PESEL } from '../helpers/state';
describe('dane osobowe w repozytorium', () => {
  test('poprawny PESEL i konto są wykrywane, także rozdzielone', () => {
    expect(findPersonalNumbers(`x ${PESEL.me} y`)).toEqual([PESEL.me]);
    expect(findPersonalNumbers(ACCOUNT.replace(/(....)/g, '$1 '))).toEqual([ACCOUNT]);
    expect(findPersonalNumbers(`PL${ACCOUNT}`)).toEqual([ACCOUNT]);
  });
  test('zwykłe liczby nie są', () => expect(findPersonalNumbers('12345678901 2027-01-07 0.000008871 99999999999')).toEqual([]));
  test('skrypt kończy się błędem na pliku z numerem', () => {
    const f = join(mkdtempSync(join(tmpdir(), 'pii-')), 'a.txt'); writeFileSync(f, PESEL.me);
    expect(spawnSync('node', ['scripts/check-pii.mjs', f]).status).toBe(1); writeFileSync(f, 'czysto'); expect(spawnSync('node', ['scripts/check-pii.mjs', f]).status).toBe(0);
  });
});
test('brakujący scenariusz jest wskazany', () => {
  const doc = '| A-01 | x | ✔ | M | y |\n| A-02 | x | ✔ | L | y |\n| H-01 | x | E | M |\n| H-02 | x | E | M |';
  expect(missingScenarios(doc, ["test('A-01 coś'", "['H-01 H-03', 1]"])).toEqual(['H-02']);
});
