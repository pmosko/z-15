import { tr } from '../../i18n';
import { clearExtra, extraReceived, extraText, extraStarted, setExtraReceived, setExtraText, type ExtraPart } from '../../domain/extra';
import { secondId, spouseIsStranger, spouseSection } from '../../domain/answers';
import { ROWS, careYear, parentUsed } from '../../domain/ledger';
import { days as plural } from '../../i18n';
import { kids, marry, spouseFits } from '../../domain/family';
import { digits } from '../../domain/identifiers';
import type { Draft, Row } from '../../domain/types';
import { newId } from '../app';
import { button, choice, h, numberField, textField } from '../dom';
import { judgeDays } from '../judge';
import { RELATIVE, ROW_HINT, ROW_LABEL, YES_NO, daysGroup, spouseCare } from './answers';
import { childNow, draftOf, state, type FieldContext, type FieldView } from './context';
import { identityFields } from './people';

const COUNTED = () => h('p', { className: 'muted' }, tr('Gdy wpiszesz dni, sami postawimy krzyżyk przy wierszu. Te dni od razu wliczają się do wspólnego limitu rodziny.'));
const change = (c: FieldContext, fn: (d: Draft) => Draft) => c.app.setDraft({ extra: fn(draftOf(c)).extra });
const text = (c: FieldContext, label: string, key: string, o: Parameters<typeof textField>[3] = {}) => textField(label, extraText(draftOf(c), key), (v) => change(c, (d) => setExtraText(d, key, v)), { key, ...o });
const number = (c: FieldContext, label: string, key: string, row: Row | null) => numberField(label, digits(extraText(draftOf(c), key)), [2], (v) => change(c, (d) => setExtraText(d, key, v)), { key, hint: row ? ROW_HINT[row] : undefined, judge: judgeDays(row) });
const days = (c: FieldContext, part: ExtraPart) => daysGroup(part === 'spouse' ? tr('Ile dni zasiłku dostał małżonek?') : tr('Ile dni zasiłku dostała ta osoba?'), ...ROWS.map((r) => number(c, ROW_LABEL[r], `${part}.days.${r}`, r)));

function who(c: FieldContext, part: ExtraPart): HTMLElement {
  const d = draftOf(c), at = (k: string) => extraText(d, `${part}.${k}`);
  return h('div', { className: 'grid' }, text(c, tr('Imię'), `${part}.firstName`), text(c, tr('Nazwisko'), `${part}.lastName`),
    identityFields(c, part, { pesel: at('pesel'), birthDate: at('birthDate'), document: at('document') }, (i) => change(c, (x) => (['pesel', 'birthDate', 'document'] as const).reduce((y, k) => setExtraText(y, `${part}.${k}`, i[k]), x))));
}

