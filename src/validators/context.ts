import { childOf, resolve } from '../domain/answers';
import { eachDay } from '../domain/dates';
import { birthDateOf } from '../domain/identifiers';
import type { Child, Draft, FormAnswers, IsoDate, State, Warning } from '../domain/types';

export interface Context { state: State; draft: Draft; answers: FormAnswers; today: IsoDate; replacesId: string | null }
/** Kontekst z rzeczami, których potrzebuje większość reguł. */
export interface Facts extends Context { full: Draft; child: Child | undefined; birth: IsoDate | null; days: IsoDate[]; others: State['applications'] }
export type Validator = (f: Facts) => Warning[];

export function facts(c: Context): Facts {
  const child = childOf(c.state, c.draft);
  return {
    ...c, child, full: resolve(c.state, c.draft), birth: child ? birthDateOf(child.identity) : null,
    days: [...new Set(c.draft.periods.flatMap(eachDay))].sort(),
    others: c.state.applications.filter((r) => !r.replacedBy && r.id !== c.replacesId),
  };
}
export const warn = (code: string, field: string | null, message: string): Warning => ({ code, level: 'warning', field, message });
export const info = (code: string, field: string | null, message: string): Warning => ({ code, level: 'info', field, message });
export const plural = (n: number) => `${n} ${n === 1 ? 'dzień' : 'dni'}`;
