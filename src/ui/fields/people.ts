import { tr } from '../../i18n';
import { typo } from '../../i18n/typo';
import { withoutUnknownSpouse } from '../../domain/family';
import type { Who } from '../../domain/identifiers';
import type { Applicant, Child, Identity, Person } from '../../domain/types';
import { choice, h, numberField, selectField, textField } from '../dom';
import { newId, type App } from '../app';
import { judgeAccount, judgePerson } from '../judge';
import { blankIdentity, childNow, editChild, draftOf, editPerson, parentNow, state, twinOf, type FieldContext, type FieldView } from './context';

const isRelative = (c: FieldContext) => (c.data ? !!childNow(c)?.relative : draftOf(c).kind === 'relative');
type Kind = 'pesel' | 'document';
/** Najpierw wybór, który steruje polami. Zmiana wyboru czyści odrzuconą odpowiedź. */
export function identityFields(c: FieldContext, prefix: Who, i: Identity, commit: (i: Identity) => void, selfId: () => string | null = () => null): HTMLElement {
  const mine = prefix === 'me';
  let now = i, kind: Kind = !i.pesel && (i.birthDate || i.document) ? 'document' : 'pesel';
  const box = h('div', { className: 'grid' }), put = (o: Partial<Identity>) => { now = { ...now, ...o }; commit(now); };
  const draw = () => box.replaceChildren(...(kind === 'pesel'
    ? [numberField('PESEL', now.pesel, [11], (v) => put({ pesel: v }), { key: `${prefix}.pesel`, judge: judgePerson(prefix === 'child' && isRelative(c) ? 'relative' : prefix, twinOf(c, prefix, selfId)) })]
    : [textField(tr('Data urodzenia'), now.birthDate, (v) => put({ birthDate: v }), { type: 'date', key: `${prefix}.birthDate` }), textField(tr('Rodzaj, seria i numer dokumentu'), now.document, (v) => put({ document: v }), { key: `${prefix}.document` })]));
  draw();
  const pick = choice<Kind>(tr('Numer PESEL'), [['pesel', mine ? tr('Mam') : tr('Ma')], ['document', mine ? tr('Nie mam') : tr('Nie ma')]], kind, (v) => { kind = v; put(v === 'pesel' ? { birthDate: '', document: '' } : { pesel: '' }); draw(); });
  return h('div', { className: 'wide identity' }, pick.el, box);
}
export const personFields = (c: FieldContext, prefix: 'me' | 'child' | 'parent', p: Person, edit: (o: Partial<Person>) => void, selfId: () => string | null = () => p.id): HTMLElement[] => [
  textField(tr('Imię'), p.firstName, (v) => edit({ firstName: v }), { key: `${prefix}.firstName` }), textField(tr('Nazwisko'), p.lastName, (v) => edit({ lastName: v }), { key: `${prefix}.lastName` }),
  identityFields(c, prefix, p.identity, (identity) => edit({ identity }), selfId)];

export const meView: FieldView = (c) => {
  const { app } = c;
  const edit = (o: Partial<Applicant>) => app.save((s) => ({ ...s, applicant: { ...s.applicant, ...o } }));
  return [h('div', { className: 'grid' }, ...personFields(c, 'me', app.store.get().applicant, edit, () => 'me'))];
};
export const accountView: FieldView = ({ app }) => [
  numberField(tr('Numer konta'), app.store.get().applicant.account, [2, 4, 4, 4, 4, 4, 4], (v) => app.save((s) => ({ ...s, applicant: { ...s.applicant, account: v } })), { judge: judgeAccount, refuse: (raw) => (/^\s*(?!pl)[a-z]{2}\s*\d/i.test(raw) ? tr('Druk mieści tylko polski numer konta (26 cyfr), więc zagraniczny nie został wpisany. Ustal z pracodawcą, jak go podać.') : null), hint: tr('Nieobowiązkowe. Bez konta zasiłek z ZUS przychodzi przekazem pocztowym.'), wide: true, key: 'account' })];

