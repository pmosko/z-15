import { newDraft, secondId } from '../domain/answers';
import { identityOnly } from '../domain/extra';
import { careYear } from '../domain/ledger';
import { withoutRecord } from '../domain/limits';
import { firstDay, sharesDay } from '../domain/records';
import { samePerson } from '../store/transfer';
import type { Draft, IsoDate, Payer, State, YesNo } from '../domain/types';
import { stepOf, type Step } from './router';

const KEY = 'z15.session', PARKED = 'z15.sessions';
/** Pierwszy raz pytamy o wszystko, przy nowej osobie tylko o nią, a potem wystarczą dni. */
export const PATHS = ['first', 'child', 'short'] as const;
export type Path = (typeof PATHS)[number];
/** `payer` jest ustawiony tylko przy poprawianiu: wniosek zostaje u pracodawcy, u którego był złożony. */
export interface Session {
  id: string; /** Czyj to wniosek; brak = jeszcze nie zapisany. */ who?: string; path: Path; step: Step; tried: Step[];
  /** Ostatnie otwarte pytanie: tam prowadzi „Wstecz” z druku. */
  asked?: Step;
  /** Noworodek i dodatkowe 56 dni: tego druku strona nie wypełni. */
  special?: boolean;
  /** Czy zasiłek brał ktoś jeszcze z rodziny; brak = jeszcze bez odpowiedzi. */
  relatives?: YesNo;
  /** Są zmiany, których nie ma jeszcze w utworzonym PDF. */
  touched: boolean;
  /** Osoba wpisana dopiero w tym wniosku: tylko ją wolno zmienić z dziecka w kogoś innego. */
  made?: string;
  draft: Draft; recordId: string | null; corrects: string | null; payer: Payer | null;
  /** Rok i drugi rodzic, których dotyczą odpowiedzi o dniach; inny rok albo osoba znaczy pytanie od nowa. */
  year: number | null; parentId?: string | null;
  /** Dzień, z którego pochodzi podpowiedziana data wniosku. */
  day: IsoDate;
}
export const ready = (s: State) => s.children.length > 0 && s.applicant.lastName.trim() !== '';
/** Nowa osoba składająca wniosek: bez niego i bez adresu albo pracodawcy, np. świeży profil albo porzucony pierwszy wniosek. */
const unasked = (s: State) => !s.applications.length && (!s.applicant.address.city.trim() || !s.payer.name.trim());
const blankPeriod = () => ({ from: '', to: '', zla: '' });
const withPeriod = (d: Draft): Draft => (d.periods.length ? d : { ...d, periods: [blankPeriod()] });

export function sessionFor(draft: Draft, path: Path = 'short'): Session {
  return { id: crypto.randomUUID(), path, step: path === 'short' ? 'dni' : 'kto', tried: [], touched: false, draft: withPeriod(draft), recordId: null, corrects: null, payer: null, year: null, day: draft.date };
}
/** `childId` = null: wniosek na dziecko, którego jeszcze nie ma w danych. */
/** `relative`: nowa osoba, która nie jest dzieckiem. */
export function startSession(s: State, childId: string | null, today: IsoDate, relative = false): Session {
  const draft = newDraft(s, childId ?? '', today);
  return sessionFor(relative && childId === null ? { ...draft, kind: 'relative' } : draft, !ready(s) || unasked(s) ? 'first' : childId === null ? 'child' : 'short');
}
export const unfinished = (s: Session | null): boolean => !!s && s.touched;

/** Do obliczeń nie bierzemy zupełnie pustych okresów. */
export const effective = (ses: Session): Draft => ({ ...ses.draft, periods: ses.draft.periods.filter((p) => p.from || p.to) });
/** Dane, na których liczymy: bez poprawianego wniosku i z jego pracodawcą. */
export function workState(s: State, ses: Session): State {
  const w = withoutRecord(withoutRecord(s, ses.recordId), ses.corrects);
  return ses.payer ? { ...w, payer: ses.payer } : w;
}
/** Czy ponowny PDF dotyczy tego samego wniosku, czy już innej opieki. */
export function repeats(s: State, ses: Session): boolean {
  const r = s.applications.find((x) => x.id === ses.recordId);
  return !!r && sharesDay(r.draft, effective(ses));
}
/** Zaczęty wniosek nie może otworzyć się u innej osoby. */
export const belongs = (s: State, ses: Session): boolean => !ses.who || ses.who === s.applicant.id;
export const touch = (ses: Session, patch: Partial<Draft>): Session => ({ ...ses, touched: true, draft: { ...ses.draft, ...patch } });
/** Odpowiedzi kreatora, które należą do jednego wniosku i roku. */
const forgetAsked = { relatives: undefined, special: undefined } as const;
const forgetDays = { payerChange: null, previousPayerDays: null, parentReceived: null, parentDays: null } as const;

