import { AGE } from './care';
import { ageOn, eachDay, formatPl, yearOf } from './dates';
import { EXTRA_KEYS, carriedExtra, extraNumber, extraPesel, extraText, isExtraDays, type ExtraPart } from './extra';
import { birthDateOf, digits } from './identifiers';
import { ROWS, activeRecords, careYear, parentUsed, previousPayerDays, samePayer, sumDays, zeroDays } from './ledger';

import { isConcurrent } from './payers';

export { careYear, previousPayerDays };
import { isSpouse, sameHuman } from './family';
import type { Child, Draft, FormAnswers, Identity, IsoDate, Period, RowDays, State, YesNo } from './types';

const upper = (s: string) => s.normalize('NFC').trim().replace(/\s+/g, ' ').toLocaleUpperCase('pl');
const boxDate = (d: string) => digits(formatPl(d));

export const childOf = (s: State, d: Draft): Child | undefined => s.children.find((c) => c.id === d.childId);

/** Oświadczenie podpisuje rodzic, więc podpowiadamy tylko to, co sam ostatnio zaznaczył. */
function lastHousehold(s: State, childId: string): YesNo | null {
  const said = s.children.find((c) => c.id === childId)?.lastHouseholdAnswer;
  return said ?? activeRecords(s).filter((r) => r.draft.childId === childId).sort((a, b) => a.draft.date.localeCompare(b.draft.date)).at(-1)?.draft.household ?? null;
}
export function newDraft(s: State, childId: string, today: IsoDate): Draft {
  const child = s.children.find((c) => c.id === childId), extra = carriedExtra(s, childId, yearOf(today));
  return {
    childId, periods: [], kind: child?.relative ? 'relative' : 'sick', date: today, household: lastHousehold(s, childId), householdDays: '', shared: null, payerChange: null, previousPayerDays: null,
    disability: child?.lastDisabilityAnswer ?? null, parentReceived: null, parentDays: null, notes: '', ...(extra ? { extra } : {}),
  };
}
export function reuse(s: State, recordId: string, today: IsoDate): Draft {
  const old = s.applications.find((r) => r.id === recordId)?.draft;
  const fresh = newDraft(s, old?.childId ?? '', today);
  return old ? { ...fresh, household: old.household, kind: old.kind } : fresh;
}

export function suggestedParentDays(s: State, d: Draft): RowDays {
  const parentId = secondId(s, childOf(s, d));
  return parentId ? parentUsed(s, careYear(d), parentId, { until: d.date }).rows : zeroDays();
}
function autoShared(s: State, d: Draft): YesNo | null {
  const child = childOf(s, d), birth = child && birthDateOf(child.identity);
  if (child?.relative) return child.sharedHousehold ? 'yes' : 'no';
  if (!child || !birth) return null;
  const older = d.periods.flatMap(eachDay).some((day) => ageOn(birth, day) >= AGE.sick);
  return older && child.sharedHousehold ? 'yes' : 'no';
}
/** Uzupełnia odpowiedzi wyliczane z danych (null = automatycznie). */
export function resolve(s: State, d: Draft): Draft {
  const child = childOf(s, d), year = careYear(d);
  const second = secondId(s, child), hasParent = second !== null && s.parents.some((p) => p.id === second);
  // Wcześniejszy wniosek z tego roku ma innego płatnika: nie wiadomo, czy był tam zasiłek, więc pytamy.
  const otherPayer = activeRecords(s).some((r) => careYear(r.draft) === year && !samePayer(r.payer, s.payer) && !isConcurrent(s, r.payer));
  const parentDays = d.parentDays ?? (hasParent ? suggestedParentDays(s, d) : zeroDays());
  return {
    ...d,
    shared: d.shared ?? autoShared(s, d),
    payerChange: d.payerChange ?? (s.payerChange?.year === year ? s.payerChange.answer : otherPayer ? null : 'unchanged'),
    previousPayerDays: d.previousPayerDays ?? previousPayerDays(s, year, d.date),
    parentDays,
    parentReceived: d.parentReceived ?? (hasParent ? (sumDays(parentDays) > 0 ? 'yes' : 'no') : null),
  };
}

/** Kto z listy rodziców odpowiada na pytanie o zasiłek: przy dziecku drugi rodzic, przy innej osobie małżonek. */
export function secondId(s: State, child: Child | undefined): string | null {
  if (!child) return null;
  if (child.relative) {
    const { marital, spouseId } = s.applicant;
    if (marital === 'married' && s.parents.some((p) => p.id === spouseId)) return spouseId;
    // Chory małżonek może już być w Danych jako drugi rodzic, choć nikt nie zaznaczył małżeństwa.
    return isSpouse(child) ? s.parents.find((p) => sameHuman(p, child))?.id ?? null : null;
  }
  return child.otherParentUnknown ? null : child.otherParentId;
}
/** `known`: dane małżonka są w Danych. `cared`: to nim opiekuje się wnioskodawca, więc imię i numery już są. */
export function spouseSection(s: State, child: Child): 'none' | 'isParent' | 'notParent' | 'unanswered' | 'known' | 'cared' {
  const { marital, spouseId } = s.applicant;
  if (isSpouse(child)) return secondId(s, child) ? 'known' : 'cared';
  if (marital === null) return 'unanswered';
  if (marital === 'single') return 'none';
  if (child.relative) return secondId(s, child) ? 'known' : 'notParent';
  return spouseId !== null && spouseId === child.otherParentId && !child.otherParentUnknown ? 'isParent' : 'notParent';
}