const RELATIONS = ['syn', 'córka', 'pasierb', 'pasierbica', 'dziecko w rodzinie zastępczej'];
const OTHER = 'Inne, wpiszę';
/** Dla kogoś spoza listy obowiązują inne zasady (art. 32 ustawy zasiłkowej), więc mówimy, czego licznik nie policzy. */
function relationshipField(value: string, commit: (v: string) => void): HTMLElement {
  const listed = RELATIONS.find((r) => r === value.trim().toLocaleLowerCase('pl')), own = h('div', { className: 'stack', hidden: !value.trim() || !!listed },
    textField(tr('Wpisz stopień pokrewieństwa'), listed ? '' : value, (v) => commit(v)),
    h('p', { className: 'muted' }, tr('Wnuk, wnuczka czy rodzeństwo to dla ZUS zwykle „inny członek rodziny”: do 14 dni w roku i tylko przy wspólnym gospodarstwie. Zrób wtedy wniosek przez „Ktoś inny z rodziny”. Tu wpisz tylko dziecko, które wychowujesz i utrzymujesz.')));
  const q = choice(tr('Stopień pokrewieństwa'), [...RELATIONS, OTHER].map((r) => [r, tr(r)] as [string, string]), listed ?? (value.trim() ? OTHER : null), (v) => {
    own.hidden = v !== OTHER; commit(v === OTHER ? own.querySelector('input')!.value : v);
    if (v === OTHER) own.querySelector('input')!.focus();
  }, h('small', {}, tr('Kim jest dla Ciebie. Dziecko przysposobione to też syn albo córka.')), 'child.relationship', { act: () => { own.hidden = true; own.querySelector('input')!.value = ''; commit(''); } });
  return h('div', { className: 'wide stack' }, q.el, own);
}
/** Kto według ustawy jest „innym członkiem rodziny”. Na druk trafia dokładnie to słowo. */
const KIN = ['żona', 'mąż', 'matka', 'ojciec', 'teściowa', 'teść', 'babcia', 'dziadek', 'siostra', 'brat', 'wnuczka', 'wnuk', 'córka', 'syn', 'macocha', 'ojczym', 'rodzic dziecka'];
const kinLabel = (r: string) => (r === 'córka' ? tr('dorosła córka') : r === 'syn' ? tr('dorosły syn') : r === 'rodzic dziecka' ? tr('drugi rodzic mojego dziecka') : tr(r));
/** Czego druk nie mówi wprost i co wtedy robimy. */
const kinNote = (r: string) => (['córka', 'syn'].includes(r) ? tr('Dorosłe dziecko to dla ZUS „inny członek rodziny”, więc pytania o orzeczenie i drugiego rodzica zostawiamy puste. Druk nie mówi o tym wprost.')
  : ['wnuczka', 'wnuk'].includes(r) ? tr('Wnuk to dla ZUS „inny członek rodziny”, więc pytania o orzeczenie i drugiego rodzica zostawiamy puste. Jeśli wychowujesz i utrzymujesz wnuka, dodaj go jako dziecko.') : '');
