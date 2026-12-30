// Pyta prawdziwe rejestry o znane przykłady i sprawdza, czy odpowiedź ma kształt, którego używa src/lookup. Bez danych osobowych.
import { appendFileSync, writeFileSync } from 'node:fs';
const uug = (q) => `https://services.gugik.gov.pl/uug/?${new URLSearchParams(q)}`, rows = (j) => Object.values(j.results ?? {}), today = new Date().toISOString().slice(0, 10);
const CHECKS = [
  ['GUGiK: miejscowość', uug({ request: 'GetAddress', address: 'Tychy' }), (j) => rows(j).some((r) => r.city === 'Tychy' && r.simc === '0944534' && r.voivodeship && r.commune)],
  ['GUGiK: ulica', uug({ request: 'GetStreet', simc: '0944534', street: 'eduk' }), (j) => rows(j).some((r) => /Edukacji/.test(r.street))],
  ['GUGiK: kod pocztowy', uug({ request: 'GetAddress', address: 'Tychy, Edukacji 7' }), (j) => rows(j).some((r) => r.number === '7' && r.simc === '0944534' && /^\d{2}-\d{3}$/.test(r.code))],
  ['GLEIF: firma po nazwie', `https://api.gleif.org/api/v1/lei-records?${new URLSearchParams({ 'page[size]': '10', 'filter[entity.legalAddress.country]': 'PL', 'filter[entity.status]': 'ACTIVE', 'filter[entity.legalName]': 'budimex' })}`, (j) => j.data.some((d) => d.attributes.entity.registeredAt.id === 'RA000484' && /^\d{10}$/.test(d.attributes.entity.registeredAs) && d.attributes.entity.legalAddress.city)],
  ['KRS: NIP', 'https://api-krs.ms.gov.pl/api/krs/OdpisAktualny/0000028860?rejestr=P&format=json', (j) => /^\d{10}$/.test(j.odpis.dane.dzial1.danePodmiotu.identyfikatory.nip)],
  ['Wykaz VAT: firma po NIP', `https://wykazpodatnikowvat.mf.gov.pl/api/search/nip/5260250274?date=${today}`, (j) => !!j.result.subject.name],
];
const bad = [];
for (const [name, url, ok] of CHECKS) {
  let why = '', offline = false;
  for (let i = 0; i < 3; i++) {
    try {
      offline = false;
      const r = await fetch(url, { headers: { origin: 'https://pmosko.github.io', accept: 'application/json' }, signal: AbortSignal.timeout(30_000) }), cors = r.headers.get('access-control-allow-origin');
      why = !r.ok ? `HTTP ${r.status}` : !['*', 'https://pmosko.github.io'].includes(cors) ? `rejestr nie wpuszcza zapytań ze strony (CORS: ${cors})` : ok(await r.json()) ? '' : 'inny kształt odpowiedzi';
    } catch (e) { why = e.message; offline = e.message === 'fetch failed' || e.name === 'TimeoutError'; }
    if (!why) break;
    await new Promise((d) => setTimeout(d, 4000 * (i + 1)));
  }
  // GUGiK nie odpowiada serwerom GitHuba (sprawdzone 31.12.2026), a z przeglądarki w Polsce działa, więc sam brak połączenia to nie awaria.
  if (offline && name.startsWith('GUGiK')) { console.log(`– ${name}: niedostępne z tego serwera, pomijam`); continue; }
  console.log(why ? `✗ ${name}: ${why}` : `✓ ${name}`);
  if (why) bad.push(`- ${name}: ${why}`);
}
if (process.env.GITHUB_OUTPUT) { appendFileSync(process.env.GITHUB_OUTPUT, `status=${bad.length ? 'error' : 'same'}\n`); writeFileSync('registers-report.md', `Wyszukiwanie firm lub adresów może nie działać. Wpisywanie ręczne działa.\n\n${bad.join('\n')}\n\nKod: \`src/lookup\`, test: \`node scripts/check-registers.mjs\`.`); }
else if (bad.length) process.exitCode = 1;
