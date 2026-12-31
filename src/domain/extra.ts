import { FIELDS } from '../pdf/fields';
import { digits } from './identifiers';
import { ROWS, activeRecords, relativesKnown } from './ledger';
import type { Draft, Extra, FieldKey, State, YesNo } from './types';

/** Części druku o ludziach, których aplikacja nie zna: małżonek spoza rodziców i inni krewni. */
export type ExtraPart = 'spouse' | 'rel1' | 'rel2';
export const EXTRA_PARTS: readonly ExtraPart[] = ['spouse', 'rel1', 'rel2'];
export const EXTRA_KEYS: readonly FieldKey[] = FIELDS.map((f) => f.key).filter((k) => /^(spouse|rel1|rel2)\./.test(k) && k !== 'spouse.none');
export const isExtraDays = (key: FieldKey) => EXTRA_KEYS.includes(key) && /\.days(\.|$)/.test(key);
const RELATIONS = ['rel2.caregiverRelation', 'rel2.caredRelation'];

const of = (d: Draft): Extra => d.extra ?? { text: {}, checks: [] };
export const extraText = (d: Draft, key: FieldKey): string => of(d).text[key] ?? '';
export const extraReceived = (d: Draft): YesNo | null => (['yes', 'no'] as const).find((v) => of(d).checks.includes(`spouse.received.${v}`)) ?? null;
const rowOf = (key: FieldKey) => /^(\w+)\.days\.([abc])$/.exec(key);

export function setExtraText(d: Draft, key: FieldKey, value: string): Draft {
  const e = of(d), text = { ...e.text }, row = rowOf(key);
  let checks = e.checks;
  if (value.trim()) text[key] = value; else delete text[key];
  if (row) {
    const box = `${row[1]}.row.${row[2]}`;
    checks = checks.filter((k) => k !== box);
    if (value.trim()) checks = [...checks, box];
  }
  return { ...d, extra: { text, checks } };
}
export function setExtraReceived(d: Draft, v: YesNo | null): Draft {
  let next = d;
  if (v !== 'yes') for (const r of ROWS) next = setExtraText(next, `spouse.days.${r}`, '');
  const e = of(next), checks = e.checks.filter((k) => !k.startsWith('spouse.received.'));
  return { ...next, extra: { text: e.text, checks: v ? [...checks, `spouse.received.${v}`] : checks } };
}
export function clearExtra(d: Draft, part: ExtraPart): Draft {
  const e = of(d), other = (k: string) => !k.startsWith(`${part}.`);
  return { ...d, extra: { text: Object.fromEntries(Object.entries(e.text).filter(([k]) => other(k))), checks: e.checks.filter(other) } };
}
export const extraStarted = (d: Draft, part: ExtraPart) => [...Object.keys(of(d).text), ...of(d).checks].some((k) => k.startsWith(`${part}.`));

/** Pierwsze puste pole, którego wymaga ta część druku; null = komplet. `named`: imię i numery są skądinąd. */
export function firstMissing(d: Draft, part: ExtraPart, named = false): FieldKey | null {
  const has = (k: string) => extraText(d, `${part}.${k}`).trim() !== '', key = (k: string) => `${part}.${k}`;
  if (!named) {
    if (!has('firstName')) return key('firstName');
    if (!has('lastName')) return key('lastName');
    if (!has('pesel') && !(has('birthDate') && has('document'))) return key('pesel');
  }
  if (part === 'spouse' && !extraReceived(d)) return key('received.yes');
  if (part === 'rel1') return has('days') ? null : key('days');
  if ((part === 'rel2' || extraReceived(d) === 'yes') && !ROWS.some((r) => has(`days.${r}`))) return key('days.a');
  return part === 'rel2' ? RELATIONS.find((k) => !extraText(d, k).trim()) ?? null : null;
}
/** Z poprzedniego wniosku na to dziecko: kim są te osoby, nigdy dni ani TAK/NIE. */
export function carriedExtra(s: State, childId: string, year: number): Extra | undefined {
  const last = activeRecords(s).filter((r) => r.draft.childId === childId).sort((a, b) => a.createdAt.localeCompare(b.createdAt)).at(-1);
  // Krewny, który w tym roku nic nie brał, nie może trafić na druk przez zapomnienie.
  return identityOnly(last?.draft.extra, relativesKnown(s, year));
}
export function identityOnly(e: Extra | undefined, relatives: boolean): Extra | undefined {
  const text = Object.fromEntries(Object.entries(e?.text ?? {}).filter(([k]) => (k.startsWith('spouse.') || relatives) && !isExtraDays(k)));
  return Object.keys(text).length ? { text, checks: [] } : undefined;
}
export const extraNumber = (value: string): number => (/^\d+$/.test(value.trim()) ? Number(value) : NaN);
export const extraPesel = (d: Draft, part: ExtraPart) => digits(extraText(d, `${part}.pesel`));
