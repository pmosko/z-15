import type { State } from '../domain/types';
import { decryptWith, encryptWith, type Decrypted } from './crypto';

/** Pierwszy bajt mówi, jak zapisano dane; większa liczba to nowsza wersja strony. */
const PLAIN = 1, PACKED = 2, SALT = 16, IV = 12;
const toUrl = (b: Uint8Array) => { let s = ''; for (const x of b) s += String.fromCharCode(x); return btoa(s).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, ''); };
const fromUrl = (s: string) => Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0));
const through = async (b: Uint8Array<ArrayBuffer>, t: GenericTransformStream) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(t as ReadableWritablePair<Uint8Array<ArrayBuffer>, Uint8Array<ArrayBuffer>>)).arrayBuffer());

/** Dane jako krótki tekst do adresu, zaszyfrowane tym samym sposobem co plik. */
export async function encryptLink(s: State, password: string): Promise<string> {
  const raw = new TextEncoder().encode(JSON.stringify(s)), pack = 'CompressionStream' in globalThis;
  const { salt, iv, data } = await encryptWith(password, pack ? await through(raw, new CompressionStream('deflate-raw')) : raw);
  const all = new Uint8Array(1 + SALT + IV + data.length);
  all[0] = pack ? PACKED : PLAIN; all.set(salt, 1); all.set(iv, 1 + SALT); all.set(data, 1 + SALT + IV);
  return toUrl(all);
}
export async function decryptLink(code: string, password: string): Promise<Decrypted> {
  let all: Uint8Array<ArrayBuffer>;
  try { all = fromUrl(code); } catch { return { ok: false, reason: 'corrupt' }; }
  if (all.length < 1 + SALT + IV + 16 || !all[0]) return { ok: false, reason: 'corrupt' };
  if (all[0] > PACKED) return { ok: false, reason: 'newer' };
  const packed = all[0] === PACKED;
  return decryptWith(password, all.slice(1, 1 + SALT), all.slice(1 + SALT, 1 + SALT + IV), all.slice(1 + SALT + IV), undefined, packed ? (b) => through(b, new DecompressionStream('deflate-raw')) : undefined);
}
