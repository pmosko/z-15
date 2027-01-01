import { readFileSync, readdirSync } from 'node:fs';
import { expect, test } from 'vitest';
import { allTexts } from '../../scripts/texts.mjs';
import { AGE } from '../../src/domain/care';
import { LIMITS } from '../../src/domain/ledger';

const DIR = 'docs/wiki', files = readdirSync(DIR), read = (f: string) => readFileSync(`${DIR}/${f}`, 'utf8'), pages = files.filter((f) => !f.startsWith('_')).map((f) => f.replace(/\.md$/, ''));
test('wiki: osiem stron, menu i stopka ze źródłem', () => { expect(pages).toHaveLength(8); const menu = read('_Sidebar.md'); for (const p of pages) expect(menu, p).toContain(`](${p})`); expect(read('_Footer.md')).toContain('docs/wiki'); });
test('linki między stronami i do plików w repozytorium prowadzą do istniejących', () => {
  for (const f of files) for (const [, to] of read(f).matchAll(/\]\(([^)]+)\)/g)) {
    const file = /^https:\/\/github\.com\/pmosko\/z-15\/blob\/main\/(.+)$/.exec(to!);
    if (file) expect(() => readFileSync(file[1]!), `${f}: ${to}`).not.toThrow(); else if (!/^https:/.test(to!)) expect(pages, `${f}: ${to}`).toContain(to!.split('#')[0]);
  }
});
test('każde ostrzeżenie jest opisane, a opisane istnieje', () => {
  const code = [...readdirSync('src/validators').map((f) => `src/validators/${f}`), 'src/pdf/place.ts'].map((f) => readFileSync(f, 'utf8')).join('\n');
  const known = new Set([...code.matchAll(/\b(?:warn|info)\(([^,]*'[^,]*),/g)].flatMap((m) => [...m[1]!.matchAll(/'([a-z0-9-]+)'/g)].map((x) => x[1]!)).concat('internal'));
  const told = new Set([...read('Skąd-ostrzeżenia.md').matchAll(/\| `([a-z0-9-]+)` \|$/gm)].map((m) => m[1]!));
  expect(known.size).toBeGreaterThan(40); expect([...known].filter((c) => !told.has(c))).toEqual([]); expect([...told].filter((c) => !known.has(c))).toEqual([]);
});
test('limity i wiek w wiki są takie jak w kodzie', () => {
  const t = read('Jak-liczymy-dni.md');
  for (const [row, n] of [['a', LIMITS.a], ['b', LIMITS.b], ['c', LIMITS.c]] as const) expect(t).toMatch(new RegExp(`^\\| \\*\\*${row}\\*\\* \\([a-z]+\\) \\|.*\\| ${n} \\|$`, 'm'));
  expect(t).toContain(`najwyżej ${LIMITS.total} dni`); expect(t).toContain(`najwyżej ${LIMITS.totalWithoutA} dni`); for (const n of [AGE.healthy, AGE.sick, AGE.adult]) expect(t).toContain(`${n} lat`);
  const en = read('English.md'); expect(en).toContain(`${LIMITS.total} days per calendar year`); expect(en).toContain(`aged ${AGE.sick} or over and for other ill family members the limit is ${LIMITS.b} days`); expect(en).toContain(`it is ${LIMITS.c} days`);
});
test('komunikaty w wiki brzmią jak na stronie', () => {
  const texts = (allTexts() as string[]).map((t) => t.replace(/\{\d+\}/g, '…')), rows = [...read('Skąd-ostrzeżenia.md').matchAll(/^\| (.+?) \|.*\| `([a-z0-9-]+)` \|$/gm)];
  expect(rows.length).toBeGreaterThan(40); for (const [, message, code] of rows) expect(texts.some((t) => t.startsWith(message!)), `${code}: ${message}`).toBe(true);
});
test('wiki po ukraińsku ma te same limity', () => { const t = read('Українська.md'); expect(t).toContain(`${LIMITS.total} днів на календарний рік`); expect(t).toContain(`від ${AGE.sick} років і на інших хворих членів родини ліміт становить ${LIMITS.b} днів`); expect(t).toContain(`${LIMITS.c} днів`); });