/** Pytanie o małżonka należy do Danych. Na druku dochodzą dane kogoś, kto nie jest rodzicem dziecka. */
export const maritalView: FieldView = (c) => {
  const s = state(c), a = s.applicant, now = childNow(c), named = s.parents.filter((p) => p.firstName || p.lastName);
  const value = a.marital === null ? null : a.marital === 'single' ? 'single' : a.spouseId === null || !spouseFits(s) ? 'else' : named.some((p) => p.id === a.spouseId) ? a.spouseId : 'parent';
  // We wniosku na jedno dziecko rodzic innego dziecka to ktoś inny niż „drugi rodzic” z tego druku.
  const role = (id: string) => (!c.data && now && now.otherParentId !== id && kids(s.children).some((k) => k.otherParentId === id) && !now.relative ? tr('rodzic innego dziecka') : tr('drugi rodzic'));
  // Przy opiece nad kimś innym niż dziecko nie ma mowy o „rodzicu dziecka”.
  const kin = !c.data && draftOf(c).kind === 'relative' && !named.length;
  return [choice(tr('Czy masz męża lub żonę?'), [['single', tr('Nie')], ...named.map((p) => [p.id, tr`Tak, ${p.firstName || p.lastName} (${role(p.id)})`] as [string, string]), ...(named.length || kin ? [] : [['parent', tr('Tak, drugi rodzic dziecka')] as [string, string]]), ['else', kin ? tr('Tak') : tr('Tak, ale to nie jest rodzic dziecka')]], value, (v) => {
    if (v === 'single' || v === 'else') {
      c.app.save((x) => ({ ...x, applicant: { ...x.applicant, marital: v === 'single' ? 'single' : 'married', spouseId: null } }));
      if (v === 'single' && !c.data && draftOf(c).extra) change(c, (d) => clearExtra(d, 'spouse'));
      return;
    }
    const before = state(c).children.filter((k) => k.otherParentUnknown).length;
    c.app.save((x) => marry(x, v === 'parent' ? null : v, newId(), c.data ? undefined : childNow(c)?.id));
    if (state(c).children.filter((k) => k.otherParentUnknown).length < before) c.app.notify(tr('Małżonek jest drugim rodzicem, więc cofnęliśmy odpowiedź „drugi rodzic nieznany”.'));
  }, null, 'spouse.none', { act: () => {
    c.app.save((x) => ({ ...x, applicant: { ...x.applicant, marital: null, spouseId: null } }));
    if (!c.data && draftOf(c).extra) change(c, (d) => clearExtra(d, 'spouse'));
  } }).el];
};
export const spouseView: FieldView = (c) => {
  const box = h('div', { className: 'stack' });
  let shown = '';
  const draw = (): Node[] => {
    if (shown === 'parent') return [h('p', { className: 'muted' }, tr('Małżonek jest rodzicem dziecka, więc druk każe zostawić tę część pustą. Jego dane są w części o drugim rodzicu.'))];
    if (shown === 'known') return [h('p', { className: 'muted' }, tr('Imię, nazwisko i numery małżonka bierzemy z działu „Dane”.')), ...spouseCare(c)];
    if (shown !== 'stranger' && shown !== 'cared') return [];
    const daysBox = h('div', {}, days(c, 'spouse'), COUNTED()), show = () => { daysBox.hidden = extraReceived(draftOf(c)) !== 'yes'; };
    const q = choice(tr`Czy w ${careYear(draftOf(c))} r. małżonek dostał zasiłek opiekuńczy?`, YES_NO, extraReceived(draftOf(c)), (v) => { change(c, (d) => setExtraReceived(d, v)); if (v === 'no') daysBox.replaceChildren(days(c, 'spouse'), COUNTED()); show(); }, null, 'spouse.received', { act: () => { change(c, (d) => setExtraReceived(d, null)); daysBox.replaceChildren(days(c, 'spouse'), COUNTED()); show(); } });
    show();
    if (shown === 'cared') return [h('p', { className: 'muted' }, tr('Opiekujesz się małżonkiem, więc jego dane przepisujemy z części „Osoba pod opieką”.')), q.el, daysBox];
    return [h('p', { className: 'muted' }, draftOf(c).kind === 'relative' ? tr('Podaj dane małżonka. Druk pyta o nie, bo limit dni jest wspólny dla całej rodziny.') : tr('Małżonek nie jest rodzicem dziecka, więc druk prosi też o jego dane. Limit dni jest wspólny dla całej rodziny.')), who(c, 'spouse'), q.el, daysBox];
  };
  c.live(() => {
    const s = state(c), kin = childNow(c) ?? (draftOf(c).kind === 'relative' ? RELATIVE : undefined), where = kin?.relative ? spouseSection(s, kin) : null;
    const now = where === 'known' || where === 'cared' ? where : s.applicant.marital !== 'married' ? '' : where === 'notParent' || spouseIsStranger(s, childNow(c)) ? 'stranger' : 'parent';
    if (now !== shown) { shown = now; box.replaceChildren(...draw()); }
  });
  const ask = maritalView(c);
  // Opiekując się małżonkiem, nie trzeba potwierdzać, że się go ma.
  c.live(() => { for (const el of ask) el.hidden = shown === 'cared'; });
  return [...ask, box];
};
/** Drugi rodzic bez ślubu, który brał zasiłek: przy opiece nad kimś innym niż dziecko trafia do części o krewnym. */
function partners(c: FieldContext, part: 'rel1' | 'rel2', done: () => void): HTMLElement[] {
  const d = draftOf(c), s = state(c), year = careYear(d);
  if (d.kind !== 'relative' || c.data) return [];
  const second = secondId(s, childNow(c) ?? RELATIVE), told = tr('Drugi rodzic Twojego dziecka też brał w tym roku zasiłek. Przy opiece nad kimś innym niż dziecko wpisuje się go na stronie 4 lub 5 jako innego członka rodziny.');
  return s.parents.filter((p) => p.id !== second).map((p) => ({ p, used: parentUsed(s, year, p.id, { until: d.date }) })).filter(({ p, used }) => used.total && !extraText(d, `${part}.firstName`) && p.firstName).map(({ p, used }) => h('div', { className: 'note stack' }, h('p', {}, told), h('div', {}, button(tr`Wpisz: ${p.firstName}, ${plural(used.total)}`, () => {
    const own = kids(s.children).filter((k) => k.otherParentId === p.id), of = own.length === 1 ? own[0]!.relationship : '';
    const put: [string, string][] = [['firstName', p.firstName], ['lastName', p.lastName], ['pesel', p.identity.pesel], ['birthDate', p.identity.birthDate], ['document', p.identity.document],
      ...(part === 'rel1' ? [['days', String(used.rows.b)] as [string, string]] : [...ROWS.map((r) => [`days.${r}`, used.rows[r] ? String(used.rows[r]) : ''] as [string, string]), ['caregiverRelation', 'rodzic dziecka'] as [string, string], ['caredRelation', of] as [string, string]])];
    change(c, (x) => put.reduce((y, [k, v]) => (v ? setExtraText(y, `${part}.${k}`, v) : y), x)); done();
  }))));
}
/** Część o krewnym jest w całości nieobowiązkowa, więc da się ją usunąć jednym kliknięciem. */
const removable = (part: 'rel1' | 'rel2', make: FieldView): FieldView => (c) => {
  const box = h('div', { className: 'stack' }), wipe = button(tr('Wyczyść tę część'), () => { change(c, (d) => clearExtra(d, part)); draw(); box.querySelector('input')?.focus(); }, 'btn quiet danger');
  const draw = () => box.replaceChildren(...partners(c, part, () => { draw(); box.querySelector('input')?.focus(); }), ...make(c));
  draw(); c.live(() => { wipe.hidden = !extraStarted(draftOf(c), part); });
  return [box, wipe];
};
export const rel1View = removable('rel1', (c) => [
  h('p', { className: 'lead' }, !c.data && draftOf(c).kind === 'relative' ? tr`Wypełnij, jeśli ktoś z rodziny poza małżonkiem dostał w ${careYear(draftOf(c))} r. zasiłek za opiekę nad tą samą osobą.` : tr`Wypełnij, jeśli ktoś z rodziny poza drugim rodzicem i małżonkiem dostał w ${careYear(draftOf(c))} r. zasiłek za opiekę nad tym samym dzieckiem.`), who(c, 'rel1'), number(c, tr('Dni zasiłku'), 'rel1.days', null), h('p', { className: 'muted' }, tr('Te dni od razu wliczają się do wspólnego limitu rodziny.'))]);
export const rel2View = removable('rel2', (c) => [
  h('p', { className: 'lead' }, !c.data && draftOf(c).kind === 'relative' ? tr`Wypełnij, jeśli ktoś z rodziny poza małżonkiem dostał w ${careYear(draftOf(c))} r. zasiłek za opiekę nad dzieckiem albo inną chorą osobą z rodziny.` : tr`Wypełnij, jeśli ktoś z rodziny poza drugim rodzicem i małżonkiem dostał w ${careYear(draftOf(c))} r. zasiłek za opiekę nad innym dzieckiem albo inną chorą osobą z rodziny.`),
  h('div', { className: 'grid' }, text(c, tr('Kto się opiekował?'), 'rel2.caregiverRelation', { hint: tr('Kim ta osoba jest dla Ciebie, np. babcia') })), who(c, 'rel2'), days(c, 'rel2'),
  h('div', { className: 'grid' }, text(c, tr('Kim się opiekowała ta osoba?'), 'rel2.caredRelation', { hint: tr('Kim jest dla Ciebie osoba pod jej opieką, np. syn') })), COUNTED()]);
