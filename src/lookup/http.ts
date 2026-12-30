/** Rejestr nie odpowiedział albo odpowiedział czymś, czego nie umiemy użyć. Wpisane dane zostają bez zmian. */
export class LookupError extends Error {}
const TIMEOUT = 8000;

/** Bez ciasteczek i bez adresu strony: rejestr dostaje tylko to, co jest w zapytaniu. */
export async function askJson(url: string, signal: AbortSignal, missing: number[] = []): Promise<unknown> {
  const own = new AbortController(), stop = () => own.abort(), timer = setTimeout(stop, TIMEOUT);
  signal.addEventListener('abort', stop);
  try {
    signal.throwIfAborted();
    const r = await fetch(url, { signal: own.signal, credentials: 'omit', referrerPolicy: 'no-referrer', headers: { accept: 'application/json' } });
    if (missing.includes(r.status)) return null;
    if (!r.ok) throw new LookupError(`HTTP ${r.status}`);
    return await r.json();
  } catch (e) {
    signal.throwIfAborted();
    throw e instanceof LookupError ? e : new LookupError(String(e));
  } finally { clearTimeout(timer); signal.removeEventListener('abort', stop); }
}
export const wasAborted = (e: unknown) => e instanceof DOMException && e.name === 'AbortError';

type Tree = { [k: string]: Tree } | string | number | null | undefined;
/** Bezpieczne zejście w głąb obcej odpowiedzi. */
export const dig = (x: unknown, ...path: string[]): unknown => path.reduce<unknown>((o, k) => (typeof o === 'object' && o !== null ? (o as Record<string, Tree>)[k] : undefined), x);
export const list = (x: unknown): unknown[] => (Array.isArray(x) ? x : typeof x === 'object' && x !== null ? Object.values(x) : []);
/** Krótki, jednowierszowy tekst; wszystko inne niż napis to pusty tekst. */
export const text = (x: unknown, max = 200): string => (typeof x === 'string' ? x.replace(/[\p{Cc}\p{Cf}\s]+/gu, ' ').trim().slice(0, max) : '');
