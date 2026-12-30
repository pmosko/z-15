// Zatrzymuje publikację, gdy w repozytorium jest numer wyglądający na prawdziwy PESEL albo konto.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const pesel = (s) => {
  const mm = Number(s.slice(2, 4)) % 20, dd = Number(s.slice(4, 6));
  if (mm < 1 || mm > 12 || dd < 1 || dd > 31) return false;
  return (10 - ([1, 3, 7, 9, 1, 3, 7, 9, 1, 3].reduce((n, w, i) => n + w * Number(s[i]), 0) % 10)) % 10 === Number(s[10]);
};
const nrb = (s) => BigInt(`${s.slice(2)}2521${s.slice(0, 2)}`) % 97n === 1n;
export function findPersonalNumbers(text) {
  const out = [];
  for (const m of text.matchAll(/(?<![\d.])\d(?:[ \u00A0-]?\d){10,25}(?![\d])/g)) {
    const d = m[0].replace(/\D/g, '');
    if ((d.length === 11 && /^\d+$/.test(m[0]) && pesel(d)) || (d.length === 26 && nrb(d))) out.push(d);
  }
  return out;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const files = process.argv.slice(2).length ? process.argv.slice(2) : execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' }).split('\0').filter(Boolean);
  const allowed = new Set(JSON.parse(readFileSync(new URL('./allowed-numbers.json', import.meta.url), 'utf8')));
  const bad = files.filter((f) => !/\.(ttf|png|pdf)$/.test(f) && findPersonalNumbers(readFileSync(f, 'utf8')).some((n) => !allowed.has(n)));
  const forbidden = files.filter((f) => /^prywatne\/|\.z15$/.test(f));
  if (bad.length || forbidden.length) { console.error('Możliwe dane osobowe w plikach:', [...bad, ...forbidden].join(', ')); process.exit(1); }
  console.log(`Sprawdzone pliki: ${files.length}, danych osobowych nie znaleziono.`);
}
