// Wydania: numer z package.json i opis z CHANGELOG.md.
//   node scripts/release.mjs notes          opis obecnej wersji na wyjście
//   node scripts/release.mjs bump "Tekst"   podbija ostatnią cyfrę i dopisuje wpis (dla automatów)
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const entries = (log) => log.split(/^## /m).slice(1).map((part) => {
  const [head, ...rest] = part.split('\n'), [version = '', date = ''] = head.split(' – ');
  return { version: version.trim(), date: date.trim(), notes: rest.join('\n').trim() };
});
export const notesFor = (version, log) => entries(log).find((e) => e.version === version)?.notes ?? null;
const newer = (a, b) => { const [x, y] = [a, b].map((v) => v.split('.').map(Number)), i = x.findIndex((n, k) => n !== y[k]); return i >= 0 && x[i] > y[i]; };
/** Co jest nie tak z listą zmian. Pusta lista znaczy, że wersję można wydać. */
export function problems(version, log) {
  const all = entries(log), out = [];
  if (all[0]?.version !== version) out.push(`CHANGELOG.md nie zaczyna się od wersji ${version} z package.json.`);
  for (const [i, e] of all.entries()) {
    if (!/^\d+\.\d+\.\d+$/.test(e.version) || !/^\d{4}-\d\d-\d\d$/.test(e.date)) out.push(`Zły nagłówek wpisu: ${e.version} – ${e.date}.`);
    if (!e.notes) out.push(`Pusty opis wersji ${e.version}.`);
    if (i && !newer(all[i - 1].version, e.version)) out.push(`Wersja ${all[i - 1].version} stoi nad ${e.version}, a nie jest nowsza.`);
  }
  return out;
}
export function bump(version, log, text, date) {
  const [a, b, c] = version.split('.').map(Number), next = `${a}.${b}.${c + 1}`, at = log.search(/^## /m);
  return { version: next, changelog: `${log.slice(0, at)}## ${next} – ${date}\n\n### Zmienione\n- ${text}\n\n${log.slice(at)}` };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [, , command, text] = process.argv, read = (f) => JSON.parse(readFileSync(f, 'utf8')), save = (f, x) => writeFileSync(f, `${JSON.stringify(x, null, 2)}\n`);
  const pkg = read('package.json'), log = readFileSync('CHANGELOG.md', 'utf8'), wrong = problems(pkg.version, log);
  if (wrong.length) { console.error(wrong.join('\n')); process.exit(1); }
  if (command === 'notes') console.log(notesFor(pkg.version, log));
  else if (command === 'bump' && text) {
    const next = bump(pkg.version, log, text, new Date().toISOString().slice(0, 10)), lock = read('package-lock.json');
    lock.version = lock.packages[''].version = next.version;
    writeFileSync('CHANGELOG.md', next.changelog); save('package.json', { ...pkg, version: next.version }); save('package-lock.json', lock); console.log(next.version);
  } else { console.error('Użycie: release.mjs notes | bump "Tekst"'); process.exit(1); }
}
