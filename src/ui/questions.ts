import { childOf, spouseSection } from '../domain/answers';
import { AGE } from '../domain/care';
import { ageOn, eachDay } from '../domain/dates';
import { birthDateOf } from '../domain/identifiers';
import type { Draft, State } from '../domain/types';
import { ORDER, PRINT, type Route, type Step } from './router';
import type { Path, Session } from './session';

const MINE: readonly Step[] = ['ty', 'adres', 'konto', 'pracodawca', 'zmiana-pracodawcy'];
const ONLY_CHILD: readonly Step[] = ['orzeczenie', 'gospodarstwo', 'rodzic', 'rodzic-zasilek'];

/** Czy to pytanie dotyczy tego wniosku. Jedyne miejsce z rozgałęzieniami kreatora. */
function applies(q: Step, s: State, d: Draft, path: Path): boolean {
  if (q === 'dni' || q === PRINT) return true;
  // O znaną osobę pyta się razem z dniami.
  if (path === 'short') return false;
  if (path === 'child' && MINE.includes(q)) return false;
  const child = childOf(s, d), kin = d.kind === 'relative';
  if (kin && ONLY_CHILD.includes(q)) return false;
  if (q === 'gospodarstwo') { const birth = child ? birthDateOf(child.identity) : null; return !!birth && d.periods.flatMap(eachDay).some((x) => ageOn(birth, x) >= AGE.sick); }
  if (q === 'rodzic-zasilek') return !!child && !child.otherParentUnknown && s.parents.some((p) => p.id === child.otherParentId);
  // Znana odpowiedź zostaje w Danych. Pytamy znowu tylko wtedy, gdy druk chce danych albo dni małżonka.
  if (q === 'malzonek') return path === 'first' || s.applicant.marital === null || (!!child && ['known', 'cared', 'notParent', 'unanswered'].includes(spouseSection(s, child)));
  return true;
}
/** O małżonka zapytanego w tym wniosku można wrócić, żeby poprawić pomyłkę. Otwarte pytanie zostaje na liście, nawet gdy odpowiedź sprawiła, że już nie jest potrzebne. */
export const questions = (s: State, ses: Pick<Session, 'draft' | 'path'> & { tried?: Step[] }, open?: Step): Step[] => ORDER.filter((q) => q === open || (q === 'malzonek' && ses.path === 'child' && ses.tried?.includes(q)) || applies(q, s, ses.draft, ses.path));
export function nextStep(s: State, ses: Session, step: Step): Route { const list = questions(s, ses, step); return { page: 'step', step: list[list.indexOf(step) + 1] ?? PRINT }; }
export function prevStep(s: State, ses: Session, step: Step): Route | null {
  const list = questions(s, ses, step), before = list[list.indexOf(step) - 1];
  if (step === PRINT && ses.asked && list.includes(ses.asked)) return { page: 'step', step: ses.asked };
  return before ? { page: 'step', step: before } : null;
}
/** Pytanie, które zniknęło z listy, zastępuje najbliższe następne. */
export const nearest = (s: State, ses: Session, step: Step): Step => { const list = questions(s, ses); return list.find((q) => ORDER.indexOf(q) >= ORDER.indexOf(step)) ?? PRINT; };
