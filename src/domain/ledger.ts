import { tr } from '../i18n';
import { rowForDay } from './care';
import { eachDay, yearOf } from './dates';
import { isSpouse, sameHuman } from './family';
import { birthDateOf } from './identifiers';
import type { ApplicationRecord, Draft, IsoDate, ManualEntry, Payer, Profile, Row, RowDays, State, Usage, Used } from './types';

/** Limity z art. 33 ustawy zasiłkowej, stan na 2026/2027. */
export const LIMITS = { a: 60, b: 14, c: 30, total: 60, totalWithoutA: 30 } as const;
/** Ta sama ocena przy polu i na druku. */
export function daysMessage(row: Row | null, n: number): string | null {
  if (!Number.isInteger(n) || n < 1) return tr('Wpisz całkowitą liczbę dni, większą od zera. Inaczej to pole na druku zostanie puste.');
  if (n > 99) return tr('To pole na druku mieści tylko dwie cyfry, więc zostanie puste.');
  const max = LIMITS[row ?? 'a'];
  return n > max ? tr`Roczny limit w tym wierszu to ${max} dni. Sprawdź liczbę.` : null;
}
export const ROWS: readonly Row[] = ['a', 'b', 'c'];
export const zeroDays = (): RowDays => ({ a: 0, b: 0, c: 0 });
export const sumDays = (d: RowDays): number => d.a + d.b + d.c;

