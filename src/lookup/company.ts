import { digits, isValidNip } from '../domain/identifiers';
import type { IsoDate } from '../domain/types';
import { askJson, dig, list, text } from './http';

export interface Company { name: string; place: string; nip: string; krs: string }
export type Query = { kind: 'nip'; nip: string } | { kind: 'badNip' } | { kind: 'name'; name: string } | { kind: 'short' };

/** Forma prawna i cudzysłowy tylko przeszkadzają: rejestr dopasowuje całe słowa. */
const bare = (s: string) => s.replace(/["„”'«»]/g, ' ').replace(/\b(sp(\.|ółka)?\s*z\s*o(\.|graniczoną)?\s*o(\.|dpowiedzialnością)?|s\.?\s*a\.?|spółka\s+akcyjna|sp\.?\s*[jkp]\.?|sp\.?\s*k\.?\s*a\.?|spółka\s+(jawna|komandytowa|partnerska))\s*$/iu, ' ').replace(/[,;*]/g, ' ').replace(/\s+/g, ' ').trim();
export function understand(input: string): Query {
  const d = digits(input);
  if (!/\p{L}/u.test(input.replace(/^\s*(pl|nip)\b/i, '')) && d.length >= 9) return isValidNip(d) ? { kind: 'nip', nip: d } : { kind: 'badNip' };
  const name = bare(input) || text(input);
  return name.length < 2 ? { kind: 'short' } : { kind: 'name', name };
}
/** Tyle firm pokazujemy naraz; przy pełnej liście może być ich więcej. */
export const MANY = 10;
async function gleif(name: string, signal: AbortSignal): Promise<Company[]> {
  const q = new URLSearchParams({ 'page[size]': String(MANY), 'filter[entity.legalAddress.country]': 'PL', 'filter[entity.status]': 'ACTIVE', 'filter[entity.legalName]': name });
  return list(dig(await askJson(`https://api.gleif.org/api/v1/lei-records?${q}`, signal), 'data')).map((r) => {
    const e = dig(r, 'attributes', 'entity'), krs = text(dig(e, 'registeredAs'), 20);
    // RA000484 to KRS, a RA000486 to CEIDG, gdzie numerem firmy jest jej NIP. Inne rejestry mają własne numery.
    const at = dig(e, 'registeredAt', 'id');
    return { name: text(dig(e, 'legalName', 'name')), place: text(dig(e, 'legalAddress', 'city'), 80), nip: at === 'RA000486' && isValidNip(krs) ? krs : '', krs: at === 'RA000484' && /^\d{10}$/.test(krs) ? krs : '' };
  }).filter((c) => c.name);
}
export async function byName(name: string, signal: AbortSignal): Promise<Company[]> {
  // „esky” to w rejestrze jedno słowo „ESKY.PL”, więc przy jednym słowie pytamy też o tę postać.
  const all = await Promise.all((/^[^\s.]+$/.test(name) ? [name, `${name}.pl`] : [name]).map((n) => gleif(n, signal)));
  const key = (c: Company) => c.krs || c.nip || `${c.name}|${c.place}`, out = new Map(all.flat().map((c) => [key(c), c]));
  return [...out.values()].slice(0, MANY);
}
export async function byNip(nip: string, today: IsoDate, signal: AbortSignal): Promise<Company[]> {
  const s = dig(await askJson(`https://wykazpodatnikowvat.mf.gov.pl/api/search/nip/${nip}?date=${today}`, signal), 'result', 'subject'), name = text(dig(s, 'name'));
  return name ? [{ name, place: text(dig(s, 'workingAddress')) || text(dig(s, 'residenceAddress')), nip, krs: '' }] : [];
}
/** Numer KRS nie mówi, czy to przedsiębiorca, czy stowarzyszenie, więc próbujemy obu rejestrów. */
export async function nipOf(krs: string, signal: AbortSignal): Promise<string> {
  for (const register of ['P', 'S']) {
    const nip = text(dig(await askJson(`https://api-krs.ms.gov.pl/api/krs/OdpisAktualny/${krs}?rejestr=${register}&format=json`, signal, [404]), 'odpis', 'dane', 'dzial1', 'danePodmiotu', 'identyfikatory', 'nip'), 10);
    if (isValidNip(nip)) return nip;
  }
  return '';
}
