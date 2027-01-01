// Scenariusz „tak” ma mieć test ze swoim numerem albo wpis w docs/testy-reczne.md, a „nie” nie może go mieć: to znaczy, że katalog jest nieaktualny.
import { globSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export function missingScenarios(catalogue, sources) {
  const all = sources.join('\n'), covered = new Set(all.match(/\b[A-HW]-\d\d\b/g) ?? []);
  const rows = [...catalogue.matchAll(/^\| ([A-HW]-\d\d) \|(.*)$/gm)].map((m) => ({ id: m[1], works: /\| (tak|nie) \|/.exec(m[2])?.[1] }));
  return { missing: rows.filter((r) => r.works === 'tak' && !covered.has(r.id)).map((r) => r.id), stale: rows.filter((r) => r.works === 'nie' && covered.has(r.id)).map((r) => r.id), unmarked: rows.filter((r) => !r.works).map((r) => r.id) };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { missing, stale, unmarked } = missingScenarios(readFileSync('docs/scenariusze.md', 'utf8'), [...globSync('tests/**/*.{test,spec}.ts'), 'docs/testy-reczne.md'].map((f) => readFileSync(f, 'utf8')));
  if (missing.length) console.error('Scenariusze bez testu:', missing.join(', '));
  if (stale.length) console.error('Oznaczone „nie”, a mają test:', stale.join(', '));
  if (unmarked.length) console.error('Bez „tak” albo „nie”:', unmarked.join(', '));
  if (missing.length || stale.length || unmarked.length) process.exit(1);
  console.log('Każdy działający scenariusz ma test.');
}
