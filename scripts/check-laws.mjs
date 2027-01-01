// Pyta API Sejmu, czy przybyło nowelizacji aktów, na których stoją limity i odpowiedzi. Akty i to, co już przeczytane: scripts/laws.json.
import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const API = 'https://api.sejm.gov.pl/eli/acts/', FROM = 2026, SOON = 30;
/** Te wykazy mówią, co dany akt zmienił albo z czego wynika, a nie co zmieniło jego. Nieznany wykaz zgłaszamy. */
const OWN = new Set(['Akty uchylone', 'Akty uznane za uchylone', 'Akty zmienione', 'Odesłania', 'Podstawa prawna', 'Podstawa prawna z art.', 'Tekst jednolity dla aktu']);
const pl = (iso) => iso.split('-').reverse().join('.');
export const nameOf = (id) => { const [, year, pos] = id.split('/'); return `Dz.U. ${year} poz. ${pos}`; };

/** Co przybyło: akty z Dziennika Ustaw od 2026 r. Starsze są już w tekście jednolitym, a Monitor Polski to coroczne kwoty. */
export function linked(act, ignore = []) {
  if (!act || typeof act.inForce !== 'string' || !act.references || typeof act.references !== 'object') throw new Error('inny kształt odpowiedzi');
  const out = new Map();
  for (const [kind, list] of Object.entries(act.references)) {
    if (OWN.has(kind) || ignore.includes(kind)) continue;
    if (!Array.isArray(list)) throw new Error('inny kształt odpowiedzi');
    for (const { id, date } of list) if (/^DU\/\d{4}\/\d+$/.test(id) && Number(id.split('/')[1]) >= FROM) out.set(id, { id, kind, date: date?.slice(0, 10) ?? out.get(id)?.date ?? null });
  }
  return [...out.values()];
}
/** `titles`: tytuły zgłoszeń automatu, także zamkniętych. Dzięki nim o każdej zmianie mówimy raz. */
export function plan(laws, acts, titles, today) {
  const out = [], add = (x) => { if (!titles.includes(x.title)) out.push(x); };
  for (const [id, law] of Object.entries(laws)) {
    if (acts[id].inForce !== 'IN_FORCE') add({ type: 'ended', law: id, title: `Przestał obowiązywać akt: ${law.name}` });
    for (const x of linked(acts[id], law.ignore)) {
      const title = `Zmiana prawa: ${law.name}, ${nameOf(x.id)}`, left = x.date ? (Date.parse(x.date) - Date.parse(today)) / 86_400_000 : -1, fresh = !(x.id in law.known) && !titles.includes(title);
      if (fresh) out.push({ type: 'new', law: id, title, ...x });
      else if (left >= 0 && left <= SOON) add({ type: 'soon', law: id, title: `Wkrótce w życie: ${law.name}, ${nameOf(x.id)}`, ...x });
    }
  }
  return out;
}
/** Odpowiedzi z pomocy, które powołują się na dany akt. */
export function answersCiting(cited, index, words) {
  const law = /LAW = '([^']+)'/.exec(index)[1], re = new RegExp(cited);
  return [...index.matchAll(/^ {2}e\('[^']*', '([^']*)', '[^']*', '[^']*', (?:`([^`]*)`|'([^']*)'|null),/gm)].map(([, id, a, b]) => ({ id, source: (a ?? b ?? '').replaceAll('${LAW}', law) }))
    .filter((e) => re.test(e.source)).map((e) => ({ ...e, q: new RegExp(`^ {2}'?${e.id}'?: \\{ q: '([^']*)'`, 'm').exec(words)?.[1].replace(/\{\w+\}/g, '…') ?? e.id }));
}
export function report(x, law, title, answers) {
  const when = x.date ? `Wchodzi w życie: **${pl(x.date)}** (niektóre przepisy mogą wchodzić w innym dniu).` : 'API Sejmu nie podaje daty wejścia w życie.', act = `${API}${x.law}`;
  const top = x.type === 'ended' ? `Według API Sejmu ten akt już nie obowiązuje: ${act}. Trzeba znaleźć akt, który go zastąpił.`
    : `**${nameOf(x.id)}**${title ? `: ${title}` : ''}\n\n${when}\n\n- treść: ${API}${x.id}/text.pdf\n- rodzaj powiązania: ${x.kind}${law.known[x.id] ? `\n- notatka: ${law.known[x.id]}` : ''}`;
  return `${top}\n\n## Co zrobić\n\n1. ${x.kind === 'Akty zmieniające' ? `W treści znajdź artykuł, który zmienia akt: ${law.name}. Często jest daleko w długiej ustawie.` : 'Sprawdź w treści, czy dotyczy zasiłku opiekuńczego.'}\n2. Jeśli zmienia limity albo wiek, popraw \`LIMITS\` w \`src/domain/ledger.ts\` i \`AGE\` w \`src/domain/care.ts\` oraz liczby w tekstach w \`src/ui\`, \`src/validators\` i \`src/i18n\`.\n3. Sprawdź odpowiedzi poniżej oraz [listę ostrzeżeń](https://github.com/pmosko/z-15/wiki/Skąd-ostrzeżenia).\n4. Dopisz akt z notatką do \`known\` w \`scripts/laws.json\` i zamknij zgłoszenie.\n\nZmiany działają od swojej daty, więc nie publikuj ich wcześniej.\n\n## Odpowiedzi, które się na to powołują\n\n${answers.map((a) => `- ${a.q} (\`${a.id}\`): ${a.source}`).join('\n') || 'Brak.'}\n`;
}

async function get(id) {
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(API + id, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(30_000) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return await r.json();
    } catch (e) { if (i === 2) throw new Error(`${id}: ${e.message}`); await new Promise((d) => setTimeout(d, 5000 * (i + 1))); }
  }
}
// node scripts/check-laws.mjs [plik z tytułami zgłoszeń] [katalog na zgłoszenia]
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const laws = JSON.parse(readFileSync('scripts/laws.json', 'utf8')), [titlesFile, dir] = process.argv.slice(2), titles = titlesFile ? readFileSync(titlesFile, 'utf8').split('\n') : [];
  let error = '';
  try {
    const acts = {}; for (const id of Object.keys(laws)) acts[id] = await get(id);
    const found = plan(laws, acts, titles, new Date().toISOString().slice(0, 10)), index = readFileSync('src/help/index.ts', 'utf8'), words = readFileSync('src/help/pl.ts', 'utf8');
    if (dir) mkdirSync(dir, { recursive: true });
    for (const [i, x] of found.entries()) {
      const more = x.id ? await get(x.id) : {}, title = more.title ?? '', law = laws[x.law];
      x.date ??= more.entryIntoForce?.slice(0, 10) ?? null;
      console.log(`! ${x.title}`);
      if (dir) { writeFileSync(`${dir}/${i}.title`, x.title); writeFileSync(`${dir}/${i}.md`, report(x, law, title, answersCiting(law.cited, index, words))); }
    }
    if (!found.length) console.log(`Bez zmian: ${Object.values(laws).map((l) => l.name).join(', ')}.`);
  } catch (e) { error = e.message; console.log(`✗ ${error}`); }
  if (process.env.GITHUB_OUTPUT) { appendFileSync(process.env.GITHUB_OUTPUT, `status=${error ? 'error' : 'same'}\n`); writeFileSync('laws-report.md', `Nie udało się sprawdzić zmian w ustawach w API Sejmu.\n\n${error}\n`); }
  else if (error) process.exitCode = 1;
}
