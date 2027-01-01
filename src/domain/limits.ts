import { resolve, secondId } from './answers';
import { AGE } from './care';
import { ageOn, yearOf } from './dates';
import { kids } from './family';
import { birthDateOf } from './identifiers';
import { LIMITS, allocate, careYear, draftDays, myDays, usage } from './ledger';
import type { Draft, Row, RowDays, State, Usage } from './types';

export interface YearLimit { year: number; usedBefore: number; after: number; accepted: number; over: number; ceiling: 30 | 60;
  /** Dni wykorzystane wcześniej, z podziałem na osoby, także te wpisane tylko na tym wniosku. */ before: Usage;
  /** Dni w wierszach druku razem z tym wnioskiem. */ rows: RowDays;
  /** Dni tego wniosku, które są już w innym, więc nie liczą się drugi raz. */ repeated: number;
  /** Limit, który się skończył, i dni wykorzystane w nim wcześniej. */ stop: Row | 'total' | null; stopUsed: number;
  /** Wiersz wszystkich dni wniosku; null, gdy są w kilku. */ row: Row | null }
/** Limit rodziny osobno dla każdego roku, na który przypada opieka z wniosku. */
export function limitCheck(state: State, draft: Draft, exceptId: string | null = null): YearLimit[] {
  const s = withoutRecord(state, exceptId), child = s.children.find((c) => c.id === draft.childId);
  const { payerChange, parentReceived } = resolve(s, draft);
  const pending = { draft: { ...draft, payerChange, parentReceived }, payer: s.payer, parentId: secondId(s, child) };
  const days = draftDays(draft, child ? birthDateOf(child.identity) : null);
  return [...new Set(days.map((x) => yearOf(x.day)))].map((year) => {
    const mine = myDays(s, year), who = usage(s, year, year === careYear(draft) ? { pending } : {}), before = who.all;
    const now = days.filter((x) => yearOf(x.day) === year && x.row !== null);
    const fresh = now.filter((x) => !mine.has(x.day, x.row!));
    const a = allocate(before, fresh.map((x) => x.row), fresh.map((x) => mine.has(x.day)));
    const rows = { ...before.rows };
    for (const x of fresh) rows[x.row!]++;
    const kinds = new Set(now.map((x) => x.row));
    return { before: who, rows, repeated: now.length - fresh.length, stop: a.stop, stopUsed: a.stop && a.stop !== 'total' ? before.rows[a.stop] : before.total, row: kinds.size === 1 ? now[0]!.row : null, year, usedBefore: before.total, after: before.total + now.filter((x) => !mine.has(x.day)).length, accepted: a.accepted + now.length - fresh.length, over: a.over, ceiling: a.ceiling };
  });
}
/** 60 dni; 30, gdy w roku nie było i nie będzie opieki nad dzieckiem do 14 lat; 14, gdy są tylko inne osoby z rodziny i dzieci od 14 lat bez orzeczenia. */
export function yearLimit(s: State, year: number): number {
  const young = kids(s.children), older = s.children.length > 0 && young.every((c) => { const b = birthDateOf(c.identity); return !!b && ageOn(b, `${year}-01-01`) >= AGE.sick; }), { rows } = usage(s, year).all;
  if (!older || rows.a) return LIMITS.total;
  return young.some((c) => c.lastDisabilityAnswer !== 'no') || rows.c ? LIMITS.totalWithoutA : LIMITS.b;
}
/** Stan bez wniosku, który właśnie jest poprawiany. */
export const withoutRecord = (s: State, id: string | null): State => (id ? { ...s, applications: s.applications.filter((r) => r.id !== id) } : s);
