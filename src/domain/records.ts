import { draftDays } from './ledger';
import type { ApplicationRecord, Draft, State } from './types';

/** Usuwa wniosek. Wersje, które zastąpił, przechodzą pod jego następcę albo znów obowiązują, gdy następcy nie ma. */
export function deleteRecord(s: State, id: string): State {
  const next = s.applications.find((r) => r.id === id)?.replacedBy ?? null;
  return { ...s, applications: s.applications.filter((r) => r.id !== id).map((r) => (r.replacedBy === id ? { ...r, replacedBy: next } : r)) };
}
/** Zapisuje wniosek pod jego id, a poprawiany oznacza jako zastąpiony. */
export const saveRecord = (s: State, rec: ApplicationRecord, corrects: string | null): State => ({
  ...s, applications: [...s.applications.filter((r) => r.id !== rec.id).map((r) => (r.id === corrects ? { ...r, replacedBy: rec.id } : r)), rec],
});
export const firstDay = (d: Draft) => d.periods.map((p) => p.from).filter(Boolean).sort()[0] ?? '';
/** Czy dwa wnioski mają choć jeden wspólny dzień. Bez wspólnych dni to osobna opieka, a nie poprawka. */
export function sharesDay(a: Draft, b: Draft): boolean {
  const days = new Set(draftDays(a, null).map((x) => x.day));
  return draftDays(b, null).some((x) => days.has(x.day));
}
