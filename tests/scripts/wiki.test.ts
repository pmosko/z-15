import { readFileSync, readdirSync } from 'node:fs';
import { expect, test } from 'vitest';
import { AGE } from '../../src/domain/care';
import { LIMITS } from '../../src/domain/ledger';

const DIR = 'docs/wiki', files = readdirSync(DIR), read = (f: string) => readFileSync(`${DIR}/${f}`, 'utf8'), pages = files.filter((f) => !f.startsWith('_')).map((f) => f.replace(/\.md$/, ''));
test('wiki: siedem stron, menu i stopka ze źródłem', () => { expect(pages).toHaveLength(7); const menu = read('_Sidebar.md'); for (const p of pages) expect(menu, p).toContain(`](${p})`); expect(read('_Footer.md')).toContain('docs/wiki'); });
test('linki między stronami i do plików w repozytorium prowadzą do istniejących', () => {
  for (const f of files) for (const [, to] of read(f).matchAll(/\]\(([^)]+)\)/g)) {
    const file = /^https:\/\/github\.com\/pmosko\/z-15\/blob\/main\/(.+)$/.exec(to!);
    if (file) expect(() => readFileSync(file[1]!), `${f}: ${to}`).not.toThrow(); else if (!/^https:/.test(to!)) expect(pages, `${f}: ${to}`).toContain(to!.split('#')[0]);
  }
});
test('każde ostrzeżenie jest opisane, a opisane istnieje', () => {
  const code = [...readdirSync('src/validators').map((f) => `src/validators/${f}`), 'src/pdf/place.ts'].map((f) => readFileSync(f, 'utf8')).join('\n');
  const known = new Set([...code.matchAll(/\b(?:warn|info)\(([^,]*'[^,]*),/g)].flatMap((m) => [...m[1]!.matchAll(/'([a-z0-9-]+)'/g)].map((x) => x[1]!)).concat('internal'));
  const told = new Set([...read('Skąd-ostrzeżenia.md').matchAll(/^\| `([a-z0-9-]+)` \|/gm)].map((m) => m[1]!));
  expect(known.size).toBeGreaterThan(40); expect([...known].filter((c) => !told.has(c))).toEqual([]); expect([...told].filter((c) => !known.has(c))).toEqual([]);
});
test('limity i wiek w wiki są takie jak w kodzie', () => {
  const t = read('Jak-liczymy-dni.md');
  for (const [row, n] of [['a', LIMITS.a], ['b', LIMITS.b], ['c', LIMITS.c]] as const) expect(t).toMatch(new RegExp(`^\\| \\*\\*${row}\\*\\* \\|.*\\| ${n} \\|$`, 'm'));
  expect(t).toContain(`najwyżej ${LIMITS.total} dni`); expect(t).toContain(`najwyżej ${LIMITS.totalWithoutA} dni`); for (const n of [AGE.healthy, AGE.sick, AGE.adult]) expect(t).toContain(`${n} lat`);
  const en = read('English.md'); expect(en).toContain(`${LIMITS.total} days per calendar year`); expect(en).toContain(`aged ${AGE.sick} or over the limit is ${LIMITS.b} days`); expect(en).toContain(`it is ${LIMITS.c} days`);
});
