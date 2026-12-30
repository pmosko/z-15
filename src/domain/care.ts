import { ageOn } from './dates';
import type { CareKind, IsoDate, Row, YesNo } from './types';

/** Progi wieku z art. 32 ustawy zasiłkowej. Dzień urodzin należy do starszej grupy (art. 112 KC). */
export const AGE = { householdExemption: 2, healthy: 8, sick: 14, adult: 18 } as const;

/** Wiersz druku dla jednego dnia opieki albo null, gdy ustawa nie daje podstawy. */
export function rowForDay(birth: IsoDate, day: IsoDate, kind: CareKind, disability: YesNo | null): Row | null {
  const age = ageOn(birth, day);
  if (Number.isNaN(age) || age < 0) return null;
  const certified = disability === 'yes' && age < AGE.adult;
  if (kind === 'sick') return age < AGE.sick ? 'a' : certified ? 'c' : 'b';
  return age < AGE.healthy ? 'a' : certified ? 'c' : null;
}
