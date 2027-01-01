import { afterEach, describe, expect, test, vi } from 'vitest';
import { findCities, findPostcode, findStreets } from '../../src/lookup/address';
import { byName, byNip, nipOf, understand } from '../../src/lookup/company';
import { LookupError, askJson, text, wasAborted } from '../../src/lookup/http';
import { NIP } from '../helpers/state';
const go = () => new AbortController().signal, asked: string[] = [];
const reply = (fn: (url: string) => unknown, status: (url: string) => number = () => 200) => { asked.length = 0; vi.stubGlobal('fetch', vi.fn(async (u: string) => { asked.push(decodeURIComponent(u.replaceAll('+', ' '))); return new Response(JSON.stringify(fn(u) ?? null), { status: status(u) }); })); };
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });

describe('co ktoś wpisał', () => {
  test.each([['526-025-02-74', { kind: 'nip', nip: '5260250274' }], ['PL 5260250274', { kind: 'nip', nip: '5260250274' }], ['5260250275', { kind: 'badNip' }], ['eSky s. a', { kind: 'name', name: 'eSky' }], ['Firma Testowa sp. z o.o.', { kind: 'name', name: 'Firma Testowa' }], ['„Zakład” Spółka Akcyjna', { kind: 'name', name: 'Zakład' }], ['Sasa', { kind: 'name', name: 'Sasa' }], ['4F', { kind: 'name', name: '4F' }], ['a', { kind: 'short' }], ['  ', { kind: 'short' }]])('%s', (q, want) => expect(understand(q)).toEqual(want));
});
describe('firmy', () => {
  const entity = (name: string, krs: string, at = 'RA000484') => ({ attributes: { entity: { legalName: { name }, registeredAt: { id: at }, registeredAs: krs, legalAddress: { city: 'Katowice' } } } });
  test('jedno słowo: także z .pl, bez powtórek', async () => {
    reply((u) => ({ data: u.includes('.pl&') || u.endsWith('.pl') ? [entity('PRZYKŁAD.PL SA', '0000000001')] : [entity('PRZYKŁAD', '0000000002'), entity('PRZYKŁAD.PL SA', '0000000001')] }));
    expect((await byName('przykład', go())).map((c) => c.name)).toEqual(['PRZYKŁAD', 'PRZYKŁAD.PL SA']); expect(asked).toHaveLength(2); expect((await byName('dwa słowa', go()))).toHaveLength(2); expect(asked).toHaveLength(3);
  });
  test('numer z innego rejestru nie udaje KRS', async () => { reply(() => ({ data: [entity('Szkoła', '1234567890', 'RA000654')] })); expect((await byName('szkoła jedna', go()))[0]).toEqual({ name: 'Szkoła', place: 'Katowice', nip: '', krs: '' }); });
  test('firma z CEIDG ma NIP od razu, a błędny numer odrzucamy', async () => { reply(() => ({ data: [entity('ART-TEST Jan Kowalski', NIP, 'RA000486'), entity('ZŁY Jan Kowalski', '1234567890', 'RA000486')] })); expect((await byName('test jan', go())).map((c) => [c.nip, c.krs])).toEqual([[NIP, ''], ['', '']]); });
  test('po NIP', async () => { reply(() => ({ result: { subject: { name: 'FIRMA', workingAddress: null, residenceAddress: 'LIPOWA 1, 00-950 WARSZAWA' } } })); expect(await byNip(NIP, '2027-01-07', go())).toEqual([{ name: 'FIRMA', place: 'LIPOWA 1, 00-950 WARSZAWA', nip: NIP, krs: '' }]); reply(() => ({ result: { subject: null } })); expect(await byNip(NIP, '2027-01-07', go())).toEqual([]); });
  test('NIP z KRS: najpierw przedsiębiorcy, potem stowarzyszenia, zły numer odrzucony', async () => {
    const krs = (nip: string) => ({ odpis: { dane: { dzial1: { danePodmiotu: { identyfikatory: { nip } } } } } });
    reply((u) => (u.includes('rejestr=S') ? krs(NIP) : {}), (u) => (u.includes('rejestr=P') ? 404 : 200)); expect(await nipOf('0000000001', go())).toBe(NIP); reply(() => krs('1234567890')); expect(await nipOf('0000000001', go())).toBe('');
  });
});
describe('adres', () => {
  const uug = (...rows: object[]) => ({ results: Object.fromEntries(rows.map((r, i) => [i + 1, r])) });
  test('miejscowości o tej samej nazwie', async () => { reply(() => uug({ city: 'Testowo', simc: '0000001', commune: 'A', voivodeship: 'śląskie' }, { city: 'Testowo', simc: '0000002', commune: 'B', voivodeship: 'lubuskie' }, { city: 'Testowo Małe', simc: '0000003' }, { city: 'Testowo', simc: 'x' })); expect(await findCities(' testowo ', go())).toEqual([{ simc: '0000001', name: 'Testowo', where: 'gm. A, woj. śląskie' }, { simc: '0000002', name: 'Testowo', where: 'gm. B, woj. lubuskie' }]); });
  test('ulice: bez słowa „ulica”, najwyżej 8, to samo pytanie raz', async () => { reply(() => uug(...Array.from({ length: 12 }, (_, i) => ({ street: `ulica Długa ${i}` })), { street: 'Aleja Długa' })); const s = await findStreets('0000001', 'dłu', go()); expect(s).toHaveLength(8); expect(s[0]).toBe('Długa 0'); await findStreets('0000001', 'dłu', go()); expect(asked).toEqual(['https://services.gugik.gov.pl/uug/?request=GetStreet&simc=0000001&street=dłu']); });
  test('kod tylko dla tej miejscowości i tego numeru', async () => {
    reply(() => uug({ simc: '0000002', number: '7', code: '11-111' }, { simc: '0000001', number: '7A', code: '22-222' }, { simc: '0000001', number: '7', code: '33-333' })); expect(await findPostcode({ city: 'Testowo', simc: '0000001', street: '', house: '7' }, go())).toBe('33-333'); expect(asked[0]).toMatch(/address=Testowo 7$/);
    reply(() => uug({ simc: '0000001', number: '8', code: '11-111' }, { simc: '0000001', number: '8', code: '22-222' })); expect(await findPostcode({ city: 'Testowo', simc: '0000001', street: 'ul. Długa', house: '8' }, go())).toBeNull(); expect(asked[0]).toMatch(/address=Testowo, Długa 8$/);
  });
});
describe('gdy rejestr zawodzi', () => {
  test('błąd, zły JSON, inny kształt', async () => {
    reply(() => ({}), () => 500); await expect(askJson('https://x/', go())).rejects.toBeInstanceOf(LookupError);
    vi.stubGlobal('fetch', async () => new Response('<html>')); await expect(askJson('https://x/', go())).rejects.toBeInstanceOf(LookupError);
    for (const odd of [null, [], 'x', { results: 'x' }, { results: { 1: null } }, { data: { a: 1 } }]) { reply(() => odd); await expect(findCities(`Odd${JSON.stringify(odd)}`, go())).resolves.toEqual([]); await expect(byName('odd odd', go())).resolves.toEqual([]); }
  });
  test('limit czasu', async () => { vi.useFakeTimers(); vi.stubGlobal('fetch', (_u: string, o: RequestInit) => new Promise((_r, no) => o.signal!.addEventListener('abort', () => no(new DOMException('', 'AbortError'))))); const p = expect(askJson('https://x/', go())).rejects.toBeInstanceOf(LookupError); await vi.advanceTimersByTimeAsync(8001); await p; });
  test('przerwane przez nas to nie błąd rejestru', async () => { const c = new AbortController(); vi.stubGlobal('fetch', (_u: string, o: RequestInit) => new Promise((_r, no) => o.signal!.addEventListener('abort', () => no(new DOMException('', 'AbortError'))))); const p = askJson('https://x/', c.signal).catch((e) => e); c.abort(); expect(wasAborted(await p)).toBe(true); });
  test('zapytanie bez ciasteczek i adresu strony', async () => { const f = vi.fn(async (_u: string, _o: RequestInit) => new Response('{}')); vi.stubGlobal('fetch', f); await askJson('https://x/', go()); expect(f.mock.calls[0]![1]).toMatchObject({ credentials: 'omit', referrerPolicy: 'no-referrer' }); });
  test('tekst jest krótki i jednowierszowy', () => { expect(text('a\n\u0000b\u202e c')).toBe('a b c'); expect(text('x'.repeat(500))).toHaveLength(200); expect(text(5)).toBe(''); });
});
