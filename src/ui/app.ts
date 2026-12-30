import type { Draft, Payer, State } from '../domain/types';
import { todayLocal } from '../domain/dates';
import type { Store } from '../store/store';

export const ZUS_PAGE = 'https://www.zus.pl/-/oswiadczenie-zus-z-15';
export type Tab = 'new' | 'history' | 'data';
/** `payer` jest ustawiony tylko przy poprawianiu: wniosek zostaje u płatnika, u którego był złożony. */
export interface Session { draft: Draft; recordId: string | null; corrects: string | null; payer: Payer | null }
export const freshSession = (draft: Draft): Session => ({ draft, recordId: null, corrects: null, payer: null });
/** Wspólny kontekst ekranów. */
export interface App {
  store: Store; session: Session | null;
  go(tab: Tab): void; refresh(): void; notify(text: string): void;
  save(fn: (s: State) => State): boolean;
}
export const today = () => todayLocal(new Date());
export const newId = () => crypto.randomUUID();
export const ready = (s: State) => s.children.length > 0 && s.applicant.lastName.trim() !== '';
