import { birthDateOf, digits, isValidPesel } from '../domain/identifiers';
import { samePayer } from '../domain/ledger';
import { tidy } from '../domain/payers';
import { switchTo, withOwnId } from '../domain/profiles';
import type { ApplicationRecord, ManualEntry, Payer, Person, Profile, State } from '../domain/types';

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
const blankPayer = (p: Payer) => ![p.nip, p.regon, p.pesel, p.document, p.name].some((v) => v.trim());
/** Pracodawcy naszej osoby zostają; z pliku bierzemy ich tylko, gdy u nas nikogo nie ma. Stara kopia mogłaby przywrócić dawnego jako obecnego. */
const payers = (mine: Employers, theirs: Employers): Employers => (blankPayer(mine.payer) && !mine.otherPayers?.length ? { payer: theirs.payer, otherPayers: theirs.otherPayers ?? [], payerChange: theirs.payerChange } : { payer: mine.payer, otherPayers: mine.otherPayers ?? [], payerChange: mine.payerChange ?? (samePayer(mine.payer, theirs.payer) ? theirs.payerChange : null) });
type Employers = Pick<State, 'payer' | 'otherPayers' | 'payerChange'>;
type Own = Pick<Profile, 'address' | 'phone' | 'account' | 'marital' | 'spouseId'>;
const some = (o: object) => Object.values(o).some((v) => typeof v === 'string' && v.trim());
/** Uzupełnia puste pola osoby; niczego wpisanego nie zmienia. */
const fillOwn = <T extends Own>(a: T, b: Own): T => ({ ...a, address: some(a.address) ? a.address : b.address, phone: a.phone || b.phone, account: a.account || b.account, ...(a.marital === null ? { marital: b.marital, spouseId: b.spouseId } : {}) });
const goodPesel = (p: Person) => isValidPesel(digits(p.identity.pesel));
const fillPerson = <T extends Person>(a: T, b: Person): T => ({ ...a, firstName: a.firstName || b.firstName, lastName: a.lastName || b.lastName, identity: (goodPesel(b) && !goodPesel(a)) || !some(a.identity) ? b.identity : a.identity });
const fillAll = <T extends Person>(mine: T[], theirs: T[], more: (a: T, b: T) => T = (a) => a): T[] => [...mine.map((a) => { const b = theirs.find((x) => x.id === a.id); return b ? more(fillPerson(a, b), b) : a; }), ...theirs.filter((b) => !mine.some((a) => a.id === b.id))];
function records(mine: ApplicationRecord[], theirs: ApplicationRecord[]): ApplicationRecord[] {
  return union(mine, theirs, (a, b) => a.createdAt > b.createdAt).map((r) => {
    // Informacja o zastąpieniu nie może zginąć, inaczej te same dni policzą się dwa razy.
    const by = r.replacedBy ?? [...mine, ...theirs].find((x) => x.id === r.id && x.replacedBy)?.replacedBy ?? null;
    return by === r.replacedBy ? r : { ...r, replacedBy: by };
  });
}
export const isEmpty = (s: State) => !s.applicant.lastName && !s.applicant.identity.pesel && !s.children.length && !s.applications.length && !s.manual.length && !s.profiles?.length && !s.otherPayers?.length;
/** Czy plik należy do tej samej osoby, która jest teraz wybrana. */
export const sameOwner = (mine: State, theirs: State) => (mine.applicant.id !== 'me' && mine.applicant.id === theirs.applicant.id) || samePerson(mine.applicant, theirs.applicant) || (!theirs.applicant.firstName && !theirs.applicant.lastName && !theirs.applicant.identity.pesel);
/** Dołącza dane z pliku. Nasze dane osobowe zostają, a plik kogoś innego z rodziny staje się jego profilem. */
export function merge(mine: State, theirs: State): State {
  if (isEmpty(mine)) return tidy({ ...theirs, applications: records(theirs.applications, mine.applications), manual: union(theirs.manual, mine.manual, () => false) });
  if (sameOwner(mine, theirs)) return combine(mine, rename(theirs, match(mine, { ...theirs, applicant: { ...theirs.applicant, id: mine.applicant.id } }, theirs.applicant.id)));
  // Inna osoba: oba zestawy oglądamy oczami tej, która jest wybrana u nas.
  const ours = withOwnId(mine), file = withOwnId(theirs), known = rename(file, match(ours, file)), me = ours.applicant;
  const seen = known.parents.some((p) => p.id === me.id) ? known : { ...known, parents: [...known.parents, { id: me.id, firstName: me.firstName, lastName: me.lastName, identity: me.identity }] };
  return combine(ours, switchTo(seen, me.id), seen.applicant.id);
}
/** Nic nie przeczy temu, że to ta sama osoba, a któreś dane są niepełne. */
function couldBe(a: Person, b: Person): boolean {
  if (samePerson(a, b)) return true;
  const fits = (x: string, y: string) => !norm(x) || !norm(y) || norm(x) === norm(y), born = [birthDateOf(a.identity), birthDateOf(b.identity)];
  return !(goodPesel(a) && goodPesel(b)) && fits(a.firstName, b.firstName) && fits(a.lastName, b.lastName) && (!goodPesel(a) || !goodPesel(b) || !born[0] || !born[1] || born[0] === born[1]);
}
function match(mine: State, theirs: State, owner?: string): Map<string, string> {
  const ids = new Map<string, string>(owner ? [[owner, mine.applicant.id]] : []), people = [mine.applicant, ...mine.parents], to = (id: string) => ids.get(id) ?? id;
  const pair = <T extends Person>(ours: T[], files: T[]) => { for (const f of files) { const hit = ours.find((o) => o.id === f.id) ?? ours.find((o) => samePerson(o, f)); if (hit && !files.some((x) => x.id === hit.id)) ids.set(f.id, hit.id); } };
  pair<Person>(people, [theirs.applicant, ...theirs.parents]); for (const kin of [true, false]) { const of = (all: State['children']) => all.filter((c) => !!c.relative === kin); pair<Person>(of(mine.children), of(theirs.children)); }
  // To samo dziecko wskazuje, kto jest kim, nawet gdy drugi rodzic ma tylko imię.
  const known = (id: string) => people.some((p) => p.id === to(id));
  for (const c of theirs.children) {
    const ours = mine.children.find((x) => x.id === to(c.id)), our = mine.parents.find((p) => p.id === ours?.otherParentId), their = theirs.parents.find((p) => p.id === c.otherParentId);
    if (!our || !their) continue;
    if (owner) { if (!known(their.id) && couldBe(our, their)) ids.set(their.id, our.id); continue; }
    const swapped = (known(their.id) ? to(their.id) === mine.applicant.id : couldBe(mine.applicant, their)) && (known(theirs.applicant.id) ? to(theirs.applicant.id) === our.id : couldBe(our, theirs.applicant));
    if (swapped) { ids.set(their.id, mine.applicant.id); ids.set(theirs.applicant.id, our.id); }
  }
  return ids;
}
/** Oba zestawy mają już te same identyfikatory i tę samą wybraną osobę. O sobie najlepiej wie `author`, czyli właściciel pliku. */
function combine(mine: State, theirs: State, author?: string): State {
  const before = mine.profiles ?? [], after = theirs.profiles ?? [];
  const profiles: Profile[] = [
    ...before.map((p) => {
      const t = after.find((x) => x.id === p.id);
      if (!t) return p;
      const [first, second] = p.id === author ? [t, p] : [p, t];
      return { ...fillOwn(first, second), ...payers(first, second), applications: records(p.applications, t.applications), children: { ...second.children, ...first.children } };
    }),
    ...after.filter((t) => !before.some((p) => p.id === t.id)),
  ].map((p) => (p.otherPayers?.length ? p : (({ otherPayers: _, ...rest }) => rest)(p)));
  const theirMe = theirs.applicant, people = theirs.parents.filter((p) => p.id !== mine.applicant.id), parents = fillAll(mine.parents, people).map((p) => { const own = p.id === author && people.find((x) => x.id === p.id); return own ? fillPerson(own, p) : p; });
  return tidy({
    version: 1, applicant: fillOwn(fillPerson(mine.applicant, theirMe), theirMe), ...payers(mine, theirs), parents,
    children: fillAll(mine.children, theirs.children, (a, b) => ({ ...a, relationship: a.relationship || b.relationship, ...(a.otherParentId === null && !a.otherParentUnknown ? { otherParentId: b.otherParentId, otherParentUnknown: b.otherParentUnknown } : {}), lastDisabilityAnswer: a.lastDisabilityAnswer ?? b.lastDisabilityAnswer })),
    applications: records(mine.applications, theirs.applications), manual: union(mine.manual, theirs.manual, () => false), profiles,
  });
}
/** Wpisy z samą liczbą dni u osoby, której wnioski z tego roku też znamy: mogą to być te same dni. */
export const doubtful = (s: State): ManualEntry[] => s.manual.filter((m) => {
  const list = m.who === 'me' ? s.applications : m.who === 'parent' ? s.profiles?.find((p) => p.id === m.personId)?.applications ?? [] : [];
  return !m.period && !m.atPreviousPayer && list.some((r) => !r.replacedBy && r.draft.periods.some((p) => p.from.startsWith(String(m.year))));
});
