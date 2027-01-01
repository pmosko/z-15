import { tr } from '../../i18n';
import { childOf } from '../../domain/answers';
import { isSpouse } from '../../domain/family';
import { digits, type Who } from '../../domain/identifiers';
import type { Child, Draft, Payer, Person, State } from '../../domain/types';
import { newId, type App } from '../app';
import { check } from '../check';

export const blankIdentity = () => ({ pesel: '', birthDate: '', document: '' });
/** To samo źródło dla kroków, okienek na druku i Danych. */
export interface FieldContext {
  app: App;
  /** Ekran Dane: zmieniamy zapamiętane dane, a nie wniosek w toku. */
  data?: boolean;
  /** W Danych: którego dziecka dotyczą pola. */
  childId?: string;
  /** Odświeża widoczność i podpowiedzi po każdej zmianie. */
  live(fn: () => void): void;
}
export type FieldView = (c: FieldContext) => HTMLElement[];

export const state = (c: FieldContext): State => c.app.store.get();
export const draftOf = (c: FieldContext): Draft => c.app.session!.draft;
export const childNow = (c: FieldContext): Child | undefined => (c.data ? state(c).children.find((x) => x.id === c.childId) : childOf(state(c), draftOf(c)));
export const payerNow = (c: FieldContext): Payer => (!c.data && c.app.session?.payer) || state(c).payer;

/** Małżonek pod opieką stoi na druku dwa razy: jako chory i jako małżonek. */
const sameTwice = (a: string, b: string, child?: Child) => !!child?.relative && [a, b].every((k) => k === 'child' || k === 'spouse') && isSpouse(child);
const PRINTED: [Who, string][] = [['me', tr('Ty')], ['child', tr('dziecko')], ['parent', tr('drugi rodzic')], ['spouse', tr('małżonek')], ['rel1', tr('inny członek rodziny, część 1')], ['rel2', tr('inny członek rodziny, część 2')]];
/** Kto jeszcze ma ten numer: we wniosku osoby z druku, w Danych wszyscy zapamiętani. */
export const twinOf = (c: FieldContext, who: Who, selfId: () => string | null) => (d: string): string | null => {
  const s = state(c), text = c.data ? null : check(c.app).answers.text;
  const other = text ? PRINTED.find(([k]) => k !== who && !sameTwice(k, who, childNow(c)) && text[`${k}.pesel`] === d)?.map((x, i) => (i && x === tr('dziecko') && childNow(c)?.relative ? tr('osoba pod opieką') : x))[1]
    : [{ ...s.applicant, id: 'me', role: 'Ty' }, ...s.children.map((x) => ({ ...x, role: x.relative ? 'ktoś z rodziny' : 'dziecko' })), ...s.parents.map((x) => ({ ...x, role: 'drugi rodzic' }))]
      // Drugi rodzic może być też osobą, którą się opiekujesz.
      .filter((x) => x.id !== selfId() && !(x.role === 'ktoś z rodziny' && (who === 'parent' || who === 'me')) && !(x.role === 'drugi rodzic' && who === 'child' && childNow(c)?.relative) && digits(x.identity.pesel) === d).map((x) => (x.role !== tr('Ty') && x.firstName ? `${x.firstName} (${x.role})` : x.role))[0];
  return other ? tr`Ten sam PESEL ma już ktoś inny: ${other}.` : null;
};

export function editChildById(app: App, id: string, o: Partial<Child>) {
  app.save((s) => ({ ...s, children: s.children.map((x) => (x.id === id ? { ...x, ...o } : x)) }));
}
/** Dziecko powstaje dopiero, gdy ktoś coś o nim wpisze. */
export function editChild(c: FieldContext, o: Partial<Child>) {
  const now = childNow(c);
  if (now) return editChildById(c.app, now.id, o);
  const id = newId();
  if (c.app.save((s) => ({ ...s, children: [...s.children, newChild(s, id, { ...(draftOf(c).kind === 'relative' ? { relative: true as const } : {}), ...o })] }))) {
    c.app.setDraft({ childId: id, ...(draftOf(c).childId ? { disability: null } : {}) });
    c.app.setSession({ ...c.app.session!, made: id });
  }
}
export const newChild = (s: State, id: string, o: Partial<Child> = {}): Child => ({
  id, firstName: '', lastName: o.relative ? '' : s.applicant.lastName, identity: blankIdentity(), relationship: '', sharedHousehold: true,
  otherParentId: !o.relative && s.parents.length === 1 ? s.parents[0]!.id : null, otherParentUnknown: false, lastDisabilityAnswer: null, ...o,
});
export const editPerson = (app: App, id: string, o: Partial<Person>) => app.save((s) => ({ ...s, parents: s.parents.map((p) => (p.id === id ? { ...p, ...o } : p)) }));
export const parentNow = (c: FieldContext): Person | undefined => {
  const child = childNow(c);
  return child && !child.otherParentUnknown ? state(c).parents.find((p) => p.id === child.otherParentId) : undefined;
};