function kinField(value: string, commit: (v: string) => void): HTMLElement {
  const now = value.trim().toLocaleLowerCase('pl'), note = h('p', { className: 'muted' }, kinNote(now)), show = (v: string) => { note.replaceChildren(typo(kinNote(v))); note.hidden = !note.textContent; };
  show(now);
  // Wpis spoza listy, np. z kopii danych, zostaje do wyboru bez zmian.
  const box = selectField(tr('Kim jest dla Ciebie?'), now, [['', tr('wybierz')], ...KIN.map((r) => [r, kinLabel(r)] as [string, string]), ...(now && !KIN.includes(now) ? [[now, now] as [string, string]] : [])], (v) => { commit(v); show(v); });
  box.dataset.key = 'child.relationship';
  return h('div', { className: 'wide stack' }, box, note);
}
export function childFields(ctx: FieldContext, c: Child, edit: (o: Partial<Child>) => void): HTMLElement[] {
  const together = (label: string, hint?: string) => h('label', { className: 'option wide' }, h('input', { type: 'checkbox', checked: c.sharedHousehold, onchange: (e: Event) => edit({ sharedHousehold: (e.target as HTMLInputElement).checked }) }), h('span', {}, label, hint ? h('small', {}, hint) : null));
  if (c.relative) return [h('div', { className: 'grid' }, kinField(c.relationship, (relationship) => { edit({ relationship }); if (['żona', 'mąż'].includes(relationship)) marriedNow(ctx); }), ...personFields(ctx, 'child', c, edit), together(tr('Mieszka ze mną w czasie opieki'), tr('Bez tego zasiłek na tę osobę nie przysługuje.')))];
  const step = h('p', { className: 'muted' }, tr('Składasz wniosek jako ojczym lub macocha? W części o drugim rodzicu wpisz swojego małżonka, czyli mamę lub tatę dziecka. Na drugiego biologicznego rodzica druk nie ma miejsca: jeśli brał w tym roku zasiłek, napisz to w uwagach i zapytaj kadry.'));
  const see = (v: string) => { step.hidden = !['pasierb', 'pasierbica'].includes(v.trim().toLocaleLowerCase('pl')); };
  see(c.relationship);
  return [h('div', { className: 'grid' }, ...personFields(ctx, 'child', c, edit),
    relationshipField(c.relationship, (relationship) => { edit({ relationship }); see(relationship); }), h('div', { className: 'wide' }, step), together(tr('Mieszka ze mną we wspólnym gospodarstwie')))];
}
/** Kto opiekuje się małżonkiem, ten jest w małżeństwie. Wcześniejszej odpowiedzi „tak” nie ruszamy. */
function marriedNow({ app }: FieldContext) {
  if (app.store.get().applicant.marital !== 'married') app.save((s) => ({ ...s, applicant: { ...s.applicant, marital: 'married', spouseId: null } }));
}
export const childView: FieldView = (c) => {
  const blank: Child = { id: '', firstName: '', lastName: !c.data && draftOf(c).kind === 'relative' ? '' : state(c).applicant.lastName, identity: blankIdentity(), relationship: '', sharedHousehold: true, otherParentId: null, otherParentUnknown: false, lastDisabilityAnswer: null, ...(!c.data && draftOf(c).kind === 'relative' ? { relative: true as const } : {}) };
  return childFields(c, childNow(c) ?? blank, (o) => editChild(c, o));
};
/** Małżonek, który miał być tym rodzicem, nie może nim być, skoro rodzic jest nieznany. */
export function dropSpouse(app: App) {
  if (withoutUnknownSpouse(app.store.get()) === app.store.get()) return;
  app.save(withoutUnknownSpouse); app.notify(tr('Drugi rodzic jest nieznany, więc w pytaniu o małżonka zaznaczyliśmy „ktoś inny niż rodzic dziecka”.'));
}
/** Kto jest drugim rodzicem tego dziecka. Wpisana osoba zostaje w Danych i można ją wybrać przy kolejnym dziecku. */
export const parentView: FieldView = (c) => {
  const box = h('div', { className: 'stack' });
  let adding = false;
  const draw = () => {
    const s = state(c), child = childNow(c), known = s.parents.filter((p) => p.firstName || p.lastName || p.id === child?.otherParentId), one = parentNow(c) ?? (!child && s.parents.length === 1 ? s.parents[0] : undefined); // nowe dziecko dostanie jedynego znanego rodzica
    const value = child?.otherParentUnknown ? 'unknown' : adding ? 'new' : one?.id ?? (known.length ? null : 'new');
    const options: [string, string][] = [...known.map((p) => [p.id, p.firstName || tr('osoba bez imienia')] as [string, string]), ['new', known.length ? tr('Inna osoba') : tr('Podam dane')], ['unknown', tr('Nieznany')]];
    const pick = choice(tr('Drugi rodzic dziecka'), options, value, (v) => {
      adding = v === 'new';
      editChild(c, v === 'unknown' ? { otherParentUnknown: true, otherParentId: null } : { otherParentUnknown: false, otherParentId: v === 'new' ? null : v });
      if (v === 'unknown') dropSpouse(c.app);
      draw(); box.querySelector<HTMLInputElement>('input:checked')?.focus();
    }, h('small', {}, tr('Druk pyta o niego także wtedy, gdy nie mieszkacie razem. „Nieznany” wybierz tylko wtedy, gdy to prawda.')), 'parent.unknown');
    const empty: Person = { id: '', firstName: '', lastName: '', identity: blankIdentity() };
    let id = value === 'new' ? null : one?.id ?? null;
    const edit = (o: Partial<Person>) => {
      if (id) return editPerson(c.app, id, o);
      const fresh = newId();
      if (!c.app.save((x) => ({ ...x, parents: [...x.parents, { ...empty, ...o, id: fresh }] }))) return;
      id = fresh; editChild(c, { otherParentId: fresh, otherParentUnknown: false });
    };
    box.replaceChildren(pick.el, ...(value === null || value === 'unknown' ? [] : [h('div', { className: 'grid' }, ...personFields(c, 'parent', value === 'new' ? empty : one!, edit, () => id))]));
  };
  draw();
  return [box];
};
