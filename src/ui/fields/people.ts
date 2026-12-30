import type { Applicant, Child, Identity, Person } from '../../domain/types';
import { choice, h, numberField, textField } from '../dom';
import { newId } from '../app';
import { judgeAccount, judgePesel } from '../judge';
import { blankIdentity, childNow, editChild, editPerson, parentNow, state, type FieldView } from './context';

type Kind = 'pesel' | 'document';
/** Najpierw wybór, który steruje polami. Zmiana wyboru czyści odrzuconą odpowiedź. */
export function identityFields(prefix: string, i: Identity, commit: (i: Identity) => void, mine = false): HTMLElement {
  let now = i, kind: Kind = !i.pesel && (i.birthDate || i.document) ? 'document' : 'pesel';
  const box = h('div', { className: 'grid' }), put = (o: Partial<Identity>) => { now = { ...now, ...o }; commit(now); };
  const draw = () => box.replaceChildren(...(kind === 'pesel'
    ? [numberField('PESEL', now.pesel, [11], (v) => put({ pesel: v }), { key: `${prefix}.pesel`, judge: judgePesel })]
    : [textField('Data urodzenia', now.birthDate, (v) => put({ birthDate: v }), { type: 'date', key: `${prefix}.birthDate` }), textField('Rodzaj, seria i numer dokumentu', now.document, (v) => put({ document: v }), { key: `${prefix}.document` })]));
  draw();
  const pick = choice<Kind>('Numer PESEL', [['pesel', mine ? 'Mam' : 'Ma'], ['document', mine ? 'Nie mam' : 'Nie ma']], kind, (v) => { kind = v; put(v === 'pesel' ? { birthDate: '', document: '' } : { pesel: '' }); draw(); });
  return h('div', { className: 'wide identity' }, pick.el, box);
}
export const personFields = (prefix: string, p: Person, edit: (o: Partial<Person>) => void, mine = false): HTMLElement[] => [
  textField('Imię', p.firstName, (v) => edit({ firstName: v }), { key: `${prefix}.firstName` }), textField('Nazwisko', p.lastName, (v) => edit({ lastName: v }), { key: `${prefix}.lastName` }),
  identityFields(prefix, p.identity, (identity) => edit({ identity }), mine)];

export const meView: FieldView = ({ app }) => {
  const edit = (o: Partial<Applicant>) => app.save((s) => ({ ...s, applicant: { ...s.applicant, ...o } }));
  return [h('div', { className: 'grid' }, ...personFields('me', app.store.get().applicant, edit, true))];
};
export const addressView: FieldView = ({ app }) => {
  const a = app.store.get().applicant, edit = (o: Partial<Applicant['address']>) => app.save((s) => ({ ...s, applicant: { ...s.applicant, address: { ...s.applicant.address, ...o } } }));
  const field = (label: string, k: keyof Applicant['address'], hint?: string) => textField(label, a.address[k], (v) => edit({ [k]: v }), { key: `me.${k}`, hint });
  return [h('div', { className: 'grid' }, field('Ulica', 'street'), field('Numer domu', 'house'), field('Numer lokalu', 'flat'), field('Kod pocztowy', 'postcode'), field('Miejscowość', 'city'), field('Państwo', 'country', 'Tylko gdy inne niż Polska'),
    textField('Telefon', a.phone, (v) => app.save((s) => ({ ...s, applicant: { ...s.applicant, phone: v } })), { hint: 'Dobrowolny', key: 'me.phone' }))];
};
export const accountView: FieldView = ({ app }) => [
  numberField('Numer konta', app.store.get().applicant.account, [2, 4, 4, 4, 4, 4, 4], (v) => app.save((s) => ({ ...s, applicant: { ...s.applicant, account: v } })), { judge: judgeAccount, refuse: (raw) => (/^\s*(?!pl)[a-z]{2}\s*\d/i.test(raw) ? 'Druk mieści tylko polski numer konta (26 cyfr), więc zagranicznego nie wpisałem. Ustal z pracodawcą, jak go podać.' : null), hint: 'Dobrowolny. Bez konta zasiłek z ZUS przychodzi przekazem pocztowym.', wide: true, key: 'account' })];