/** Tylko wtedy druk chce danych małżonka na stronie 4. */
export const spouseIsStranger = (s: State, child: Child | undefined): boolean =>
  child ? ['notParent', 'cared'].includes(spouseSection(s, child)) : s.applicant.marital === 'married' && s.applicant.spouseId === null;

const periodText = (p: Period) =>
  (p.to && p.to !== p.from ? `${formatPl(p.from)}–${formatPl(p.to)}` : formatPl(p.from)) + (p.zla.trim() ? ` (ZLA ${upper(p.zla)})` : '');

/** Miejscowość przy podpisie: wpisana albo z adresu. */
export const placeOf = (s: State, d: Draft): string => d.place ?? s.applicant.address.city;

export const printableDays = (n: number): boolean => Number.isInteger(n) && n > 0 && n <= 99;

export function buildAnswers(s: State, draft: Draft): FormAnswers {
  const d = resolve(s, draft), child = childOf(s, d);
  const text: Record<string, string> = {}, checks: string[] = [];
  const put = (key: string, value: string) => { if (value) text[key] = value; };
  const yesNo = (key: string, v: YesNo | null) => { if (v) checks.push(`${key}.${v}`); };
  const identity = (key: string, i: Identity) => {
    if (digits(i.pesel)) return put(`${key}.pesel`, digits(i.pesel));
    put(`${key}.birthDate`, boxDate(i.birthDate)); put(`${key}.document`, upper(i.document));
  };
  const rows = (key: string, days: RowDays) => {
    for (const r of ROWS) if (days[r]) {
      checks.push(`${key}.row.${r}`);
      if (printableDays(days[r])) put(`${key}.days.${r}`, String(days[r]));
    }
  };

  const { applicant: me, payer } = s, { address } = me;
  identity('me', me.identity);
  put('me.firstName', upper(me.firstName)); put('me.lastName', upper(me.lastName));
  for (const k of ['street', 'house', 'flat', 'postcode', 'city'] as const) put(`me.${k}`, upper(address[k]));
  if (upper(address.country) !== 'POLSKA') put('me.country', upper(address.country));
  put('me.phone', upper(me.phone));

  if (digits(payer.nip)) put('payer.nip', digits(payer.nip));
  else if (digits(payer.regon)) put('payer.regon', digits(payer.regon));
  else if (digits(payer.pesel)) put('payer.pesel', digits(payer.pesel));
  else put('payer.document', upper(payer.document));
  put('payer.name', upper(payer.name));
  // Zagraniczny numer bez liter byłby innym, nieistniejącym kontem.
  if (!/^\s*(?!pl)[a-z]/i.test(me.account)) put('account', digits(me.account));
  put('period', d.periods.map(periodText).filter(Boolean).join('; '));

  if (child) {
    identity('child', child.identity);
    put('child.firstName', upper(child.firstName)); put('child.lastName', upper(child.lastName)); put('child.relationship', upper(child.relationship));
  }
  if (!child?.relative) yesNo('child.disability', d.disability);
  yesNo('decl.household', d.household);
  if (d.household === 'yes') put('decl.household.days', upper(d.householdDays));
  yesNo('decl.shared', d.shared);
  if (d.payerChange) checks.push(`decl.payer.${d.payerChange}`);
  if (d.payerChange === 'yes' && d.previousPayerDays) rows('decl.payer', d.previousPayerDays);

  const second = secondId(s, child);
  if (child?.otherParentUnknown && !child.relative) checks.push('parent.unknown');
  else {
    const parent = s.parents.find((p) => p.id === second), at = child?.relative ? 'spouse' : 'parent';
    if (parent) {
      identity(at, parent.identity);
      put(`${at}.firstName`, upper(parent.firstName)); put(`${at}.lastName`, upper(parent.lastName));
      yesNo(`${at}.received`, d.parentReceived);
      if (d.parentReceived === 'yes' && d.parentDays) rows(at, d.parentDays);
    }
  }
  const cared = !!child && spouseSection(s, child) === 'cared';
  // Małżonek pod opieką to ta sama osoba, a jej numery są najpewniej tutaj.
  if (child && isSpouse(child)) { for (const k of ['pesel', 'birthDate', 'document']) delete text[`spouse.${k}`]; identity('spouse', child.identity); put('spouse.firstName', upper(child.firstName)); put('spouse.lastName', upper(child.lastName)); }
  if (s.applicant.marital === 'single' && !(child && isSpouse(child))) checks.push('spouse.none');
  if (d.extra) for (const key of EXTRA_KEYS) {
    const part = key.split('.')[0] as ExtraPart, value = extraText(d, key);
    if (part === 'spouse' && (!spouseIsStranger(s, child) || (cared && !/^spouse\.(received|days|row)\b/.test(key)))) continue;
    // Bez liczby krzyżyk przy wierszu nic nie znaczy.
    if (d.extra.checks.includes(key) && (!key.includes('.row.') || digits(extraText(d, key.replace('.row.', '.days.'))))) checks.push(key);
    if (isExtraDays(key)) { if (printableDays(extraNumber(value))) put(key, value.trim()); }
    else if (key.endsWith('.pesel')) put(key, digits(value));
    else if (extraPesel(d, part) && /\.(birthDate|document)$/.test(key)) continue;
    else put(key, key.endsWith('.birthDate') ? boxDate(value) : upper(value));
  }
  put('notes', upper(d.notes)); put('date', boxDate(d.date)); put('date.place', upper(placeOf(s, d)));
  return { text, checks };
}
