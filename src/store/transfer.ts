import { birthDateOf, digits, isValidPesel } from '../domain/identifiers';
import { samePayer } from '../domain/ledger';
import { tidy } from '../domain/payers';
import { switchTo, withOwnId } from '../domain/profiles';
import type { ApplicationRecord, Payer, Person, Profile, State } from '../domain/types';

/** Doprowadza zapis dowolnej znanej wersji do bieżącej; null = to nie są nasze dane. */
export function migrate(raw: unknown): State | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return null;
  const s = raw as Partial<State>;
  if (s.version !== undefined && s.version !== 1 && s.version !== 2) return null;
  if (!s.applicant || !s.payer || !Array.isArray(s.children) || !Array.isArray(s.parents)) return null;
  return tidy({
    version: 1, applicant: s.applicant, payer: s.payer, parents: s.parents, children: s.children,
    applications: s.applications ?? [], manual: s.manual ?? [], payerChange: s.payerChange ?? null,
    ...(Array.isArray(s.profiles) ? { profiles: s.profiles } : {}), ...(Array.isArray(s.otherPayers) ? { otherPayers: s.otherPayers } : {}),
  });
}

function union<T extends { id: string }>(mine: T[], theirs: T[], newer: (a: T, b: T) => boolean): T[] {
  const extra = theirs.filter((t) => !mine.some((m) => m.id === t.id));
  return [...mine.map((m) => { const t = theirs.find((x) => x.id === m.id); return t && newer(t, m) ? t : m; }), ...extra];
}
const norm = (t: string) => t.trim().toLocaleLowerCase('pl');
/** Ten sam człowiek: ten sam poprawny PESEL, a bez niego to samo imię, nazwisko i data urodzenia. */
export function samePerson(a: Person, b: Person): boolean {
  const [x, y] = [digits(a.identity.pesel), digits(b.identity.pesel)];
  if (isValidPesel(x) && isValidPesel(y)) return x === y;
  const named = !!norm(a.firstName) && norm(a.firstName) === norm(b.firstName) && norm(a.lastName) === norm(b.lastName), born = [birthDateOf(a.identity), birthDateOf(b.identity)];
  return named && (!born[0] || !born[1] || born[0] === born[1]);
}
/** Zmienia identyfikatory z pliku na nasze wszędzie, gdzie się pojawiają. */
function rename(s: State, ids: Map<string, string>): State {
  const to = (id: string) => ids.get(id) ?? id, maybe = (id: string | null) => (id === null ? null : to(id));
  const record = (r: ApplicationRecord): ApplicationRecord => ({ ...r, draft: { ...r.draft, childId: to(r.draft.childId) }, ...(r.parentId === undefined ? {} : { parentId: maybe(r.parentId) }) });
  return {
    ...s, applicant: { ...s.applicant, id: to(s.applicant.id), spouseId: maybe(s.applicant.spouseId) }, parents: s.parents.map((p) => ({ ...p, id: to(p.id) })),
    children: s.children.map((c) => ({ ...c, id: to(c.id), otherParentId: maybe(c.otherParentId) })), applications: s.applications.map(record), manual: s.manual.map((m) => ({ ...m, personId: maybe(m.personId), childId: maybe(m.childId) })),
    ...(s.profiles ? { profiles: s.profiles.map((p) => ({ ...p, id: to(p.id), spouseId: maybe(p.spouseId), applications: p.applications.map(record), children: Object.fromEntries(Object.entries(p.children).map(([k, l]) => [to(k), { ...l, otherParentId: maybe(l.otherParentId) }])) })) } : {}),
  };
}
const payers = (mine: { payer: Payer; otherPayers?: Payer[] }, theirs: { payer: Payer; otherPayers?: Payer[] }) => {
  const blank = (p: Payer) => !Object.values(p).some((v) => v.trim()), all: Payer[] = [];
  for (const p of [mine.payer, ...(mine.otherPayers ?? []), theirs.payer, ...(theirs.otherPayers ?? [])]) if (!blank(p) && !all.some((x) => samePayer(x, p))) all.push(p);
  return { payer: all[0] ?? mine.payer, otherPayers: all.slice(1) };
};
function records(mine: ApplicationRecord[], theirs: ApplicationRecord[]): ApplicationRecord[] {
  return union(mine, theirs, (a, b) => a.createdAt > b.createdAt).map((r) => {
    // Informacja o zastąpieniu nie może zginąć, inaczej te same dni policzą się dwa razy.
    const by = r.replacedBy ?? [...mine, ...theirs].find((x) => x.id === r.id && x.replacedBy)?.replacedBy ?? null;
    return by === r.replacedBy ? r : { ...r, replacedBy: by };
  });
}
export const isEmpty = (s: State) => !s.applicant.lastName && !s.applicant.identity.pesel && !s.children.length && !s.applications.length;
/** Czy plik należy do tej samej osoby, która jest teraz wybrana. */
export const sameOwner = (mine: State, theirs: State) => (mine.applicant.id !== 'me' && mine.applicant.id === theirs.applicant.id) || samePerson(mine.applicant, theirs.applicant) || (!theirs.applicant.firstName && !theirs.applicant.lastName && !theirs.applicant.identity.pesel);
/** Dołącza dane z pliku. Nasze dane osobowe zostają, a plik kogoś innego z rodziny staje się jego profilem. */
export function merge(mine: State, theirs: State): State {
  if (isEmpty(mine)) return tidy({ ...theirs, applications: records(theirs.applications, mine.applications), manual: union(theirs.manual, mine.manual, () => false) });
  if (sameOwner(mine, theirs)) return combine(mine, rename(theirs, match(mine, { ...theirs, applicant: { ...theirs.applicant, id: mine.applicant.id } }, theirs.applicant.id)));
  // Inna osoba: oba zestawy oglądamy oczami tej, która jest wybrana u nas.
  const ours = withOwnId(mine), file = withOwnId(theirs), known = rename(file, match(ours, file)), me = ours.applicant;
  const seen = known.parents.some((p) => p.id === me.id) ? known : { ...known, parents: [...known.parents, { id: me.id, firstName: me.firstName, lastName: me.lastName, identity: me.identity }] };
  return combine(ours, switchTo(seen, me.id));
}
function match(mine: State, theirs: State, owner?: string): Map<string, string> {
  const ids = new Map<string, string>(owner ? [[owner, mine.applicant.id]] : []), people = [mine.applicant, ...mine.parents];
  const pair = <T extends Person>(ours: T[], files: T[]) => { for (const f of files) { const hit = ours.find((o) => o.id === f.id) ?? ours.find((o) => samePerson(o, f)); if (hit && !files.some((x) => x.id === hit.id)) ids.set(f.id, hit.id); } };
  pair<Person>(people, [theirs.applicant, ...theirs.parents]); pair<Person>(mine.children, theirs.children);
  return ids;
}
/** Oba zestawy mają już te same identyfikatory i tę samą wybraną osobę. */
function combine(mine: State, theirs: State): State {
  const keep = () => false, before = mine.profiles ?? [], after = theirs.profiles ?? [];
  const profiles: Profile[] = [
    ...before.map((p) => { const t = after.find((x) => x.id === p.id); return t ? { ...p, ...payers(p, t), payerChange: p.payerChange ?? t.payerChange, applications: records(p.applications, t.applications), children: { ...t.children, ...p.children } } : p; }),
    ...after.filter((t) => !before.some((p) => p.id === t.id)),
  ].map((p) => (p.otherPayers?.length ? p : (({ otherPayers: _, ...rest }) => rest)(p)));
  return tidy({
    version: 1, applicant: mine.applicant, ...payers(mine, theirs), parents: union(mine.parents, theirs.parents.filter((p) => p.id !== mine.applicant.id), keep), children: union(mine.children, theirs.children, keep),
    applications: records(mine.applications, theirs.applications), manual: union(mine.manual, theirs.manual, keep), payerChange: mine.payerChange ?? theirs.payerChange, profiles,
  });
}