const RELATIONS = ['syn', 'córka', 'pasierb', 'pasierbica', 'dziecko w rodzinie zastępczej'];
const OTHER = 'Inne, wpiszę';
/** Dla kogoś spoza listy obowiązują inne zasady (art. 32 ustawy zasiłkowej), więc mówimy, czego licznik nie policzy. */
function relationshipField(value: string, commit: (v: string) => void): HTMLElement {
  const listed = RELATIONS.find((r) => r === value.trim().toLocaleLowerCase('pl')), own = h('div', { className: 'stack', hidden: !value.trim() || !!listed },
    textField('Wpisz stopień pokrewieństwa', listed ? '' : value, (v) => commit(v)),
    h('p', { className: 'muted' }, 'Wnuk, wnuczka czy rodzeństwo to „inny członek rodziny”: do 14 dni w roku i tylko przy wspólnym gospodarstwie. Aplikacja liczy limity dla własnego dziecka, więc sprawdź je samodzielnie.'));
  const q = choice('Stopień pokrewieństwa', [...RELATIONS, OTHER].map((r) => [r, r] as [string, string]), listed ?? (value.trim() ? OTHER : null), (v) => {
    own.hidden = v !== OTHER; commit(v === OTHER ? own.querySelector('input')!.value : v);
    if (v === OTHER) own.querySelector('input')!.focus();
  }, h('small', {}, 'Kim jest dla Ciebie. Dziecko przysposobione to też syn albo córka.'), 'child.relationship');
  return h('div', { className: 'wide stack' }, q.el, own);
}
export function childFields(c: Child, edit: (o: Partial<Child>) => void): HTMLElement[] {
  return [h('div', { className: 'grid' }, ...personFields('child', c, edit),
    relationshipField(c.relationship, (relationship) => edit({ relationship })),
    h('label', { className: 'option wide' }, h('input', { type: 'checkbox', checked: c.sharedHousehold, onchange: (e: Event) => edit({ sharedHousehold: (e.target as HTMLInputElement).checked }) }), h('span', {}, 'Mieszka ze mną we wspólnym gospodarstwie')))];
}
export const childView: FieldView = (c) => {
  const blank: Child = { id: '', firstName: '', lastName: state(c).applicant.lastName, identity: blankIdentity(), relationship: '', sharedHousehold: true, otherParentId: null, otherParentUnknown: false, lastDisabilityAnswer: null };
  return childFields(childNow(c) ?? blank, (o) => editChild(c, o));
};
/** Kto jest drugim rodzicem tego dziecka. Wpisana osoba zostaje w Danych i można ją wybrać przy kolejnym dziecku. */
export const parentView: FieldView = (c) => {
  const box = h('div', { className: 'stack' });
  let adding = false;
  const draw = () => {
    const s = state(c), child = childNow(c), known = s.parents.filter((p) => p.firstName || p.lastName || p.id === child?.otherParentId), one = parentNow(c) ?? (!child && s.parents.length === 1 ? s.parents[0] : undefined); // nowe dziecko dostanie jedynego znanego rodzica
    const value = child?.otherParentUnknown ? 'unknown' : adding ? 'new' : one?.id ?? (known.length ? null : 'new');
    const options: [string, string][] = [...known.map((p) => [p.id, p.firstName || 'osoba bez imienia'] as [string, string]), ['new', known.length ? 'Inna osoba' : 'Podam dane'], ['unknown', 'Nieznany']];
    const pick = choice('Drugi rodzic dziecka', options, value, (v) => {
      adding = v === 'new';
      editChild(c, v === 'unknown' ? { otherParentUnknown: true, otherParentId: null } : { otherParentUnknown: false, otherParentId: v === 'new' ? null : v });
      draw(); box.querySelector<HTMLInputElement>('input:checked')?.focus();
    }, h('small', {}, 'Druk pyta o niego także wtedy, gdy nie mieszkacie razem. „Nieznany” wybierz tylko wtedy, gdy to prawda.'), 'parent.unknown');
    const empty: Person = { id: '', firstName: '', lastName: '', identity: blankIdentity() };
    let id = value === 'new' ? null : one?.id ?? null;
    const edit = (o: Partial<Person>) => {
      if (id) return editPerson(c.app, id, o);
      const fresh = newId();
      if (!c.app.save((x) => ({ ...x, parents: [...x.parents, { ...empty, ...o, id: fresh }] }))) return;
      id = fresh; editChild(c, { otherParentId: fresh, otherParentUnknown: false });
    };
    box.replaceChildren(pick.el, ...(value === null || value === 'unknown' ? [] : [h('div', { className: 'grid' }, ...personFields('parent', value === 'new' ? empty : one!, edit))]));
  };
  draw();
  return [box];
};
