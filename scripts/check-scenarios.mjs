// Każdy scenariusz z zakresu M ma mieć test ze swoim numerem albo wpis w docs/testy-reczne.md.
import { globSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export function missingScenarios(catalogue, sources) {
  const all = sources.join('\n'), covered = new Set(all.match(/\b[A-HW]-\d\d\b/g) ?? []);
  return [...catalogue.matchAll(/^\| ([A-HW]-\d\d) \|.*\| M \|/gm)].map((m) => m[1]).filter((id) => !covered.has(id));
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const missing = missingScenarios(readFileSync('docs/scenariusze.md', 'utf8'), [...globSync('tests/**/*.{test,spec}.ts'), 'docs/testy-reczne.md'].map((f) => readFileSync(f, 'utf8')));
  if (missing.length) { console.error('Scenariusze bez testu:', missing.join(', ')); process.exit(1); }
  console.log('Każdy scenariusz MVP ma test.');
}
