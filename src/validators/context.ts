import { childOf, resolve } from '../domain/answers';
import { eachDay } from '../domain/dates';
import { birthDateOf } from '../domain/identifiers';
import { activeRecords } from '../domain/ledger';
import { withoutRecord } from '../domain/limits';
import type { Child, Draft, FormAnswers, IsoDate, State, Warning } from '../domain/types';

export interface Context { state: State; draft: Draft; answers: FormAnswers; today: IsoDate; replacesId: string | null }
/** Kontekst z rzeczami, których potrzebuje większość reguł. */
export interface Facts extends Context { full: Draft; child: Child | undefined; birth: IsoDate | null; days: IsoDate[]; others: State['applications'] }
export type Validator = (f: Facts) => Warning[];

export function facts(c: Context): Facts {
  const state = withoutRecord(c.state, c.replacesId), child = childOf(state, c.draft);
  return {
    ...c, state, child, full: resolve(state, c.draft), birth: child ? birthDateOf(child.identity) : null,
    days: [...new Set(c.draft.periods.flatMap(eachDay))].sort(),
    others: activeRecords(state),
  };
}
export const warn = (code: string, field: string | null, message: string): Warning => ({ code, level: 'warning', field, message });
export const info = (code: string, field: string | null, message: string): Warning => ({ code, level: 'info', field, message });
export const plural = (n: number) => `${n} ${n === 1 ? 'dzień' : 'dni'}`;
