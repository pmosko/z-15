import { eachDay } from './dates';
import { activeRecords, childBirth, draftDays, zeroDays } from './ledger';
import { blankPayer, tidy } from './payers';
import type { ApplicationRecord, Child, ChildLink, ManualEntry, Person, Profile, State } from './types';

export const hasProfile = (s: State, id: string): boolean => (s.profiles ?? []).some((p) => p.id === id);
const person = ({ id, firstName, lastName, identity }: Person): Person => ({ id, firstName, lastName, identity });
const link = ({ relationship, sharedHousehold, otherParentId, otherParentUnknown }: ChildLink): ChildLink => ({ relationship, sharedHousehold, otherParentId, otherParentUnknown });

/** Dawny zapis nazywał każdego wnioskodawcę „me”. Dwie osoby muszą się różnić. */
export function withOwnId(s: State, id: string = crypto.randomUUID()): State {
  return s.applicant.id === 'me' ? { ...s, applicant: { ...s.applicant, id } } : s;
}
/** Rodzic dziecka z punktu widzenia drugiej osoby: rodzic wspólnego dziecka ma to samo pokrewieństwo, a u reszty pytamy. */
function linkFor(c: Child, id: string, from: string, married: boolean): ChildLink {
  const common = !c.relative && c.otherParentId === id && !c.otherParentUnknown, own = ['syn', 'córka'].includes(c.relationship);
  return { relationship: common && own ? c.relationship : '', sharedHousehold: married ? c.sharedHousehold : true, otherParentId: common ? from : null, otherParentUnknown: false };
}
const blankProfile = (id: string): Profile => ({
  id, address: { street: '', house: '', flat: '', postcode: '', city: '', country: '' }, phone: '', account: '', marital: null, spouseId: null, payer: blankPayer(), payerChange: null, applications: [], children: {},
});
/** Zakłada profil komuś z listy rodziców albo nowej osobie. Bieżącą osobą zostaje ta sama. */
export function addProfile(state: State, id: string, fresh?: { firstName: string; lastName: string }): State {
  const s = withOwnId(state);
  if (hasProfile(s, id) || id === s.applicant.id) return s;
  const spouse = s.applicant.marital === 'married' && s.applicant.spouseId === id;
  const profile: Profile = { ...blankProfile(id), ...(spouse || s.children.some((c) => c.otherParentId === id && c.sharedHousehold) ? { address: s.applicant.address } : {}), ...(spouse ? { marital: 'married', spouseId: s.applicant.id } : {}) };
  const parents = s.parents.some((p) => p.id === id) ? s.parents : [...s.parents, { id, firstName: '', lastName: '', ...fresh, identity: { pesel: '', birthDate: '' as const, document: '' } }];
  return tidy({ ...s, parents, profiles: [...(s.profiles ?? []), profile] });
}
const turn = (m: ManualEntry, from: string, to: string): ManualEntry =>
  m.who === 'me' ? { ...m, who: 'parent', personId: from } : m.who === 'parent' && m.personId === to ? { ...m, who: 'me', personId: null } : m;
/** Zamiana ról: osoba `id` staje się wnioskodawcą, a dotychczasowa kimś z rodziny. Bez profilu zaczyna od pustych danych. */
export function switchTo(state: State, id: string): State {
  const s = withOwnId(state), me = s.applicant, p = s.parents.find((x) => x.id === id);
  if (id === me.id || !p) return s;
  const { payer, otherPayers, payerChange, applications, children, id: _, ...own } = s.profiles?.find((x) => x.id === id) ?? blankProfile(id);
  const parked: Profile = {
    id: me.id, address: me.address, phone: me.phone, account: me.account, marital: me.marital, spouseId: me.spouseId, payer: s.payer, ...(s.otherPayers ? { otherPayers: s.otherPayers } : {}),
    payerChange: s.payerChange, applications: s.applications, children: Object.fromEntries(s.children.map((c) => [c.id, link(c)])),
  };
  return tidy({
    ...s, applicant: { ...person(p), ...own }, payer, otherPayers: otherPayers ?? [], payerChange, applications,
    // Kolejność osób zostaje, żeby przełączenie tam i z powrotem niczego nie zmieniało.
    parents: s.parents.map((x) => (x.id === id ? person(me) : x)),
    children: s.children.map((c) => ({ ...c, ...(children[c.id] ?? linkFor(c, id, me.id, me.marital === 'married' && me.spouseId === id)) })),
    manual: s.manual.map((m) => turn(m, me.id, id)), profiles: (s.profiles ?? []).some((x) => x.id === id) ? s.profiles!.map((x) => (x.id === id ? parked : x)) : [...(s.profiles ?? []), parked],
  });
}
/** Dni z wniosków kogoś z rodziny jako wpisy: po jednym na ciąg dni w tym samym wierszu druku. */
export function asEntries(s: State, r: ApplicationRecord, personId: string): ManualEntry[] {
  const out: ManualEntry[] = [];
  for (const { day, row } of draftDays(r.draft, childBirth(s, r))) {
    const last = out.at(-1);
    if (!row) continue;
    if (last && last.row === row && eachDay({ from: last.period!.to, to: day, zla: '' }).length === 2) { last.period = { ...last.period!, to: day }; last.lastDay = day; continue; }
    out.push({ id: `${r.id}-${out.length}`, who: 'parent', personId, childId: r.draft.childId || null, label: '', year: Number(day.slice(0, 4)), days: zeroDays(), period: { from: day, to: day, zla: '' }, row, lastDay: day, atPreviousPayer: false });
  }
  return out;
}
/** Osoba zostaje w danych jako rodzic, a jej dni jako wpisy, więc limit się nie zmienia. */
export function removeProfile(s: State, id: string): State {
  const p = s.profiles?.find((x) => x.id === id);
  if (!p) return s;
  const days = p.applications.filter((r) => !r.replacedBy).flatMap((r) => asEntries(s, r, id));
  return tidy({ ...s, profiles: s.profiles!.filter((x) => x.id !== id), manual: [...s.manual, ...days.filter((d) => !s.manual.some((m) => m.id === d.id))] });
}
/** Aktywne wnioski innych osób z profilami. */
export const familyRecords = (s: State): { personId: string; record: ApplicationRecord }[] => (s.profiles ?? []).flatMap((p) => activeRecords({ ...s, applications: p.applications }).map((record) => ({ personId: p.id, record })));
