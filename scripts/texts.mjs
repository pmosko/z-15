// Wyciąga z kodu wszystkie teksty do tłumaczenia: tr('…') i tr`…`. Wstawki zamienia na {0}, {1}…
import { globSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ESC = { n: '\n', t: '\t' };
function skipString(s, i) { const q = s[i++]; while (s[i] !== q) i += s[i] === '\\' ? 2 : 1; return i + 1; }
/** Koniec wstawki `${…}`; w środku mogą być kolejne napisy i szablony. */
function skipHole(s, i) {
  for (let depth = 1; ; ) {
    const c = s[i];
    if (c === "'" || c === '"') i = skipString(s, i);
    else if (c === '`') i = readTemplate(s, i)[1];
    else { if (c === '{') depth++; if (c === '}' && --depth === 0) return i + 1; i++; }
  }
}
function readEscape(s, i) { const c = s[i + 1]; return c === 'u' ? [String.fromCharCode(parseInt(s.slice(i + 2, i + 6), 16)), i + 6] : [ESC[c] ?? c, i + 2]; }
function readTemplate(s, i) {
  let out = '', n = 0; i++;
  while (s[i] !== '`') {
    if (s[i] === '\\') { const [c, j] = readEscape(s, i); out += c; i = j; }
    else if (s[i] === '$' && s[i + 1] === '{') { out += `{${n++}}`; i = skipHole(s, i + 2); }
    else out += s[i++];
  }
  return [out, i + 1];
}
function readString(s, i) { const q = s[i++]; let out = ''; while (s[i] !== q) { if (s[i] === '\\') { const [c, j] = readEscape(s, i); out += c; i = j; } else out += s[i++]; } return out; }
export function textsIn(source) { return [...source.matchAll(/\btr(?:\((?=')|(?=`))/g)].map((m) => { const i = m.index + m[0].length; return source[i] === '`' ? readTemplate(source, i)[0] : readString(source, i); }); }
/** Teksty używane przez zmienną, a nie wprost. */
const INDIRECT = ['syn', 'córka', 'pasierb', 'pasierbica', 'dziecko w rodzinie zastępczej', 'Inne, wpiszę', 'żona', 'mąż', 'matka', 'ojciec', 'teściowa', 'teść', 'babcia', 'dziadek', 'siostra', 'brat', 'wnuczka', 'wnuk', 'macocha', 'ojczym'];
export const allTexts = () => [...new Set([...globSync('src/**/*.ts').filter((f) => !f.includes('i18n')).sort().flatMap((f) => textsIn(readFileSync(f, 'utf8'))), ...INDIRECT])];
if (process.argv[1] === fileURLToPath(import.meta.url)) allTexts().forEach((t, i) => console.log(`${i}|${t.replaceAll('\u00a0', '~')}`));
