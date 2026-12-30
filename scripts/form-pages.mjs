// Tworzy obrazy stron druku do podglądu z src/assets/z15.pdf. Uruchamiany ręcznie po zmianie szablonu.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const pdf = 'src/assets/z15.pdf', dir = 'src/assets/druk';
mkdirSync(dir, { recursive: true });
for (let n = 1; n <= 9; n++) {
  try { execFileSync('pdftocairo', ['-svg', '-f', String(n), '-l', String(n), pdf, `${dir}/${n}.svg`]); }
  catch (e) { console.error(e.code === 'ENOENT' ? 'Zainstaluj poppler-utils' : e.message); process.exit(1); }
}
const [, width, height] = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(readFileSync(`${dir}/1.svg`, 'utf8'));
writeFileSync(`${dir}/szablon.json`, `${JSON.stringify({ sha256: createHash('sha256').update(readFileSync(pdf)).digest('hex'), width: Number(width), height: Number(height) }, null, 2)}\n`);
console.log('Gotowe: 9 stron.');
