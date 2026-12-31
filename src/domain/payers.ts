import { samePayer } from './ledger';
import type { Payer, SavedPayer, State } from './types';

/** Puste dodatki znikają, a zapis wraca do dawnej wersji. */
export function tidy(s: State): State {
  const { profiles, otherPayers, ...rest } = s;
  return { ...rest, version: profiles?.length || otherPayers?.length ? 2 : 1, ...(profiles?.length ? { profiles } : {}), ...(otherPayers?.length ? { otherPayers } : {}) };
}
const others = (s: State) => s.otherPayers ?? [];
export const blankPayer = (): Payer => ({ nip: '', regon: '', pesel: '', document: '', name: '' });
/** Odpowiedź „zmieniłem pracodawcę” należy do tego pracodawcy, u którego ją podano. */
const park = (s: State): SavedPayer => ({ ...s.payer, ...(s.payerChange ? { payerChange: s.payerChange } : {}) });
const pick = ({ payerChange, ...payer }: SavedPayer) => ({ payer, payerChange: payerChange ?? null });
export const addPayer = (s: State, p: Payer = blankPayer()): State => tidy({ ...s, payer: p, payerChange: null, otherPayers: [...others(s), park(s)] });
export const usePayer = (s: State, i: number): State => (others(s)[i] ? { ...s, ...pick(others(s)[i]!), otherPayers: others(s).map((p, j) => (j === i ? park(s) : p)) } : s);
/** Usuwa wybranego; jego miejsce zajmuje następny. */
export const removePayer = (s: State): State => tidy({ ...s, ...pick(others(s)[0] ?? blankPayer()), otherPayers: others(s).slice(1) });
/** Wniosek u innego, ale nadal obecnego pracodawcy. */
export const isConcurrent = (s: State, p: Payer): boolean => !samePayer(p, s.payer) && others(s).some((o) => samePayer(o, p));
