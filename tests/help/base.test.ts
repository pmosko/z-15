import { readFileSync, readdirSync } from 'node:fs';
import { expect, test } from 'vitest';
import { LANGS } from '../../src/i18n';
import { ENTRIES, loadHelp } from '../../src/help';

const ids = ENTRIES.map((e) => e.id), rows = new Map([...readFileSync('docs/scenariusze.md', 'utf8').matchAll(/^\| ([A-HW]-\d\d) \|(.*)$/gm)].map((m) => [m[1]!, m[2]!]));
const validators = readdirSync('src/validators').map((f) => readFileSync(`src/validators/${f}`, 'utf8')).join('\n');
test('baza: numery, źródła i kody', () => {
  expect(ids.length).toBe(36); expect(new Set(ids).size).toBe(36); expect(ENTRIES.filter((e) => e.top)).toHaveLength(12);
  const codes = ENTRIES.flatMap((e) => e.codes); expect(new Set(codes).size).toBe(codes.length);
  for (const c of codes) expect(validators, c).toContain(`'${c}'`);
  for (const e of ENTRIES) {
    expect(e.id).toMatch(/^[a-z-]+$/); for (const s of e.scenarios) expect(rows.has(s), `${e.id} ${s}`).toBe(true);
    if (!['podpis', 'strona'].includes(e.topic)) { if (e.id !== 'ile-wynosi') expect(e.scenarios.length, e.id).toBeGreaterThan(0); expect(e.source, e.id).toBeTruthy(); }
    if (e.sure === true) for (const s of e.scenarios) expect(rows.get(s), `${e.id}: ${s} jest niepewny`).not.toMatch(/◐|\?/);
  }
});
test.each(LANGS.map(([l]) => l))('treść %s: komplet, do 60 słów, liczby ze stałych', async (l) => {
  for (const e of ENTRIES) expect(!!(await loadHelp(l))[e.id]!.doubt, e.id).toBe(e.sure === false);
  const words = await loadHelp(l), raw = readFileSync(`src/help/${l}.ts`, 'utf8'); expect(Object.keys(words).sort()).toEqual([...ids].sort());
  for (const [id, w] of Object.entries(words)) { expect(w.a.split(/\s+/).length, id).toBeLessThanOrEqual(l === 'en' ? 72 : 62); expect(w.q.length, id).toBeLessThan(90); expect(w.find.trim(), id).not.toBe(''); expect(w.q + w.a + w.find, id).not.toMatch(/[{}<>]/); }
  for (const a of raw.matchAll(/\ba: '([^\n]*?)', find/g)) expect(a[1]).not.toMatch(/\b(60|30|14) (dni|days|днів|дні)|\b(14|8|18) (lat|years|років)/);
  if (l !== 'pl') { const pl = await loadHelp('pl'); for (const id of ids) { expect(words[id]!.a, id).not.toBe(pl[id]!.a); expect(words[id]!.q, id).not.toBe(pl[id]!.q); } }
});
test('ukraińskie odpowiedzi nazywają pokrewieństwo tak jak lista na stronie', async () => {
  const { default: uk } = await import('../../src/i18n/uk'), a = (await loadHelp('uk')).pasierb!.a; for (const r of ['pasierb', 'pasierbica']) expect(a).toContain(`«${uk[r]}»`);
});
test('angielskie odpowiedzi nazywają przyciski tak jak strona', async () => {
  const { default: en } = await import('../../src/i18n/en'), names = new Set(Object.values(en).map((x) => x.toLowerCase()));
  for (const [id, w] of Object.entries(await loadHelp('en'))) for (const [, name] of w.a.matchAll(/“([^”]+)”/g)) expect(names.has(name!.toLowerCase()), `${id}: ${name}`).toBe(true);
});
