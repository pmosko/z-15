import { clearExtra, extraReceived, extraText, setExtraReceived, setExtraText, type ExtraPart } from '../../domain/extra';
import { spouseIsStranger } from '../../domain/answers';
import type { Draft, State } from '../../domain/types';
import { newId } from '../app';
import { choice, h, textField } from '../dom';
import { YES_NO } from './answers';
import { blankIdentity, childNow, draftOf, state, type FieldContext, type FieldView } from './context';
import { identityFields } from './people';

const COUNTED = () => h('p', { className: 'muted' }, 'Te dni od razu wliczają się do wspólnego limitu rodziny.');
const change = (c: FieldContext, fn: (d: Draft) => Draft) => c.app.setDraft({ extra: fn(draftOf(c)).extra });
const text = (c: FieldContext, label: string, key: string, o: Parameters<typeof textField>[3] = {}) => textField(label, extraText(draftOf(c), key), (v) => change(c, (d) => setExtraText(d, key, v)), { key, ...o });
const DAYS = [['a', 'Dni na dzieci do 14 lat'], ['b', 'Dni na dziecko od 14 lat lub inną chorą osobę'], ['c', 'Dni na dziecko z orzeczeniem (wiersz trzeci druku)']] as const;
const days = (c: FieldContext, part: ExtraPart) => h('div', { className: 'grid' }, ...DAYS.map(([r, label]) => text(c, label, `${part}.days.${r}`, { inputMode: 'numeric' })));

function who(c: FieldContext, part: ExtraPart): HTMLElement {
  const d = draftOf(c), at = (k: string) => extraText(d, `${part}.${k}`);
  return h('div', { className: 'grid' }, text(c, 'Imię', `${part}.firstName`), text(c, 'Nazwisko', `${part}.lastName`),
    identityFields(part, { pesel: at('pesel'), birthDate: at('birthDate'), document: at('document') }, (i) => change(c, (x) => (['pesel', 'birthDate', 'document'] as const).reduce((y, k) => setExtraText(y, `${part}.${k}`, i[k]), x))));
}

/** Małżonek jest drugim rodzicem, ale nikt go jeszcze nie wpisał: miejsce na jego dane powstaje od razu, a druk pokaże braki. */
function marryParent(s: State): State {
  const known = s.parents[0], id = known?.id ?? newId();
  return {
    ...s, applicant: { ...s.applicant, marital: 'married', spouseId: id }, parents: known ? s.parents : [{ id, firstName: '', lastName: '', identity: blankIdentity() }],
    children: s.children.map((k) => (k.otherParentId === null && !k.otherParentUnknown ? { ...k, otherParentId: id } : k)),
  };
}
/** Pytanie o małżonka należy do Danych. Na druku dochodzą dane kogoś, kto nie jest rodzicem dziecka. */
export const maritalView: FieldView = (c) => {
  const s = state(c), a = s.applicant, named = s.parents.filter((p) => p.firstName || p.lastName), value = a.marital === null ? null : a.marital === 'single' ? 'single' : a.spouseId === null ? 'else' : named.some((p) => p.id === a.spouseId) ? a.spouseId : 'parent';
  return [choice('Czy masz małżonka?', [['single', 'Nie mam małżonka'], ...named.map((p) => [p.id, `Tak, ${p.firstName || p.lastName} (drugi rodzic)`] as [string, string]), ...(named.length ? [] : [['parent', 'Tak, drugi rodzic dziecka'] as [string, string]]), ['else', 'Tak, ktoś inny niż rodzic dziecka']], value, (v) => {
    if (v === 'parent') return void c.app.save(marryParent);
    c.app.save((x) => ({ ...x, applicant: { ...x.applicant, marital: v === 'single' ? 'single' : 'married', spouseId: v === 'single' || v === 'else' ? null : v } }));
    if (v === 'single' && !c.data && draftOf(c).extra) change(c, (d) => clearExtra(d, 'spouse'));
  }, null, 'spouse.none').el];
};
export const spouseView: FieldView = (c) => {
  const box = h('div', { className: 'stack' });
  let shown = '';
  const draw = (): Node[] => {
    if (shown === 'parent') return [h('p', { className: 'muted' }, 'Małżonek jest rodzicem dziecka, więc druk każe zostawić tę część pustą. Jego dane są w części o drugim rodzicu.')];
    if (shown !== 'stranger') return [];
    const daysBox = h('div', {}, days(c, 'spouse'), COUNTED()), show = () => { daysBox.hidden = extraReceived(draftOf(c)) !== 'yes'; };
    const q = choice('Czy małżonek dostał w tym roku zasiłek opiekuńczy?', YES_NO, extraReceived(draftOf(c)), (v) => { change(c, (d) => setExtraReceived(d, v)); if (v === 'no') daysBox.replaceChildren(days(c, 'spouse'), COUNTED()); show(); }, null, 'spouse.received');
    show();
    return [h('p', { className: 'muted' }, 'Druk pyta o małżonka także wtedy, gdy nie jest rodzicem dziecka, bo limit dni jest wspólny dla całej rodziny.'), who(c, 'spouse'), q.el, daysBox];
  };
  c.live(() => {
    const s = state(c), now = s.applicant.marital !== 'married' ? '' : spouseIsStranger(s, childNow(c)) ? 'stranger' : 'parent';
    if (now !== shown) { shown = now; box.replaceChildren(...draw()); }
  });
  return [...maritalView(c), box];
};
export const rel1View: FieldView = (c) => [
  h('p', { className: 'lead' }, 'Wypełnij, gdy ktoś inny z rodziny (nie drugi rodzic ani małżonek) dostał w tym roku zasiłek za opiekę nad tym samym dzieckiem.'), who(c, 'rel1'), text(c, 'Dni zasiłku', 'rel1.days', { inputMode: 'numeric' }), COUNTED()];
export const rel2View: FieldView = (c) => [
  h('p', { className: 'lead' }, 'Wypełnij, gdy ktoś inny z rodziny dostał w tym roku zasiłek za opiekę nad innym dzieckiem albo innym chorym członkiem rodziny.'), who(c, 'rel2'), days(c, 'rel2'),
  h('div', { className: 'grid' }, text(c, 'Kto się opiekował?', 'rel2.caregiverRelation', { hint: 'Kim jest dla Ciebie, np. babcia' }), text(c, 'Kim się opiekował?', 'rel2.caredRelation', { hint: 'Kim jest dla Ciebie, np. syn' })), COUNTED()];
