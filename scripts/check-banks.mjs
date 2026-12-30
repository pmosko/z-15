// Pobiera wykaz numerów rozliczeniowych NBP i odświeża src/domain/banks.json. Wynik w GITHUB_OUTPUT: status, plik banks-report.md.
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const SOURCE = 'https://ewib.nbp.pl/plewibnra?dokNazwa=plewibnra.txt';
const CP852 = { 0xa5: 'ą', 0x86: 'ć', 0xa9: 'ę', 0x88: 'ł', 0xe4: 'ń', 0xa2: 'ó', 0x98: 'ś', 0xab: 'ź', 0xbe: 'ż', 0xa4: 'Ą', 0x8f: 'Ć', 0xa8: 'Ę', 0x9d: 'Ł', 0xe3: 'Ń', 0xe0: 'Ó', 0x97: 'Ś', 0x8d: 'Ź', 0xbd: 'Ż', 0x82: 'é', 0x84: 'ä', 0x94: 'ö', 0x81: 'ü' };
export const decode = (bytes) => Array.from(bytes, (c) => (c < 128 ? String.fromCharCode(c) : CP852[c] ?? '')).join('');

/** Nazwy z szyldu dla największych banków, według numeru banku. Reszta ma nazwę z wykazu bez formy prawnej. */
const KNOWN = { 101: 'NBP', 102: 'PKO Bank Polski', 103: 'Citi Handlowy', 113: 'Bank Gospodarstwa Krajowego (BGK)', 124: 'Bank Pekao', 154: 'Bank Ochrony Środowiska (BOŚ)', 160: 'BNP Paribas', 168: 'Plus Bank', 193: 'Bank Polskiej Spółdzielczości (BPS)', 194: 'Credit Agricole', 600: 'ZUS' };
export const nameOf = (bank, name) => KNOWN[bank] ?? name.replace(/\((?:\s|Spółka|Akcyjna|publ|Publiczna|Europejska)*\)/gi, ' ').replace(/,?\s*(Spółka Akcyjna|S\.\s?A\.|\bSA\b)/gi, ' ').replace(/Spółdzielcza Kasa Oszczędnościowo-Kredytowa/gi, 'SKOK').replace(/["„”]/g, '').replace(/\s+/g, ' ').trim();
export const parse = (text) => text.split(/\r?\n/).map((l) => l.split('\t').map((x) => x.trim())).filter((c) => /^\d{3,4}$/.test(c[0] ?? '') && /^\d{8}$/.test(c[4] ?? '') && c[1]).map((c) => ({ code: c[4], name: nameOf(c[0], c[1]) }));

/** Najkrótsze początki numerów, które wskazują jeden bank: [nazwa, 'początek początek …']. */
export function table(rows) {
  const out = new Map();
  const walk = (list, at) => {
    if (!list.length) return;
    if (new Set(list.map((r) => r.name)).size === 1) { const { name, code } = list[0]; out.set(name, [...(out.get(name) ?? []), code.slice(0, at)]); return; }
    const by = new Map();
    for (const r of list) by.set(r.code[at], [...(by.get(r.code[at]) ?? []), r]);
    for (const next of by.values()) walk(next, at + 1);
  };
  const heads = new Map();
  for (const r of rows) heads.set(r.code.slice(0, 3), [...(heads.get(r.code.slice(0, 3)) ?? []), r]);
  for (const list of heads.values()) walk(list, 3);
  return [...out].map(([name, list]) => [name, list.sort().join(' ')]).sort((a, b) => (a[1] < b[1] ? -1 : 1));
}
const prefixes = (t) => new Map(t.flatMap(([name, list]) => list.split(' ').map((p) => [p, name])));
export function lookup(t, code, map = prefixes(t)) { for (let n = 8; n > 0; n--) { const hit = map.get(code.slice(0, n)); if (hit) return hit; } return null; }

/** Banki, które na pewno istnieją; gdy ich nie widać, plik jest zepsuty albo zmienił układ. */
export const ANCHORS = [['11402004', 'mBank'], ['10201433', 'PKO Bank Polski'], ['10500002', 'ING Bank Śląski'], ['12401037', 'Bank Pekao']];
export function trouble(rows, old) {
  if (rows.length < 2000) return `Wykaz ma tylko ${rows.length} wierszy, a zwykle ma ponad 3000.`;
  const map = prefixes(table(rows));
  for (const [code, name] of ANCHORS) { const got = lookup([], code, map); if (got !== name) return `Numer ${code} powinien wskazywać ${name}, a wskazuje ${got}.`; }
  const odd = rows.find((r) => r.name.length > 120 || !/^[\p{L}\p{N} .,&'’()/+–-]+$/u.test(r.name));
  if (odd) return `Niespodziewany znak w nazwie przy numerze ${odd.code}.`;
  const before = prefixes(old), known = rows.filter((r) => lookup([], r.code, before)), moved = known.filter((r) => lookup([], r.code, before) !== r.name).length;
  return moved > known.length * 0.1 ? `Aż ${moved} z ${known.length} numerów zmienia nazwę banku.` : null;
}
export function compare(old, fresh) {
  const a = prefixes(old), b = prefixes(fresh);
  return [...b].filter(([p, n]) => a.get(p) !== n).map(([p, n]) => (a.has(p) ? `${p}: ${a.get(p)} → ${n}` : `${p}: nowy, ${n}`));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const path = 'src/domain/banks.json', old = JSON.parse(readFileSync(path, 'utf8'));
  let status = 'error', report = '';
  try {
    let bytes;
    for (let i = 0; !bytes; i++) try {
      const r = await fetch(SOURCE, { headers: { 'user-agent': 'Mozilla/5.0 (z-15 bank list check)' }, signal: AbortSignal.timeout(120_000) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      bytes = new Uint8Array(await r.arrayBuffer());
    } catch (e) { if (i === 2) throw e; await new Promise((d) => setTimeout(d, 5000 * (i + 1))); }
    const rows = parse(decode(bytes)), bad = trouble(rows, old.banks), banks = bad ? [] : table(rows);
    if (bad) report = `Nie podmieniam listy banków. ${bad}\n\nPlik: ${SOURCE}`;
    else if (JSON.stringify(banks) === JSON.stringify(old.banks)) status = 'same';
    else {
      status = 'updated'; const list = compare(old.banks, banks);
      report = `Zmian: ${list.length}\n${list.slice(0, 40).map((x) => `- ${x}`).join('\n')}`;
      writeFileSync(path, `{\n  "source": "${SOURCE}",\n  "updatedAt": "${new Date().toISOString().slice(0, 10)}",\n  "banks": [\n${banks.map((b) => `    ${JSON.stringify(b)}`).join(',\n')}\n  ]\n}\n`);
    }
  } catch (e) { report = `Nie udało się pobrać listy banków z NBP: ${e.message}`; }
  console.log(status, report);
  if (process.env.GITHUB_OUTPUT) { appendFileSync(process.env.GITHUB_OUTPUT, `status=${status}\n`); writeFileSync('banks-report.md', report); }
}
