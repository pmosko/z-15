import { rowForDay } from './care';
import { eachDay, yearOf } from './dates';
import { birthDateOf } from './identifiers';
import type { ApplicationRecord, Draft, IsoDate, Row, RowDays, State, Usage, Used } from './types';

/** Limity z art. 33 ustawy zasiłkowej, stan na 2026/2027. */
export const LIMITS = { a: 60, b: 14, c: 30, total: 60, totalWithoutA: 30 } as const;
export const ROWS: readonly Row[] = ['a', 'b', 'c'];
export const zeroDays = (): RowDays => ({ a: 0, b: 0, c: 0 });
export const sumDays = (d: RowDays): number => d.a + d.b + d.c;

/** `shared[i]` = dzień i był już policzony temu opiekunowi, więc nie zużywa sumy drugi raz. */
export function allocate(used: Used, days: (Row | null)[], shared: boolean[] = []): { accepted: number; over: number; ceiling: 30 | 60 } {
  const ceiling = used.rows.a > 0 || days.includes('a') ? LIMITS.total : LIMITS.totalWithoutA;
  const rows = { ...used.rows };
  let total = used.total, accepted = 0, over = 0;
  days.forEach((r, i) => {
    if (r === null) return;
    if (rows[r] < LIMITS[r] && (shared[i] || total < ceiling)) {
      rows[r]++; accepted++;
      if (!shared[i]) total++;
    } else over++;
  });
  return { accepted, over, ceiling };
}

/** Zbiory dat jednego opiekuna oraz dni znane tylko z liczby. */
class Days {
  private byRow: Record<Row, Set<IsoDate>> = { a: new Set(), b: new Set(), c: new Set() };
  private numbers = zeroDays();
  add(row: Row, day: IsoDate) { this.byRow[row].add(day); }
  addNumbers(d: RowDays) { for (const r of ROWS) this.numbers[r] += d[r]; }
  has(day: IsoDate, row?: Row) { return (row ? [row] : ROWS).some((r) => this.byRow[r].has(day)); }
  used(): Used {
    const rows = zeroDays();
    for (const r of ROWS) rows[r] = this.byRow[r].size + this.numbers[r];
    return { rows, total: new Set(ROWS.flatMap((r) => [...this.byRow[r]])).size + sumDays(this.numbers) };
  }
}

export interface UsageOptions { until?: IsoDate; exceptId?: string | null }
const active = (s: State, o: UsageOptions) => s.applications.filter((r) => !r.replacedBy && r.id !== o.exceptId);
const inYear = (year: number, o: UsageOptions) => (d: IsoDate) => yearOf(d) === year && (!o.until || d <= o.until);

export function draftDays(d: Draft, birth: IsoDate | null): { day: IsoDate; row: Row | null }[] {
  const days = [...new Set(d.periods.flatMap(eachDay))].sort();
  return days.map((day) => ({ day, row: birth ? rowForDay(birth, day, d.kind, d.disability) : null }));
}
function addRecord(target: Days, r: ApplicationRecord, keep: (d: IsoDate) => boolean) {
  for (const { day, row } of draftDays(r.draft, r.childBirthDate)) if (row && keep(day)) target.add(row, day);
}

function collect(s: State, year: number, o: UsageOptions) {
  const keep = inYear(year, o);
  const sets = { me: new Days(), parent: new Days(), other: new Days() };
  for (const r of active(s, o)) addRecord(sets.me, r, keep);
  for (const m of s.manual) {
    if (m.period) eachDay(m.period).filter(keep).forEach((d) => sets[m.who].add(m.row, d));
    else if (m.year === year && (!o.until || !m.lastDay || m.lastDay <= o.until)) sets[m.who].addNumbers(m.days);
  }
  return sets;
}
const plus = (...u: Used[]): Used => ({
  rows: { a: u.reduce((n, x) => n + x.rows.a, 0), b: u.reduce((n, x) => n + x.rows.b, 0), c: u.reduce((n, x) => n + x.rows.c, 0) },
  total: u.reduce((n, x) => n + x.total, 0),
});
export function usage(s: State, year: number, o: UsageOptions = {}): Usage {
  const c = collect(s, year, o);
  const me = c.me.used(), parent = c.parent.used(), other = c.other.used();
  return { me, parent, other, all: plus(me, parent, other) };
}

/** Moje dni u poprzedniego płatnika znane z historii. */
export function previousPayerDays(s: State, year: number, until?: IsoDate): RowDays {
  const old = { ...s, applications: s.applications.filter((r) => r.payer.nip !== s.payer.nip), manual: s.manual.filter((m) => m.who === 'me' && m.atPreviousPayer) };
  return usage(old, year, until ? { until } : {}).me.rows;
}

export interface YearLimit { year: number; usedBefore: number; accepted: number; over: number; ceiling: 30 | 60 }
export function limitCheck(s: State, d: Draft, exceptId: string | null = null): YearLimit[] {
  const child = s.children.find((c) => c.id === d.childId);
  const days = draftDays(d, child ? birthDateOf(child.identity) : null);
  const firstYear = days[0] ? yearOf(days[0].day) : 0;
  return [...new Set(days.map((x) => yearOf(x.day)))].map((year) => {
    const o = { exceptId };
    const mine = collect(s, year, o).me;
    // Dni u poprzedniego płatnika wpisane tylko na druku, nieobecne w historii.
    const known = previousPayerDays(s, year), extra = zeroDays(), typed = zeroDays();
    const drafts = [...active(s, o).map((r) => r.draft), d].filter((x) => x.previousPayerDays && x.payerChange === 'yes' && (x === d ? firstYear : yearOf(x.periods[0]?.from ?? '')) === year);
    for (const x of drafts) for (const r of ROWS) extra[r] = Math.max(extra[r], x.previousPayerDays![r] - known[r]);
    if (year === firstYear && d.parentReceived === 'yes' && d.parentDays) {
      const parent = usage(s, year, o).parent.rows;
      for (const r of ROWS) typed[r] = Math.max(0, d.parentDays[r] - parent[r]);
    }
    const before = plus(usage(s, year, o).all, { rows: extra, total: sumDays(extra) }, { rows: typed, total: sumDays(typed) });
    const fresh = days.filter((x) => yearOf(x.day) === year && !(x.row && mine.has(x.day, x.row)));
    const already = days.filter((x) => yearOf(x.day) === year && x.row && mine.has(x.day, x.row)).length;
    const a = allocate(before, fresh.map((x) => x.row), fresh.map((x) => mine.has(x.day)));
    return { year, usedBefore: before.total, accepted: a.accepted + already, over: a.over, ceiling: before.rows.a > 0 ? 60 : a.ceiling };
  });
}