/** Po każdej zmianie danych: odpowiedź o dniach należy do konkretnej osoby, a krótka ścieżka wymaga danych. */
export function sync(s: State, ses: Session): Session {
  const child = s.children.find((c) => c.id === ses.draft.childId), parentId = secondId(s, child);
  let next: Session = ses.who ? ses : { ...ses, who: s.applicant.id };
  if (parentId !== ses.parentId) next = { ...next, parentId, draft: ses.parentId === undefined || (ses.draft.parentReceived === null && ses.draft.parentDays === null) ? next.draft : { ...next.draft, parentReceived: null, parentDays: null } };
  if (next.path !== 'first' && !ready(s) && !next.corrects) next = { ...next, path: 'first' };
  return next;
}
/**
 * Po zakończeniu edycji dni, nigdy w trakcie: wpisywanie daty cyfra po cyfrze daje po drodze inne dni.
 * Zupełnie inne dni po utworzeniu PDF to nowy wniosek, a inny rok to nowe odpowiedzi o dniach.
 */
export function settle(s: State, ses: Session, today: IsoDate): { session: Session; split: boolean } {
  if (!firstDay(ses.draft)) return { session: ses, split: false };
  const year = careYear(effective(ses)), split = !!ses.recordId && !repeats(s, ses);
  if (split) {
    const { extra, ...d } = ses.draft, kept = identityOnly(extra, false);
    const draft: Draft = { ...d, ...forgetDays, householdDays: '', date: today, periods: d.periods.map((p) => ({ ...p, zla: '' })), ...(kept ? { extra: kept } : {}) };
    return { session: { ...ses, ...forgetAsked, id: crypto.randomUUID(), touched: true, recordId: null, corrects: null, payer: null, year, day: today, draft }, split };
  }
  if (ses.year === year) return { session: ses, split };
  return { session: ses.year === null ? { ...ses, year } : { ...ses, year, relatives: undefined, draft: { ...ses.draft, ...forgetDays } }, split };
}
/** Podpowiedziana data wniosku idzie za kalendarzem, wpisana ręcznie zostaje. */
export const freshDate = (ses: Session, today: IsoDate): Session => (ses.recordId || ses.day === today ? ses : { ...ses, day: today, draft: ses.draft.date === ses.day ? { ...ses.draft, date: today } : ses.draft });

const text = (v: unknown) => (typeof v === 'string' ? v : '');
/** Zapis mógł powstać w innej wersji strony: brakujące pola dostają wartości początkowe, a niepewny zapis odrzucamy. */
export function loadSession(storage: Storage | null): Session | null {
  try { return revive(JSON.parse(storage?.getItem(KEY) ?? 'null')); } catch { return null; }
}
function revive(raw: unknown): Session | null {
  try {
    const s = raw as Session | null, d = s?.draft;
    if (!s || !d || typeof d.childId !== 'string' || typeof d.date !== 'string' || !Array.isArray(d.periods) || !PATHS.includes(s.path) || !Array.isArray(s.tried)) return null;
    if (d.periods.some((p) => typeof p !== 'object' || !p)) return null;
    const { extra, place, ...rest } = d, good = extra && typeof extra.text === 'object' && extra.text && Object.values(extra.text).every((v) => typeof v === 'string') && Array.isArray(extra.checks);
    const draft: Draft = { ...newDraftBlank, ...rest, householdDays: text(d.householdDays), notes: text(d.notes), periods: d.periods.map((p) => ({ from: text(p.from), to: text(p.to), zla: text(p.zla) })), ...(good ? { extra } : {}), ...(typeof place === 'string' ? { place } : {}) };
    return { ...sessionFor(draft, s.path), ...s, step: stepOf(s.step) ?? 'dni', asked: stepOf(s.asked), tried: s.tried.map(stepOf).filter((x) => x !== undefined), year: s.year ?? null, draft: withPeriod(draft) };
  } catch { return null; }
}
const newDraftBlank: Draft = { childId: '', periods: [], kind: 'sick', date: '', household: null, householdDays: '', shared: null, payerChange: null, previousPayerDays: null, disability: null, parentReceived: null, parentDays: null, notes: '' };
export function saveSession(storage: Storage | null, s: Session | null): void {
  try { if (s) storage?.setItem(KEY, JSON.stringify(s)); else storage?.removeItem(KEY); } catch { /* pamięć zablokowana: sesja żyje do odświeżenia */ }
}
/** Zaczęte wnioski pozostałych osób, po jednym na osobę. Czekają, aż ktoś ją znów wybierze. */
export type Parked = Record<string, Session>;
export function loadParked(storage: Storage | null): Parked {
  try { return Object.fromEntries(Object.entries(JSON.parse(storage?.getItem(PARKED) ?? '{}') as object).map(([id, raw]) => [id, revive(raw)] as const).filter((x): x is [string, Session] => !!x[1])); } catch { return {}; }
}
export function saveParked(storage: Storage | null, all: Parked): void {
  try { if (Object.keys(all).length) storage?.setItem(PARKED, JSON.stringify(all)); else storage?.removeItem(PARKED); } catch { /* pamięć zablokowana: czekają do zamknięcia karty */ }
}
/** Pierwszy profil daje dawnemu „me” własny numer. Zaczęty wniosek ma pójść za tą samą osobą. */
export function ownerNow(before: State, after: State, who: string): string {
  if (who !== 'me' || after.applicant.id === 'me') return who;
  const all = [after.applicant, ...(after.profiles ?? []).map((p) => after.parents.find((x) => x.id === p.id)).filter((p) => p !== undefined)];
  const fresh = all.filter((p) => !before.parents.some((x) => x.id === p.id));
  return (all.find((p) => samePerson(p, before.applicant)) ?? fresh.at(-1))?.id ?? who;
}
