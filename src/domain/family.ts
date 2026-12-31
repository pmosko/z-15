import { digits } from './identifiers';
import type { Child, Person, State } from './types';

/** Ta sama osoba wpisana w dwóch miejscach: po numerze PESEL, a bez niego po imieniu i nazwisku. */
export function sameHuman(a: Pick<Person, 'firstName' | 'lastName' | 'identity'>, b: typeof a): boolean {
  const [x, y] = [digits(a.identity.pesel), digits(b.identity.pesel)], name = (p: typeof a) => [p.firstName, p.lastName].map((t) => t.trim().toLocaleLowerCase('pl'));
  if (x && y) return x === y;
  const [n, m] = [name(a), name(b)];
  return n.every(Boolean) && n.join(' ') === m.join(' ');
}
export const isSpouse = (c: Child): boolean => !!c.relative && ['mąż', 'żona'].includes(c.relationship.trim().toLocaleLowerCase('pl'));
/** Na kogo można złożyć wniosek. Chory małżonek z własnym profilem nie składa go na siebie. */
export const inCare = (s: State): Child[] => s.children.filter((c) => !(c.relative && sameHuman(c, s.applicant)));
/** Dzieci, bez innych osób pod opieką. */
export const kids = (all: Child[]): Child[] => all.filter((c) => !c.relative);

/** Małżonek zapisany jako rodzic musi być rodzicem któregoś dziecka, chyba że przy którymś jeszcze nie wiadomo. */
export const spouseFits = ({ applicant: { spouseId }, children }: State): boolean =>
  spouseId === null || !kids(children).length || kids(children).some((c) => !c.otherParentUnknown && (c.otherParentId === null || c.otherParentId === spouseId));
/** Po odpowiedzi „drugi rodzic nieznany” małżonek jest już kimś innym niż rodzic. */
export const withoutUnknownSpouse = (s: State): State => (spouseFits(s) ? s : { ...s, applicant: { ...s.applicant, spouseId: null } });

/** Małżonek jest drugim rodzicem. Bez `personId` bierzemy znanego rodzica albo robimy miejsce na jego dane pod `freshId`. */
export function marry(s: State, personId: string | null, freshId: string, childId?: string): State {
  const id = personId ?? s.parents[0]?.id ?? freshId, blank = { id, firstName: '', lastName: '', identity: { pesel: '', birthDate: '' as const, document: '' } };
  const next: State = {
    ...s, applicant: { ...s.applicant, marital: 'married', spouseId: id }, parents: s.parents.some((p) => p.id === id) ? s.parents : [...s.parents, blank],
    children: personId ? s.children : s.children.map((k) => (!k.relative && k.otherParentId === null && !k.otherParentUnknown ? { ...k, otherParentId: id } : k)),
  };
  if (spouseFits(next)) return next;
  return { ...next, children: next.children.map((k) => (k.otherParentUnknown && (!childId || k.id === childId) ? { ...k, otherParentUnknown: false, otherParentId: id } : k)) };
}
