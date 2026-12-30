import type { State } from '../domain/types';

/** Doprowadza zapis dowolnej znanej wersji do bieżącej; null = to nie są nasze dane. */
export function migrate(raw: unknown): State | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return null;
  const s = raw as Partial<State>;
  if (s.version !== undefined && s.version !== 1) return null;
  if (!s.applicant || !s.payer || !Array.isArray(s.children) || !Array.isArray(s.parents)) return null;
  return {
    version: 1, applicant: s.applicant, payer: s.payer, parents: s.parents, children: s.children,
    applications: s.applications ?? [], manual: s.manual ?? [], payerChange: s.payerChange ?? null,
  };
}

function union<T extends { id: string }>(mine: T[], theirs: T[], newer: (a: T, b: T) => boolean): T[] {
  const extra = theirs.filter((t) => !mine.some((m) => m.id === t.id));
  return [...mine.map((m) => { const t = theirs.find((x) => x.id === m.id); return t && newer(t, m) ? t : m; }), ...extra];
}
/** Dołącza dane z pliku. Własne dane osobowe zostają, chyba że aplikacja jest pusta. */
export function merge(mine: State, theirs: State): State {
  const empty = !mine.applicant.lastName && !mine.applicant.identity.pesel;
  const keep = () => false;
  const applications = union(mine.applications, theirs.applications, (a, b) => a.createdAt > b.createdAt).map((r) => {
    // Informacja o zastąpieniu nie może zginąć, inaczej te same dni policzą się dwa razy.
    const by = r.replacedBy ?? [...mine.applications, ...theirs.applications].find((x) => x.id === r.id && x.replacedBy)?.replacedBy ?? null;
    return by === r.replacedBy ? r : { ...r, replacedBy: by };
  });
  return {
    version: 1, applicant: empty ? theirs.applicant : mine.applicant, payer: empty ? theirs.payer : mine.payer,
    parents: union(mine.parents, theirs.parents, keep), children: union(mine.children, theirs.children, keep),
    applications,
    manual: union(mine.manual, theirs.manual, keep), payerChange: mine.payerChange ?? theirs.payerChange,
  };
}
