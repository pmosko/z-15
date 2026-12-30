import { describe, expect, test, vi } from 'vitest';
import { decryptState, encryptState } from '../../src/store/crypto';
import { emptyState, openStore } from '../../src/store/store';
import { merge, migrate } from '../../src/store/transfer';
import type { State } from '../../src/domain/types';
import { PESEL, baseState, child, manual, record } from '../helpers/state';
class Mem implements Storage {
  m = new Map<string, string>(); full = false;
  get length() { return this.m.size; } key(i: number) { return [...this.m.keys()][i] ?? null; }
  getItem(k: string) { return this.m.get(k) ?? null; }
  setItem(k: string, v: string) { if (this.full) throw new DOMException('', 'QuotaExceededError'); this.m.set(k, v); }
  removeItem(k: string) { this.m.delete(k); } clear() { this.m.clear(); }
}
const PASS = 'długie hasło testowe';
const rich = () => baseState({ applications: [record({}, { id: 'a1' })], manual: [manual({ id: 'm1' })] });

describe('eksport i import', () => {
  test('H-05 tam i z powrotem', async () => {
    const file = await encryptState(rich(), PASS);
    expect(await decryptState(file, PASS)).toEqual({ ok: true, state: rich() });
    expect(file).not.toContain('Kowal'); expect(file).not.toContain(PESEL.me);
    expect(JSON.parse(file)).toMatchObject({ format: 'z15-export', v: 1, kdf: { name: 'PBKDF2', hash: 'SHA-256', iterations: 600000 } });
  });
  test('H-05 wpisy własne na druku wracają z pliku', async () => {
    const state = baseState({ applications: [record({ extra: { text: { 'spouse.firstName': 'Iga' }, checks: ['spouse.received.no'] } }, { id: 'a1' })] });
    expect(await decryptState(await encryptState(state, PASS), PASS)).toEqual({ ok: true, state });
  });
  test('każdy eksport ma inną sól', async () => expect(await encryptState(rich(), PASS)).not.toBe(await encryptState(rich(), PASS)));
  test('H-06 złe hasło', async () => expect(await decryptState(await encryptState(rich(), PASS), 'inne hasło testowe')).toEqual({ ok: false, reason: 'password' }));
  test('H-16 uszkodzony plik', async () => {
    const ok = JSON.parse(await encryptState(rich(), PASS));
    for (const bad of ['', 'abc', '{}', 'null', JSON.stringify({ ...ok, iv: '!!' }), JSON.stringify({ ...ok, data: undefined })]) expect(await decryptState(bad, PASS)).toEqual({ ok: false, reason: 'corrupt' });
  });
  test('plik z nowszej wersji aplikacji', async () => expect(await decryptState(JSON.stringify({ ...JSON.parse(await encryptState(rich(), PASS)), v: 2 }), PASS)).toEqual({ ok: false, reason: 'newer' }));
  test('podmieniona liczba iteracji nie zawiesza przeglądarki', async () => {
    const f = JSON.parse(await encryptState(rich(), PASS)); f.kdf.iterations = 1e12;
    expect(await decryptState(JSON.stringify(f), PASS)).toEqual({ ok: false, reason: 'corrupt' });
  });
});
describe('dane', () => {
  test('H-17 starsza wersja bez wpisów ręcznych', () => {
    const { manual: _m, payerChange: _p, version: _v, ...v0 } = baseState();
    expect(migrate(v0)).toEqual(baseState());
  });
  test('śmieci zamiast danych', () => { for (const x of [null, 1, [], {}, { version: 9 }]) expect(migrate(x)).toBeNull(); });
  test('H-07 dołączenie tych samych danych nie tworzy duplikatów', () => expect(merge(rich(), rich())).toEqual(rich()));
  test('H-07 nowszy wniosek o tym samym id wygrywa, reszta się dodaje', () => {
    const newer = record({ notes: 'nowy' }, { id: 'a1', createdAt: '2027-05-01T00:00:00.000Z' });
    const m = merge(rich(), baseState({ applications: [newer, record({}, { id: 'a2' })], children: [child(), child({ id: 'jan' })] }));
    expect(m.applications.map((a) => a.id)).toEqual(['a1', 'a2']); expect(m.applications[0]!.draft.notes).toBe('nowy'); expect(m.children.map((c) => c.id)).toEqual(['ola', 'jan']);
  });
  test('dołączenie do pustej aplikacji bierze dane osobowe z pliku', () => expect(merge(emptyState(), rich())).toEqual(rich()));
});
describe('magazyn', () => {
  const name = (n: string) => (s: State): State => ({ ...s, applicant: { ...s.applicant, firstName: n } });
  test('zapis przeżywa ponowne otwarcie', () => { const m = new Mem(), a = openStore(m); expect(a.update(name('Adam'))).toBe('saved'); expect(openStore(m).get().applicant.firstName).toBe('Adam'); });
  test('H-08 pełna lub zablokowana pamięć', () => {
    const m = new Mem(); m.full = true; const a = openStore(m);
    expect(a.update(name('Adam'))).toBe('memory-only'); expect(a.get().applicant.firstName).toBe('Adam');
    expect(openStore(null).update(name('Adam'))).toBe('memory-only');
  });
  test('H-09 druga karta nie nadpisuje po cichu', () => {
    const m = new Mem(), a = openStore(m), b = openStore(m);
    a.update(name('Adam')); expect(b.update(name('Ewa'))).toBe('conflict');
    expect(b.get().applicant.firstName).toBe('Adam'); expect(b.update(name('Ewa'))).toBe('saved');
  });
  test('uszkodzony zapis nie jest kasowany', () => { const m = new Mem(); m.setItem('z15.state', '{zepsute'); const a = openStore(m); expect(a.get()).toEqual(emptyState()); expect(m.getItem('z15.damaged')).toBe('{zepsute'); });
  test('H-12 usuń wszystko', () => { const m = new Mem(), a = openStore(m); a.update(name('Adam')); a.clear(); expect(m.length).toBe(0); expect(a.get()).toEqual(emptyState()); });
  test('powiadamia o zmianie', () => { const a = openStore(new Mem()), cb = vi.fn(); a.subscribe(cb); a.update(name('X')); expect(cb).toHaveBeenCalledTimes(1); });
});