/** `shared[i]` = dzień i był już policzony temu opiekunowi, więc nie zużywa sumy drugi raz. */
export function allocate(used: Used, days: (Row | null)[], shared: boolean[] = []): { accepted: number; over: number; ceiling: 30 | 60; /** Który limit skończył się pierwszy. */ stop: Row | 'total' | null } {
  const ceiling = used.rows.a > 0 || days.includes('a') ? LIMITS.total : LIMITS.totalWithoutA;
  const rows = { ...used.rows };
  let total = used.total, accepted = 0, over = 0, stop: Row | 'total' | null = null;
  days.forEach((r, i) => {
    if (r === null) return;
    if (rows[r] < LIMITS[r] && (shared[i] || total < ceiling)) {
      rows[r]++; accepted++;
      if (!shared[i]) total++;
    } else { over++; stop ??= rows[r] >= LIMITS[r] && r !== 'a' ? r : 'total'; }
  });
  return { accepted, over, ceiling, stop };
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

export interface Pending { draft: Draft; payer: Payer; parentId: string | null }
export interface UsageOptions { until?: IsoDate; exceptId?: string | null; /** Wniosek w przygotowaniu: liczą się tylko dni innych osób i płatników wpisane na nim. */ pending?: Pending }

/** Rok, którego dotyczą pytania „w danym roku kalendarzowym”: rok pierwszego dnia opieki. */
export function careYear(d: Draft): number {
  const first = d.periods.map((p) => p.from).filter(Boolean).sort()[0];
  return yearOf(first || d.date);
}
const norm = (s: string) => s.toLocaleLowerCase('pl').replace(/[^\p{L}\p{N}]/gu, '');
/** Ta sama nazwa albo ten sam identyfikator; poprawiona literówka w NIP to nie nowy płatnik. */
export function samePayer(a: Payer, b: Payer): boolean {
  if (norm(a.name) && norm(a.name) === norm(b.name)) return true;
  const id = (p: Payer) => norm(p.nip) || norm(p.regon) || norm(p.pesel) || norm(p.document);
  const [x, y] = [id(a), id(b)];
  // Dwie firmy bez numeru to nadal dwie firmy; tylko całkiem puste wpisy są tym samym.
  return x || y ? x === y : !norm(a.name) && !norm(b.name);
}
export const activeRecords = (s: State, exceptId?: string | null) => s.applications.filter((r) => !r.replacedBy && r.id !== exceptId);
/** Bieżące dane dziecka mają pierwszeństwo: poprawiony PESEL naprawia też stare wnioski. */
export function childBirth(s: State, r: ApplicationRecord): IsoDate | null {
  const child = s.children.find((c) => c.id === r.draft.childId);
  return (child && birthDateOf(child.identity)) ?? r.childBirthDate;
}
export function draftDays(d: Draft, birth: IsoDate | null): { day: IsoDate; row: Row | null }[] {
  const days = [...new Set(d.periods.flatMap(eachDay))].sort();
  return days.map((day) => ({ day, row: birth || d.kind === 'relative' ? rowForDay(birth ?? day, day, d.kind, d.disability) : null }));
}

const inYear = (year: number, o: UsageOptions) => (d: IsoDate) => yearOf(d) === year && (!o.until || d <= o.until);
const maxDays = (a: RowDays, b: RowDays): RowDays => ({ a: Math.max(a.a, b.a), b: Math.max(a.b, b.b), c: Math.max(a.c, b.c) });
const missing = (typed: RowDays, known: RowDays): RowDays => ({ a: Math.max(0, typed.a - known.a), b: Math.max(0, typed.b - known.b), c: Math.max(0, typed.c - known.c) });
const withExtra = (u: Used, e: RowDays): Used => ({ rows: { a: u.rows.a + e.a, b: u.rows.b + e.b, c: u.rows.c + e.c }, total: u.total + sumDays(e) });

function addManual(target: Days, m: ManualEntry, year: number, o: UsageOptions) {
  if (m.period) eachDay(m.period).filter(inYear(year, o)).forEach((d) => target.add(m.row, d));
  else if (m.year === year && (!o.until || !m.lastDay || m.lastDay <= o.until)) target.addNumbers(m.days);
}
function addRecord(s: State, target: Days, r: ApplicationRecord, year: number, o: UsageOptions) {
  const keep = inYear(year, o);
  for (const { day, row } of draftDays(r.draft, childBirth(s, r))) if (row && keep(day)) target.add(row, day);
}
export function myDays(s: State, year: number, o: UsageOptions = {}): Days {
  const d = new Days();
  for (const r of activeRecords(s, o.exceptId)) addRecord(s, d, r, year, o);
  for (const m of s.manual) if (m.who === 'me') addManual(d, m, year, o);
  return d;
}
/** Moje dni u innych płatników niż `payer`, znane z historii. */
function daysAtOthers(s: State, year: number, payer: Payer, o: UsageOptions): RowDays {
  const d = new Days(), now = [s.payer, ...(s.otherPayers ?? [])], listed = (p: Payer) => now.some((x) => samePayer(x, p));
  // Drugi obecny pracodawca nie jest „poprzednim”.
  for (const r of activeRecords(s, o.exceptId)) if (!samePayer(r.payer, payer) && !(listed(payer) && listed(r.payer))) addRecord(s, d, r, year, o);
  for (const m of s.manual) if (m.who === 'me' && m.atPreviousPayer) addManual(d, m, year, o);
  return d.used().rows;
}
/** Wnioski tego roku, na których mogły zostać ręcznie wpisane dni spoza historii. */
function typedOn(s: State, year: number, o: UsageOptions): Pending[] {
  const saved = activeRecords(s, o.exceptId).filter((r) => !o.until || r.draft.date <= o.until)
    .map((r) => ({ draft: r.draft, payer: r.payer, parentId: r.parentId ?? s.children.find((c) => c.id === r.draft.childId)?.otherParentId ?? null }));
  return [...saved, ...(o.pending ? [o.pending] : [])].filter((p) => careYear(p.draft) === year);
}
const typedPrevious = (p: Pending) => (p.draft.previousPayerDays && p.draft.payerChange !== 'unchanged' && p.draft.payerChange !== 'no' ? p.draft.previousPayerDays : null);
const typedParent = (p: Pending) => (p.draft.parentDays && p.draft.parentReceived !== 'no' ? p.draft.parentDays : null);

/** Podpowiedź na druk: historia albo to, co już raz wpisano na wniosku u tego samego płatnika. */
export function previousPayerDays(s: State, year: number, until?: IsoDate): RowDays {
  const o = until ? { until } : {};
  return typedOn(s, year, o).filter((p) => samePayer(p.payer, s.payer)).reduce((m, p) => maxDays(m, typedPrevious(p) ?? m), daysAtOthers(s, year, s.payer, o));
}
/** Dni u poprzednich pracodawców wpisane tylko na wniosku. */
const previousTyped = (s: State, year: number, o: UsageOptions): RowDays => typedOn(s, year, o).reduce((m, p) => { const t = typedPrevious(p); return t ? maxDays(m, missing(t, daysAtOthers(s, year, p.payer, o))) : m; }, zeroDays());
/** Te same dane widziane oczami osoby z profilem, na tyle, ile trzeba do policzenia jej wniosków. */
const asProfile = (s: State, p: Profile): State => ({
  ...s, applicant: { ...s.applicant, id: p.id, marital: p.marital, spouseId: p.spouseId }, payer: p.payer, otherPayers: p.otherPayers ?? [], applications: p.applications,
  children: s.children.map((c) => ({ ...c, ...p.children[c.id] })), manual: s.manual.filter((m) => m.who === 'parent' && m.personId === p.id).map((m) => ({ ...m, who: 'me' as const, personId: null })),
  profiles: [...(s.profiles ?? []).filter((x) => x.id !== p.id), { ...p, id: s.applicant.id, applications: [] }],
});
/** Co inne osoby wpisały na swoich wnioskach o dniach tej osoby. */
const typedAbout = (s: State, year: number, id: string, o: UsageOptions): RowDays[] => (s.profiles ?? []).filter((p) => p.id !== id).flatMap((p) => typedOn(asProfile(s, p), year, { ...(o.until ? { until: o.until } : {}) }).filter((x) => x.parentId === id).map(typedParent).filter((x) => x !== null));
/** Dni jednej osoby: wpisy w historii albo większa liczba podana na którymś wniosku. */
function personUsed(s: State, year: number, who: 'parent' | 'other', key: string, o: UsageOptions): Used {
  const d = new Days();
  for (const m of s.manual) if (m.who === who && personKey(m) === key) addManual(d, m, year, o);
  // Osoba z własnym profilem: jej wnioski liczą się same, a dzień wpisany też ręcznie tylko raz.
  if (who === 'parent') for (const p of s.profiles ?? []) if (p.id === key) for (const r of activeRecords({ ...s, applications: p.applications })) addRecord(s, d, r, year, o);
  const known = d.used();
  if (who === 'other') return known;
  const mine = s.profiles?.find((p) => p.id === key), all = mine ? withExtra(known, previousTyped(asProfile(s, mine), year, o)) : known;
  const typed = typedAbout(s, year, key, o).reduce((m, p) => maxDays(m, p), typedOn(s, year, o).filter((p) => (p.parentId ?? '') === key).reduce((m, p) => maxDays(m, typedParent(p) ?? m), zeroDays()));
  return withExtra(all, missing(typed, all.rows));
}
const personKey = (m: ManualEntry) => (m.who === 'other' ? norm(m.label) : (m.personId ?? ''));
export const parentUsed = (s: State, year: number, parentId: string, o: UsageOptions = {}): Used => personUsed(s, year, 'parent', parentId, o);

export const plus = (...u: Used[]): Used => ({
  rows: { a: u.reduce((n, x) => n + x.rows.a, 0), b: u.reduce((n, x) => n + x.rows.b, 0), c: u.reduce((n, x) => n + x.rows.c, 0) },
  total: u.reduce((n, x) => n + x.total, 0),
});
/** Dni małżonka spoza rodziców i innych krewnych podane wprost na druku. */
function typedOthers(s: State, p: Pending): RowDays {
  const text = p.draft.extra?.text ?? {}, n = (k: string) => { const v = (text[k] ?? '').trim(); return /^\d+$/.test(v) ? Number(v) : 0; }, out = zeroDays();
  const { marital, spouseId } = s.applicant, child = s.children.find((c) => c.id === p.draft.childId);
  const stranger = p.draft.kind === 'relative' ? !p.parentId && (marital === 'married' || (!!child && isSpouse(child))) : marital === 'married' && (spouseId === null || spouseId !== p.parentId) && !(s.profiles ?? []).some((x) => x.id === spouseId);
  // Drugi rodzic wpisany jako „inny członek rodziny” może mieć dni w historii: dodajemy tylko brakujące.
  const known = (part: string): RowDays => {
    const who = { firstName: text[`${part}.firstName`] ?? '', lastName: text[`${part}.lastName`] ?? '', identity: { pesel: text[`${part}.pesel`] ?? '', birthDate: '' as const, document: '' } }, same = s.parents.find((x) => sameHuman(x, who));
    return same ? parentUsed(s, careYear(p.draft), same.id).rows : zeroDays();
  };
  for (const part of stranger ? ['spouse', 'rel2'] : ['rel2']) { const typed = { a: n(`${part}.days.a`), b: n(`${part}.days.b`), c: n(`${part}.days.c`) }, add = sumDays(typed) ? missing(typed, known(part)) : typed; for (const r of ROWS) out[r] += add[r]; }
  // Pierwsza część o krewnym dotyczy tego samego dziecka, więc wiersz zależy od jego wieku.
  const birth = child && birthDateOf(child.identity), day = p.draft.periods.map((x) => x.from).filter(Boolean).sort()[0];
  const row = p.draft.kind === 'relative' ? 'b' : (birth && day && rowForDay(birth, day, 'sick', p.draft.disability)) || 'a', days = n('rel1.days');
  if (days) out[row] += Math.max(0, days - known('rel1')[row]);
  return out;
}
const others = (s: State, year: number, o: UsageOptions) => plus(...[...new Set(s.manual.filter((m) => m.who === 'other').map(personKey))].map((k) => personUsed(s, year, 'other', k, o)));
/** Czy w historii są dni innego krewnego; dni z samego druku się tu nie liczą. */
export const relativesKnown = (s: State, year: number): boolean => others(s, year, {}).total > 0;
export function usage(s: State, year: number, o: UsageOptions = {}): Usage {
  const typed = typedOn(s, year, o);
  const own = withExtra(myDays(s, year, o).used(), previousTyped(s, year, o)), me = withExtra(own, missing(typedAbout(s, year, s.applicant.id, o).reduce(maxDays, zeroDays()), own.rows));
  const keys = new Set([...s.manual.filter((m) => m.who === 'parent').map(personKey), ...(s.profiles ?? []).map((p) => p.id), ...typed.filter(typedParent).map((p) => p.parentId ?? '')]);
  const parent = plus(...[...keys].map((k) => personUsed(s, year, 'parent', k, o))), known = others(s, year, o);
  // Druk podaje sumę od początku roku, więc z kilku wniosków bierzemy największą, a dni znanych z historii nie dodajemy drugi raz.
  const declared = [{ s, typed }, ...(s.profiles ?? []).map((p) => { const x = asProfile(s, p); return { s: x, typed: typedOn(x, year, {}) }; })].reduce((all, v) => v.typed.reduce((m, p) => maxDays(m, typedOthers(v.s, p)), all), zeroDays()), other = withExtra(known, missing(declared, known.rows));
  return { me, parent, other, all: plus(me, parent, other) };
}
