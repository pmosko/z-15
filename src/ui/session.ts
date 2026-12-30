import { newDraft } from '../domain/answers';
import { withoutRecord } from '../domain/limits';
import { firstDay, sharesDay } from '../domain/records';
import type { Draft, IsoDate, Payer, State } from '../domain/types';
import type { Route, Step } from './router';

const KEY = 'z15.session';
/** Pierwszy raz pytamy o wszystko, przy nowym dziecku tylko o nie, a potem wystarczą dni. */
export type Path = 'first' | 'child' | 'short';
export const STEPS: Record<Path, readonly Step[]> = { first: [1, 2, 3, 4], child: [1, 2, 4], short: [1, 4] };
/** `payer` jest ustawiony tylko przy poprawianiu: wniosek zostaje u pracodawcy, u którego był złożony. */
export interface Session {
  path: Path; step: Step; tried: Step[]; touched: boolean;
  draft: Draft; recordId: string | null; corrects: string | null; payer: Payer | null;
}
export const ready = (s: State) => s.children.length > 0 && s.applicant.lastName.trim() !== '';
const blankPeriod = () => ({ from: '', to: '', zla: '' });
const withPeriod = (d: Draft): Draft => (d.periods.length ? d : { ...d, periods: [blankPeriod()] });

export function sessionFor(draft: Draft, path: Path = 'short'): Session {
  return { path, step: 1, tried: [], touched: false, draft: withPeriod(draft), recordId: null, corrects: null, payer: null };
}
/** `childId` = null: wniosek na dziecko, którego jeszcze nie ma w danych. */
export function startSession(s: State, childId: string | null, today: IsoDate): Session {
  return sessionFor(newDraft(s, childId ?? '', today), !ready(s) ? 'first' : childId === null ? 'child' : 'short');
}
export function nextStep(path: Path, step: Step): Route { return { page: 'step', step: STEPS[path].find((n) => n > step) ?? 4 }; }
export function prevStep(path: Path, step: Step): Route | null {
  const before = STEPS[path].filter((n) => n < step).at(-1);
  return before ? { page: 'step', step: before } : null;
}
export const unfinished = (s: Session | null): boolean => !!s && s.touched && !s.recordId;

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
export function touch(s: State, ses: Session, patch: Partial<Draft>): Session {
  const next: Session = { ...ses, touched: true, draft: { ...ses.draft, ...patch } };
  if (!next.recordId || !firstDay(next.draft) || repeats(s, next)) return next;
  // Po utworzeniu PDF zupełnie inne dni to nowy wniosek, a nie poprawka tego samego.
  return { ...next, recordId: null, corrects: null, payer: null, draft: next.payer ? { ...next.draft, payerChange: null } : next.draft };
}

export function loadSession(storage: Storage | null): Session | null {
  try {
    const s = JSON.parse(storage?.getItem(KEY) ?? 'null') as Session | null;
    if (!s || typeof s.draft?.childId !== 'string' || typeof s.draft.date !== 'string' || !Array.isArray(s.draft.periods) || !Object.hasOwn(STEPS, s.path) || !Array.isArray(s.tried)) return null;
    return { ...s, draft: withPeriod(s.draft) };
  } catch { return null; }
}
export function saveSession(storage: Storage | null, s: Session | null): void {
  try { if (s) storage?.setItem(KEY, JSON.stringify(s)); else storage?.removeItem(KEY); } catch { /* pamięć zablokowana: sesja żyje do odświeżenia */ }
}
