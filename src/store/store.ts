import type { State } from '../domain/types';
import { migrate } from './transfer';

const KEY = 'z15.state', REV = 'z15.rev', DAMAGED = 'z15.damaged';
export interface Problem { kind: 'newer' | 'damaged'; raw: string }
export type SaveResult = 'saved' | 'memory-only' | 'conflict';

export const emptyState = (): State => ({
  version: 1,
  applicant: { id: 'me', firstName: '', lastName: '', identity: { pesel: '', birthDate: '', document: '' }, address: { street: '', house: '', flat: '', postcode: '', city: '', country: '' }, phone: '', account: '', marital: null, spouseId: null },
  payer: { nip: '', regon: '', pesel: '', document: '', name: '' }, parents: [], children: [], applications: [], manual: [], payerChange: null,
});

export function openStore(storage: Storage | null) {
  const listeners = new Set<() => void>();
  let state = emptyState(), rev = '0', problem: Problem | null = null;
  const read = () => {
    let raw: string | null = null;
    try { raw = storage?.getItem(KEY) ?? null; rev = storage?.getItem(REV) ?? '0'; } catch { return; }
    if (raw === null) { state = emptyState(); return; }
    let parsed: State | null = null, newer = false;
    try { const j = JSON.parse(raw); parsed = migrate(j); newer = !parsed && Number(j?.version) > 2; } catch { /* poniżej */ }
    problem = null;
    if (parsed) { state = parsed; return; }
    state = emptyState(); problem = { kind: newer ? 'newer' : 'damaged', raw };
    // Pierwsza kopia jest najcenniejsza, nie nadpisujemy jej kolejną.
    try { if (!newer && storage!.getItem(DAMAGED) === null) storage!.setItem(DAMAGED, raw); } catch { /* brak miejsca na kopię */ }
  };
  const emit = () => listeners.forEach((f) => f());
  read();
  return {
    get: () => state,
    /** Zapis, którego nie umiemy odczytać. Nowszej wersji nie nadpisujemy. */
    problem: () => problem,
    /** Zmiana z innej karty: przeładuj dane i powiadom. */
    reload() { read(); emit(); },
    update(fn: (s: State) => State): SaveResult {
      let current: string | null = rev;
      try { current = storage?.getItem(REV) ?? '0'; } catch { /* pamięć zablokowana */ }
      if (current !== rev) { read(); emit(); return 'conflict'; }
      state = fn(state);
      let result: SaveResult = 'memory-only';
      if (storage && problem?.kind !== 'newer') try {
        const next = String(Number(rev) + 1);
        storage.setItem(KEY, JSON.stringify(state)); storage.setItem(REV, next);
        rev = next; result = 'saved';
      } catch { /* pełna lub zablokowana */ }
      emit();
      return result;
    },
    subscribe(f: () => void) { listeners.add(f); return () => listeners.delete(f); },
    clear() {
      try { for (const k of [KEY, REV, DAMAGED]) storage?.removeItem(k); } catch { /* nic */ }
      state = emptyState(); rev = '0'; problem = null; emit();
    },
  };
}
export type Store = ReturnType<typeof openStore>;
