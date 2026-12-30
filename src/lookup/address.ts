import { askJson, dig, list, text } from './http';

const URL_ = 'https://services.gugik.gov.pl/uug/?';
export interface City { simc: string; name: string; where: string }
export interface House { city: string; simc: string; street: string; house: string }
const seen = new Map<string, unknown>();
async function ask(params: Record<string, string>, signal: AbortSignal): Promise<unknown[]> {
  const url = URL_ + new URLSearchParams(params);
  // To samo pytanie w jednej wizycie nie idzie drugi raz.
  if (!seen.has(url)) seen.set(url, dig(await askJson(url, signal), 'results'));
  return list(seen.get(url));
}
const plain = (s: string) => s.replace(/[,;]/g, ' ').replace(/\s+/g, ' ').trim();
const same = (a: string, b: string) => plain(a).toLocaleLowerCase('pl') === plain(b).toLocaleLowerCase('pl');
/** „ulica Marszałkowska” → „Marszałkowska”; aleje i place zostają z nazwą. */
export const streetName = (s: string) => s.replace(/^(ulica|ul\.)\s+/i, '');

export async function findCities(name: string, signal: AbortSignal): Promise<City[]> {
  const rows = await ask({ request: 'GetAddress', address: plain(name) }, signal);
  return rows.map((r) => ({ simc: text(dig(r, 'simc'), 7), name: text(dig(r, 'city')), where: [text(dig(r, 'commune')) && `gm. ${text(dig(r, 'commune'))}`, text(dig(r, 'voivodeship')) && `woj. ${text(dig(r, 'voivodeship'))}`].filter(Boolean).join(', ') }))
    .filter((c) => /^\d{7}$/.test(c.simc) && same(c.name, name));
}
export async function findStreets(simc: string, part: string, signal: AbortSignal): Promise<string[]> {
  const rows = await ask({ request: 'GetStreet', simc, street: plain(streetName(part)) }, signal);
  return [...new Set(rows.map((r) => streetName(text(dig(r, 'street')))).filter(Boolean))].slice(0, 8);
}
export async function findPostcode(h: House, signal: AbortSignal): Promise<string | null> {
  const rows = await ask({ request: 'GetAddress', address: plain(h.street) ? `${plain(h.city)}, ${plain(streetName(h.street))} ${plain(h.house)}` : `${plain(h.city)} ${plain(h.house)}` }, signal);
  const hit = rows.filter((r) => text(dig(r, 'simc')) === h.simc && same(text(dig(r, 'number')), h.house)).map((r) => text(dig(r, 'code'))).filter((c) => /^\d{2}-\d{3}$/.test(c));
  return new Set(hit).size === 1 ? hit[0]! : null;
}
