import { matchCities } from '../../lookup/cities';
import { combo } from '../combo';
import { hintsOn } from '../consent';
import { typo } from '../../i18n/typo';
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
const SUGGESTED = { label: tr('Cofnij moją zmianę') };
export const ROW_LABEL: Record<Row, string> = { a: tr('Na dzieci do 14 lat'), b: tr('Na dziecko od 14 lat albo inną chorą osobę'), c: tr('Na dziecko z orzeczeniem') };
/** Młodsze dziecko z orzeczeniem druk liczy razem z pozostałymi dziećmi, w pierwszym wierszu. */
export const ROW_HINT: Partial<Record<Row, string>> = { c: tr('Chore od 14 do 18 lat, zdrowe od 8 do 18 lat. Młodsze wpisz w pierwszym polu.') };
/** Jedno pytanie nad trzema polami, bo zwykle pasuje tylko jedno z nich. */
export const daysGroup = (question: string, ...fields: HTMLElement[]) => h('fieldset', { className: 'question days' }, h('legend', {}, question), h('small', {}, tr('Wypełnij tylko te pola, które pasują.')), h('div', { className: 'grid' }, ...fields));

export function daysInputs(value: RowDays, commit: (d: RowDays) => void, question: string, key?: string): HTMLElement {
  const days = { ...value };
  return daysGroup(question, ...(['a', 'b', 'c'] as Row[]).map((r) =>
    numberField(ROW_LABEL[r], printableDays(days[r]) ? String(days[r]) : '', [2], (v) => { days[r] = Number(v); commit({ ...days }); }, { judge: judgeDays(r), hint: ROW_HINT[r], key: key && `${key}.days.${r}` })));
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

export const disabilityView: FieldView = (c) => [choice(tr('Czy dziecko ma orzeczenie o znacznym stopniu niepełnosprawności albo orzeczenie o niepełnosprawności ze wskazaniem stałej lub długotrwałej opieki?'), YES_NO, draftOf(c).disability, (v) => c.app.setDraft({ disability: v }), h('small', {}, tr('Jeśli dziecko nie ma orzeczenia, zaznacz „Nie”. Wskazanie znajdziesz w treści orzeczenia.')), 'child.disability', { act: () => c.app.setDraft({ disability: null }) }).el];

/** To samo pytanie jest tytułem w kreatorze i pytaniem w okienku na druku. */
export const HOME_CHILD = tr('Czy w dniach opieki może się zająć dzieckiem ktoś, kto z Tobą mieszka?'), HOME_KIN = tr('Czy w dniach opieki może się zająć tą osobą ktoś, kto z Tobą mieszka?');
export const householdView: FieldView = (c) => {
  const days = textField(draftOf(c).kind === 'relative' ? tr('W które dni domownik może się zająć tą osobą?') : tr('W które dni domownik może się zająć dzieckiem?'), draftOf(c).householdDays, (v) => c.app.setDraft({ householdDays: v }), { hint: tr('Np. 09.01.2027'), wide: true, key: 'decl.household.days' });
  c.live(() => { days.hidden = draftOf(c).household !== 'yes'; });
  return [choice(draftOf(c).kind === 'relative' ? HOME_KIN : HOME_CHILD, YES_NO, draftOf(c).household, (v) => c.app.setDraft({ household: v }),
    h('details', {}, h('summary', {}, tr('Kiedy zaznaczyć „Nie”, choć ktoś jest w domu?')), h('p', {}, tr('Gdy ta osoba jest chora, całkowicie niezdolna do pracy, niesprawna ze względu na wiek, odpoczywa po nocnej zmianie, prowadzi działalność albo odmawia opieki, do której prawo jej nie zobowiązuje.'))), 'decl.household', { act: () => c.app.setDraft({ household: null }) }).el, days];
};
export const sharedView: FieldView = (c) => {
  const why = h('small', {}), kin = draftOf(c).kind === 'relative', q = choice(kin ? tr('Czy mieszkasz we wspólnym gospodarstwie z osobą, którą się opiekujesz?') : tr('Czy mieszkasz we wspólnym gospodarstwie z dzieckiem powyżej 14 lat, na które składasz wniosek?'), YES_NO, null, (v) => c.app.setDraft({ shared: v }), why, 'decl.shared', { ...SUGGESTED, given: () => draftOf(c).shared !== null, act: () => c.app.setDraft({ shared: null }) });
  c.live(() => {
    const { s, d } = resolved(c), child = childOf(s, d), birth = child ? birthDateOf(child.identity) : null, older = !!birth && d.periods.flatMap(eachDay).some((x) => ageOn(birth, x) >= AGE.sick);
    q.set(d.shared);
    why.textContent = kin ? tr('Zaznaczyliśmy to, co jest w danych tej osoby. Jeśli w czasie opieki jest inaczej, zmień odpowiedź.') : !birth ? tr('Odpowiedź wyliczymy, gdy podasz poprawny PESEL albo datę urodzenia dziecka. Dla dziecka do 14 lat zaznacza się NIE.') : older ? tr('Zaznaczyliśmy to, co jest w danych dziecka. Jeśli w czasie opieki jest inaczej, zmień odpowiedź.') : tr('Dziecko nie ma jeszcze 14 lat, więc to pytanie go nie dotyczy i zaznaczamy NIE.');
  });
  return [q.el];
};
export const askPayer = (y: number) => tr`Czy w ${y} r. zmienił się Twój pracodawca?`;
export const payerChangeView: FieldView = (c) => {
  const days = h('div'), about = h('small', {});
  const q = choice(askPayer(careYear(draftOf(c))), [['unchanged', tr('Nie')], ['no', tr('Tak, ale u poprzedniego nie było zasiłku opiekuńczego')], ['yes', tr('Tak, u poprzedniego był zasiłek opiekuńczy')]], null, (v) => c.app.setDraft({ payerChange: v, previousPayerDays: null }),
    about, 'decl.payer', { ...SUGGESTED, given: () => draftOf(c).payerChange !== null, act: () => c.app.setDraft({ payerChange: null, previousPayerDays: null }) });
  q.el.classList.add('tall');
  c.live(() => {
    const { d } = resolved(c), own = draftOf(c).previousPayerDays;
    q.el.querySelector('legend')!.textContent = askPayer(careYear(d));
    about.textContent = typo(d.payerChange === 'no' ? tr('Na druku zaznaczymy NIE, bo druk pyta tu o zasiłek u poprzedniego pracodawcy, a nie o samą zmianę.') : draftOf(c).payerChange === null ? tr('Na razie zaznaczyliśmy odpowiedź za Ciebie. Jeśli było inaczej, zmień odpowiedź.') : '');
    q.set(d.payerChange);
    toggleDays(days, d.payerChange === 'yes', () => daysInputs(d.previousPayerDays ?? zeroDays(), (v) => c.app.setDraft({ previousPayerDays: v }), tr('Ile dni zasiłku opiekuńczego było u poprzedniego pracodawcy?'), 'decl.payer'), JSON.stringify(own === null ? d.previousPayerDays : 'własne'));
  });
  return [q.el, days];
};
/** Zasiłek osoby, której dni znamy z historii: drugiego rodzica, a przy innej osobie pod opieką małżonka. */
function careOf(c: FieldContext, at: 'parent' | 'spouse', question: (year: number, name: string) => string, howMany: string, now: () => Person | undefined, absent: () => string): HTMLElement[] {
  const days = h('div'), none = h('p', { className: 'muted' }), about = h('small', {});
  const q = choice(question(careYear(draftOf(c)), ''), YES_NO, null, (v) => c.app.setDraft({ parentReceived: v, parentDays: v === 'no' ? zeroDays() : null }), about, `${at}.received`, { ...SUGGESTED, given: () => draftOf(c).parentReceived !== null, act: () => c.app.setDraft({ parentReceived: null, parentDays: null }) });
  c.live(() => {
    const { d } = resolved(c), p = now(), own = draftOf(c).parentDays;
    q.el.hidden = !p; none.hidden = !!p; none.textContent = p ? '' : absent();
    if (p) q.el.querySelector('legend')!.textContent = question(careYear(d), p.firstName ? ` (${p.firstName})` : '');
    q.set(d.parentReceived);
    about.textContent = typo(draftOf(c).parentReceived !== null ? '' : d.parentReceived === 'no' ? tr('Zaznaczyliśmy „Nie”, bo w „Dniach opieki” nie ma dni tej osoby. Jeśli było inaczej, zmień odpowiedź.') : tr('Zaznaczyliśmy „Tak” na podstawie „Dni opieki”. Jeśli było inaczej, zmień odpowiedź.'));
    toggleDays(days, !!p && d.parentReceived === 'yes', () => daysInputs(d.parentDays ?? zeroDays(), (v) => c.app.setDraft({ parentReceived: 'yes', parentDays: v }), howMany, at), JSON.stringify(own === null ? d.parentDays : 'własne'));
  });
  return [q.el, days, none];
}
export const parentCareView: FieldView = (c) => careOf(c, 'parent', (year, name) => tr`Czy w ${year} r. drugi rodzic${name} dostał zasiłek opiekuńczy?`, tr('Ile dni zasiłku dostał drugi rodzic?'), () => parentNow(c),
  () => (childOf(state(c), draftOf(c))?.otherParentUnknown ? tr('Drugi rodzic jest nieznany, więc druk nie pyta o jego zasiłek.') : tr('To pytanie dotyczy drugiego rodzica. Najpierw podaj, kto nim jest.')));
export const spouseCare = (c: FieldContext): HTMLElement[] => careOf(c, 'spouse', (year, name) => tr`Czy w ${year} r. małżonek${name} dostał zasiłek opiekuńczy?`, tr('Ile dni zasiłku dostał małżonek?'), () => { const s = state(c), id = secondId(s, childOf(s, draftOf(c)) ?? RELATIVE); return s.parents.find((p) => p.id === id); }, () => '');
/** Zanim powstanie osoba pod opieką, małżonek z Danych i tak trafi na druk. */
export const RELATIVE = { relative: true, relationship: '' } as Child;
export const notesView: FieldView = (c) => [areaField(tr('Uwagi na druku'), draftOf(c).notes, (v) => c.app.setDraft({ notes: v }))];
export const dateView: FieldView = (c) => {
  const day = textField(tr('Data wniosku'), draftOf(c).date, (v) => c.app.setDraft({ date: v }), { type: 'date', key: 'date', hint: tr('Dzień podpisania') });
  const place = textField(tr('Miejsce podpisania'), placeOf(state(c), draftOf(c)), (v) => c.app.setDraft({ place: v }), { key: 'date.place', hint: tr('Miejscowość z Twojego adresu. Pojawi się obok podpisu, możesz ją zmienić albo usunąć.') }), input = place.querySelector('input')!;
  c.live(() => { if (!day.contains(document.activeElement)) setDate(day, draftOf(c).date); if (document.activeElement !== input) input.value = placeOf(state(c), draftOf(c)); });
  const towns = combo(place, (v) => { input.value = v; c.app.setDraft({ place: v }); });
  input.addEventListener('input', () => (hintsOn() ? towns.show(matchCities(input.value)) : towns.hide()));
  return [day, place];
};
