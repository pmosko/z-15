import { tr } from '../../i18n';
import { kids } from '../../domain/family';
import { hasProfile } from '../../domain/profiles';
import { sexMismatch } from '../../domain/identifiers';
import { newId, type App } from '../app';
import { markFields } from '../check';
import { button, confirmButton, h, selectField } from '../dom';
import { VIEWS, type FieldContext } from '../fields/index';
import { blankIdentity, editChildById, editPerson, newChild } from '../fields/context';
import { maritalView } from '../fields/extra';
import { childFields, dropSpouse, personFields } from '../fields/people';

const card = (title: string, ...body: (Node | null)[]) => h('section', { className: 'card', 'aria-label': title }, h('h2', {}, title), ...body);
export const meSection = (c: FieldContext) => [card(tr('Ty'), ...VIEWS.me(c)), card(tr('Adres i telefon'), ...VIEWS.address(c)), card(tr('Konto do wypłaty'), ...VIEWS.account(c)), card(tr('Małżonek'), ...maritalView(c))];

export function childrenSection(ctx: FieldContext): HTMLElement[] {
  const { app } = ctx;
  const s = app.store.get(), own = (id: string) => s.manual.filter((m) => m.who === 'parent' && m.personId === id).length;
  return [
    ...kids(s.children).map((c) => {
      const parent = c.otherParentUnknown ? 'unknown' : (c.otherParentId ?? ''), edit = (o: Parameters<typeof editChildById>[2]) => editChildById(app, c.id, o);
      const card = h('section', { className: 'card', 'aria-label': c.firstName || tr('Dziecko'), 'data-child': c.id }, h('h2', {}, c.firstName || tr('Dziecko')), ...childFields({ ...ctx, childId: c.id }, c, edit),
        selectField(tr('Drugi rodzic dziecka'), parent, [['', tr('nie wybrano')], ...s.parents.map((p) => [p.id, p.firstName || tr('osoba bez imienia')] as [string, string]), ['unknown', tr('nieznany')]], (v) => { edit({ otherParentUnknown: v === 'unknown', otherParentId: v === 'unknown' || v === '' ? null : v }); if (v === 'unknown') dropSpouse(app); }),
        confirmButton(tr('Usuń dziecko'), tr('Na pewno usunąć?'), () => { app.save((x) => ({ ...x, children: x.children.filter((q) => q.id !== c.id) })); app.refresh(); }));
      ctx.live(() => {
        const now = app.store.get().children.find((x) => x.id === c.id), bad = now && sexMismatch(now.relationship, now.identity.pesel);
        markFields(card, { answers: { text: {}, checks: [] }, warnings: bad ? [{ code: 'sex-mismatch', level: 'warning', field: 'child.relationship', message: bad }] : [] }, false);
      });
      return card;
    }),
    button(tr('+ Dodaj dziecko'), () => { app.save((x) => ({ ...x, children: [...x.children, newChild(x, newId())] })); app.refresh(); }),
    h('h2', { className: 'part' }, tr('Inne osoby pod opieką')), h('p', { className: 'lead' }, tr('Mąż, żona, rodzice, teściowie, dziadkowie, rodzeństwo, wnuki i dorosłe dzieci, z którymi mieszkasz w czasie opieki.')),
    ...s.children.filter((c) => c.relative).map((c) => {
      const card = h('section', { className: 'card', 'aria-label': c.firstName || tr('Osoba pod opieką'), 'data-child': c.id }, h('h2', {}, c.firstName || tr('Osoba pod opieką')), ...childFields({ ...ctx, childId: c.id }, c, (o) => editChildById(app, c.id, o)),
        confirmButton(tr('Usuń osobę'), tr('Na pewno usunąć?'), () => { app.save((x) => ({ ...x, children: x.children.filter((q) => q.id !== c.id) })); app.refresh(); }));
      ctx.live(() => {
        const now = app.store.get().children.find((x) => x.id === c.id), bad = now && sexMismatch(now.relationship, now.identity.pesel, true);
        markFields(card, { answers: { text: {}, checks: [] }, warnings: bad ? [{ code: 'sex-mismatch', level: 'warning', field: 'child.relationship', message: bad }] : [] }, false);
      });
      return card;
    }),
    button(tr('+ Dodaj inną osobę'), () => { app.save((x) => ({ ...x, children: [...x.children, newChild(x, newId(), { relative: true })] })); app.refresh(); }),
    h('h2', { className: 'part' }, tr('Drugi rodzic')), h('p', { className: 'lead' }, tr('Druk pyta o drugiego rodzica dziecka, także gdy nie mieszkacie razem.')),
    ...s.parents.map((p) => h('section', { className: 'card', 'aria-label': tr('Drugi rodzic') }, h('div', { className: 'grid' }, ...personFields(ctx, 'parent', p, (o) => editPerson(app, p.id, o))),
      hasProfile(s, p.id) ? h('p', { className: 'muted' }, tr('Ta osoba ma własny profil. Usuniesz go w dziale Profile.')) : confirmButton(tr('Usuń osobę'), own(p.id) ? tr`Usunąć razem z wpisami dni: ${own(p.id)}?` : tr('Na pewno usunąć?'), () => removeParent(app, p.id)))),
    button(s.parents.length ? tr('+ Inny drugi rodzic') : tr('+ Dodaj drugiego rodzica'), () => {
      const id = newId();
      app.save((x) => ({ ...x, parents: [...x.parents, { id, firstName: '', lastName: '', identity: blankIdentity() }], children: x.children.map((c) => (!c.relative && c.otherParentId === null && !c.otherParentUnknown ? { ...c, otherParentId: id } : c)) }));
      app.refresh();
    }),
  ];
}
function removeParent(app: App, id: string) {
  app.save((x) => ({ ...x, manual: x.manual.filter((m) => m.who !== 'parent' || m.personId !== id), parents: x.parents.filter((q) => q.id !== id), children: x.children.map((c) => (c.otherParentId === id ? { ...c, otherParentId: null } : c)), applicant: x.applicant.spouseId === id ? { ...x.applicant, marital: null, spouseId: null } : x.applicant }));
  app.refresh();
}
