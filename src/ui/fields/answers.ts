import { tr } from '../../i18n';
import { careYear, childOf, placeOf, printableDays, resolve, secondId } from '../../domain/answers';
import { AGE } from '../../domain/care';
import { ageOn, eachDay } from '../../domain/dates';
import { birthDateOf } from '../../domain/identifiers';
import { zeroDays } from '../../domain/ledger';
import type { Child, Draft, Person, Row, RowDays, State, YesNo } from '../../domain/types';
import { effective, workState } from '../session';
import { areaField, choice, h, numberField, setDate, textField } from '../dom';
import { judgeDays } from '../judge';
import { draftOf, parentNow, state, type FieldContext, type FieldView } from './context';

export const YES_NO: [YesNo, string][] = [['yes', tr('Tak')], ['no', tr('Nie')]];
/** Te odpowiedzi wyliczamy z danych, więc cofnięcie wraca do wyliczonej. */
const SUGGESTED = { label: tr('Przywróć podpowiedź') };
const ROW_LABEL: Record<Row, string> = { a: tr('na dzieci do 14 lat'), b: tr('na dziecko od 14 lat lub inną chorą osobę'), c: tr('na dziecko z orzeczeniem (wiersz trzeci druku)') };

export function daysInputs(value: RowDays, commit: (d: RowDays) => void, whose: string, key?: string): HTMLElement {
  const days = { ...value };
  return h('div', { className: 'grid' }, ...(['a', 'b', 'c'] as Row[]).map((r) =>
    numberField(tr`${whose}: dni ${ROW_LABEL[r]}`, printableDays(days[r]) ? String(days[r]) : '', [2], (v) => { days[r] = Number(v); commit({ ...days }); }, { judge: judgeDays(r), key: key && `${key}.days.${r}` })));
}
/** Szkic z odpowiedziami wyliczonymi z danych, dokładnie jak na druku. */
export function resolved(c: FieldContext): { s: State; d: Draft } {
  const ses = c.app.session!, s = workState(c.app.store.get(), ses);
  return { s, d: resolve(s, effective(ses)) };
}
/** Pola dni pokazują się przy TAK. Nie przebudowujemy ich, gdy ktoś w nich pisze. */
function toggleDays(box: HTMLElement, on: boolean, make: () => HTMLElement, version: string) {
  if (!on) { box.replaceChildren(); delete box.dataset.v; return; }
  if (box.dataset.v !== version && !(box.dataset.v !== undefined && box.contains(document.activeElement))) box.replaceChildren(make());
  box.dataset.v = version;
}

export const disabilityView: FieldView = (c) => [choice(tr('Czy dziecko ma orzeczenie o znacznym stopniu niepełnosprawności albo orzeczenie ze wskazaniem stałej opieki?'), YES_NO, draftOf(c).disability, (v) => c.app.setDraft({ disability: v }), null, 'child.disability', { act: () => c.app.setDraft({ disability: null }) }).el];

