import type { State } from '../domain/types';
import { migrate } from './transfer';

const ITERATIONS = 600_000, MAX_ITERATIONS = 5_000_000;
export const MIN_PASSWORD = 12;
export const FORMAT = 'z15-export', VERSION = 1;

const toB64 = (b: Uint8Array) => { let s = ''; for (const x of b) s += String.fromCharCode(x); return btoa(s); };
const fromB64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function key(password: string, salt: Uint8Array<ArrayBuffer>, iterations: number): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password.normalize('NFC')), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

type Bytes = Uint8Array<ArrayBuffer>;
export async function encryptWith(password: string, plain: Bytes): Promise<{ salt: Bytes; iv: Bytes; data: Bytes }> {
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  return { salt, iv, data: new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await key(password, salt, ITERATIONS), plain)) };
}
export async function encryptState(s: State, password: string): Promise<string> {
  const { salt, iv, data } = await encryptWith(password, new TextEncoder().encode(JSON.stringify(s)));
  return JSON.stringify({ format: FORMAT, v: VERSION, kdf: { name: 'PBKDF2', hash: 'SHA-256', iterations: ITERATIONS, salt: toB64(salt) }, iv: toB64(iv), data: toB64(data) });
}

export type Decrypted = { ok: true; state: State } | { ok: false; reason: 'password' | 'corrupt' | 'newer' };
export async function decryptWith(password: string, salt: Bytes, iv: Bytes, data: Bytes, iterations = ITERATIONS, unpack: (b: Bytes) => Bytes | Promise<Bytes> = (b) => b): Promise<Decrypted> {
  let plain: Bytes;
  try { plain = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, await key(password, salt, iterations), data)); }
  catch { return { ok: false, reason: 'password' }; }
  try {
    const state = migrate(JSON.parse(new TextDecoder().decode(await unpack(plain))));
    return state ? { ok: true, state } : { ok: false, reason: 'corrupt' };
  } catch { return { ok: false, reason: 'corrupt' }; }
}
export async function decryptState(file: string, password: string): Promise<Decrypted> {
  let salt, iv, data, iterations: number;
  try {
    const f = JSON.parse(file);
    if (f?.format !== FORMAT || !Number.isInteger(f.v)) return { ok: false, reason: 'corrupt' };
    if (f.v > VERSION) return { ok: false, reason: 'newer' };
    iterations = f.kdf.iterations;
    if (!Number.isInteger(iterations) || iterations < 1 || iterations > MAX_ITERATIONS || typeof f.data !== 'string') return { ok: false, reason: 'corrupt' };
    [salt, iv, data] = [fromB64(f.kdf.salt), fromB64(f.iv), fromB64(f.data)];
  } catch { return { ok: false, reason: 'corrupt' }; }
  return decryptWith(password, salt, iv, data, iterations);
}

/** Bez znaków, które łatwo pomylić przy przepisywaniu: 0 i o, 1, i oraz l. */
const LETTERS = 'abcdefghjkmnpqrstuvwxyz23456789';
export function newPassword(): string {
  const out: string[] = [];
  while (out.length < 16) for (const x of crypto.getRandomValues(new Uint8Array(32))) if (x < 256 - (256 % LETTERS.length) && out.length < 16) out.push(LETTERS[x % LETTERS.length]!);
  return out.join('').replace(/(.{4})(?=.)/g, '$1-');
}