export const householdView: FieldView = (c) => {
  const days = textField(draftOf(c).kind === 'relative' ? tr('W które dni domownik może się zająć tą osobą?') : tr('W które dni domownik może się zająć dzieckiem?'), draftOf(c).householdDays, (v) => c.app.setDraft({ householdDays: v }), { hint: tr('Np. 09.01.2027'), wide: true, key: 'decl.household.days' });
  c.live(() => { days.hidden = draftOf(c).household !== 'yes'; });
  return [choice(tr('Czy jest domownik, który może zapewnić opiekę?'), YES_NO, draftOf(c).household, (v) => c.app.setDraft({ household: v }),
    h('details', {}, h('summary', {}, tr('Kto się nie liczy jako domownik?')), h('p', {}, tr('Osoba chora, całkowicie niezdolna do pracy, niesprawna ze względu na wiek, odpoczywająca po nocnej zmianie, prowadząca działalność albo niezobowiązana prawnie do opieki, która jej odmawia. Wtedy zaznacz Nie.'))), 'decl.household', { act: () => c.app.setDraft({ household: null }) }).el, days];
};
export const sharedView: FieldView = (c) => {
  const why = h('small', {}), kin = draftOf(c).kind === 'relative', q = choice(kin ? tr('Czy mieszkasz we wspólnym gospodarstwie z osobą, którą się opiekujesz?') : tr('Czy mieszkasz we wspólnym gospodarstwie z dzieckiem powyżej 14 lat, na które składasz wniosek?'), YES_NO, null, (v) => c.app.setDraft({ shared: v }), why, 'decl.shared', { ...SUGGESTED, given: () => draftOf(c).shared !== null, act: () => c.app.setDraft({ shared: null }) });
  c.live(() => {
    const { s, d } = resolved(c), child = childOf(s, d), birth = child ? birthDateOf(child.identity) : null, older = !!birth && d.periods.flatMap(eachDay).some((x) => ageOn(birth, x) >= AGE.sick);
    q.set(d.shared);
    why.textContent = kin ? tr('Odpowiedź bierzemy z danych tej osoby.') : !birth ? tr('Odpowiedź wyliczymy, gdy podasz poprawny PESEL albo datę urodzenia dziecka. Dla dziecka do 14 lat zaznacza się NIE.') : older ? tr('Dziecko ma co najmniej 14 lat, więc odpowiedź bierzemy z jego danych.') : tr('Dziecko nie ma 14 lat, więc pytanie go nie dotyczy i zaznaczamy NIE.');
  });
  return [q.el];
};
export const payerChangeView: FieldView = (c) => {
  const days = h('div');
  const ask = (y: number) => tr`Czy w ${y} r. była zmiana pracodawcy (płatnika składek)?`, q = choice(ask(careYear(draftOf(c))), [['unchanged', tr('Nie było')], ['no', tr('Była, bez zasiłku')], ['yes', tr('Była, z zasiłkiem')]], null, (v) => c.app.setDraft({ payerChange: v, previousPayerDays: null }),
    h('small', {}, tr('NIE na druku znaczy: pracodawca się zmienił, ale u poprzedniego nie było zasiłku.')), 'decl.payer', { ...SUGGESTED, given: () => draftOf(c).payerChange !== null, act: () => c.app.setDraft({ payerChange: null, previousPayerDays: null }) });
  c.live(() => {
    const { d } = resolved(c), own = draftOf(c).previousPayerDays;
    q.el.querySelector('legend')!.textContent = ask(careYear(d));
    q.set(d.payerChange);
    toggleDays(days, d.payerChange === 'yes', () => daysInputs(d.previousPayerDays ?? zeroDays(), (v) => c.app.setDraft({ previousPayerDays: v }), tr('Poprzedni pracodawca'), 'decl.payer'), JSON.stringify(own === null ? d.previousPayerDays : 'własne'));
  });
  return [q.el, days];
};
/** Zasiłek osoby, której dni znamy z historii: drugiego rodzica, a przy innej osobie pod opieką małżonka. */
function careOf(c: FieldContext, at: 'parent' | 'spouse', question: (year: number, name: string) => string, whose: string, now: () => Person | undefined, absent: () => string): HTMLElement[] {
  const days = h('div'), none = h('p', { className: 'muted' });
  const q = choice(question(careYear(draftOf(c)), ''), YES_NO, null, (v) => c.app.setDraft({ parentReceived: v, parentDays: v === 'no' ? zeroDays() : null }), null, `${at}.received`, { ...SUGGESTED, given: () => draftOf(c).parentReceived !== null, act: () => c.app.setDraft({ parentReceived: null, parentDays: null }) });
  c.live(() => {
    const { d } = resolved(c), p = now(), own = draftOf(c).parentDays;
    q.el.hidden = !p; none.hidden = !!p; none.textContent = p ? '' : absent();
    if (p) q.el.querySelector('legend')!.textContent = question(careYear(d), p.firstName ? ` (${p.firstName})` : '');
    q.set(d.parentReceived);
    toggleDays(days, !!p && d.parentReceived === 'yes', () => daysInputs(d.parentDays ?? zeroDays(), (v) => c.app.setDraft({ parentReceived: 'yes', parentDays: v }), whose, at), JSON.stringify(own === null ? d.parentDays : 'własne'));
  });
  return [q.el, days, none];
}
export const parentCareView: FieldView = (c) => careOf(c, 'parent', (year, name) => tr`Czy w ${year} r. zasiłek opiekuńczy był wypłacony drugiemu rodzicowi${name}?`, tr('Drugi rodzic'), () => parentNow(c),
  () => (childOf(state(c), draftOf(c))?.otherParentUnknown ? tr('Drugi rodzic jest nieznany, więc druk nie pyta o jego zasiłek.') : tr('To pytanie dotyczy drugiego rodzica. Najpierw podaj, kto nim jest.')));
export const spouseCare = (c: FieldContext): HTMLElement[] => careOf(c, 'spouse', (year, name) => tr`Czy w ${year} r. zasiłek opiekuńczy był wypłacony małżonkowi${name}?`, tr('Małżonek'), () => { const s = state(c), id = secondId(s, childOf(s, draftOf(c)) ?? RELATIVE); return s.parents.find((p) => p.id === id); }, () => '');
/** Zanim powstanie osoba pod opieką, małżonek z Danych i tak trafi na druk. */
export const RELATIVE = { relative: true, relationship: '' } as Child;
export const notesView: FieldView = (c) => [areaField(tr('Uwagi na druku'), draftOf(c).notes, (v) => c.app.setDraft({ notes: v }))];
export const dateView: FieldView = (c) => {
  const day = textField(tr('Data wniosku'), draftOf(c).date, (v) => c.app.setDraft({ date: v }), { type: 'date', key: 'date', hint: tr('Dzień podpisania') });
  const place = textField(tr('Miejsce podpisania'), placeOf(state(c), draftOf(c)), (v) => c.app.setDraft({ place: v }), { key: 'date.place', hint: tr('Pojawi się obok podpisu. Bierzemy je z adresu, możesz je zmienić albo wyczyścić.') }), input = place.querySelector('input')!;
  c.live(() => { if (!day.contains(document.activeElement)) setDate(day, draftOf(c).date); if (document.activeElement !== input) input.value = placeOf(state(c), draftOf(c)); });
  return [day, place];
};
