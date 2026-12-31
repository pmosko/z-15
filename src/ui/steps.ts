import { tr } from '../i18n';
import { newDraft } from '../domain/answers';
import { ageOn, eachDay } from '../domain/dates';
import { inCare } from '../domain/family';
import { birthDateOf } from '../domain/identifiers';
import { AGE } from '../domain/care';
import { today, type App } from './app';
import { check, counter, markFields, warningItem } from './check';
import { afterPress, button, choice, h, link, tip, redraw } from './dom';
import { TIPS } from './tips';
import { VIEWS, type FieldContext } from './fields/index';
import { groupOf, isMissing, GROUP, type GroupId, titleOf } from './groups';
import { payerPicker } from './profiles';
import { hashOf, type Step } from './router';
import { STEPS, nextStep, prevStep, ready, sessionFor, startSession, unfinished, type Session } from './session';

type Form = 1 | 2 | 3 | 4;
const GROUPS_IN: Record<Form, GroupId[]> = { 1: ['period'], 2: ['child', 'disability', 'household', 'shared', 'parent', 'parentCare'], 3: ['me', 'address', 'account', 'spouse'], 4: ['payer', 'payerChange'] };
/** Druk pyta o to tylko przy dziecku, a gospodarstwo wynika z danych osoby. */
const CHILD_ONLY: GroupId[] = ['disability', 'shared', 'parent', 'parentCare'];
const TITLE: Record<Form, string> = { 1: tr('Kiedy sprawujesz opiekę?'), 2: tr('Dziecko'), 3: tr('Twoje dane'), 4: tr('Pracodawca') };
const LEAD: Record<Form, string> = {
  1: tr('Podaj dni, za które chcesz dostać zasiłek. Liczą się dni kalendarzowe, więc także weekendy i święta.'),
  2: tr('Te dane trafią na druk. Zapamiętamy je, więc następnym razem wystarczy wybrać osobę.'),
  3: tr('Te dane zostają w tej przeglądarce, więc następnym razem nie trzeba ich wpisywać.'),
  4: tr('Ostatnie dane do druku. Zostają w tej przeglądarce, więc następnym razem nie trzeba ich wpisywać.'),
};
const NEXT: Record<Step, string> = { 1: tr('dni'), 2: tr('dziecko'), 3: tr('Twoje dane'), 4: tr('pracodawca'), 5: tr('sprawdzenie druku') };

/** Sesja do pierwszego kroku, gdy żadnej nie ma. */
export function ensureSession(app: App) {
  const s = app.store.get();
  // Nieruszony wniosek zaczynamy od nowa, bo w międzyczasie mogły dojść dane.
  if (!app.session || (app.session.path === 'first' && !app.session.touched && !app.session.recordId)) app.session = startSession(s, inCare(s)[0]?.id ?? null, today());
}
function childPick(app: App): HTMLElement | null {
  const s = app.store.get(), ses = app.session!, people = inCare(s);
  if (ses.path === 'child') return h('p', { className: 'muted' }, ses.draft.kind === 'relative' ? tr('Dane tej osoby podasz w następnym kroku.') : tr('Dane nowego dziecka podasz w następnym kroku.'));
  if (!ready(s) || (people.length === 1 && ses.draft.childId === people[0]!.id)) {
    const only = ready(s) ? people[0] ?? null : null;
    return only && h('p', { className: 'lead' }, only.relative ? tr`Wniosek na osobę: ${only.firstName || tr('bez imienia')}` : tr`Wniosek na dziecko: ${only.firstName || tr('bez imienia')}`);
  }
  return choice(people.some((c) => c.relative) ? tr('Na kogo?') : tr('Na które dziecko?'), people.map((c) => [c.id, c.firstName || tr('bez imienia')] as [string, string]), ses.draft.childId, (id) => {
    // Inne dziecko to zawsze nowy wniosek. Numer zwolnienia należy do poprzedniego dziecka.
    // Przy poprawianiu to nadal ten sam wniosek, tylko z właściwym dzieckiem.
    const now = app.session!, old = now.draft, same = now.corrects && !now.recordId ? { corrects: now.corrects, payer: now.payer } : {};
    // Odpowiedź o domowniku przechodzi na inną osobę tylko wtedy, gdy ktoś ją tu zmienił, a nie gdy była podpowiedzią.
    const fresh = newDraft(app.store.get(), id, old.date), own = old.household !== newDraft(app.store.get(), old.childId, old.date).household && (old.kind === 'relative') === (fresh.kind === 'relative');
    app.setSession({ ...sessionFor({ ...fresh, periods: old.periods.map((p) => ({ ...p, zla: '' })), ...(own ? { household: old.household, householdDays: old.householdDays } : {}), kind: fresh.kind === 'relative' ? 'relative' : old.kind === 'relative' ? 'sick' : old.kind, notes: old.notes }), ...same, touched: true });
    app.refresh();
  }).el;
}

/** Pytamy tylko przy nowej osobie. Przy zapamiętanej wiadomo, kim jest. */
function carePick(app: App): HTMLElement | null {
  const { path, draft } = app.session!;
  if (path === 'short') return null;
  return choice(tr('Kim się opiekujesz?'), [['child', tr('Dzieckiem')], ['relative', tr('Kimś innym z rodziny')]], draft.kind === 'relative' ? 'relative' : 'child', (v) => {
    const relative = v === 'relative', ses = app.session!, now = app.store.get(), fresh = { kind: relative ? 'relative' as const : 'sick' as const, disability: null, shared: null, parentReceived: null, parentDays: null, household: null };
    // Osobę wpisaną w tym wniosku przestawiamy: imię i numery zostają, a pokrewieństwo i drugi rodzic są wtedy inne. Zapamiętanych nie ruszamy.
    const turns = draft.childId !== '' && draft.childId === ses.made, known = path === 'first' ? inCare(now).find((c) => !!c.relative === relative) : undefined;
    if (turns) app.save((s) => ({ ...s, children: s.children.map((c) => { if (c.id !== draft.childId) return c; const { relative: _, ...rest } = c; return { ...rest, relationship: '', otherParentId: relative ? null : s.parents[0]?.id ?? null, otherParentUnknown: false, ...(relative ? { relative: true as const } : {}) }; }) }));
    app.setDraft({ ...fresh, childId: turns ? draft.childId : known?.id ?? '', ...(known && !turns ? { disability: known.lastDisabilityAnswer, household: known.lastHouseholdAnswer ?? null } : {}) }); app.refresh();
    document.querySelector<HTMLInputElement>('[data-key="cared"] input:checked')?.focus();
  }, h('small', {}, tr('Np. mężem, mamą, dorosłym dzieckiem albo wnukiem. Limit to wtedy 14 dni w roku.')), 'cared').el;
}

export const correctingNote = (ses: Session) => (ses.corrects ? h('p', { className: 'note' }, tr`Poprawiasz wcześniejszy wniosek. Nowy go zastąpi, a dni policzą się raz.${!ses.payer ? '' : ses.payer.name ? tr` Pracodawca pozostaje taki jak w poprzednim wniosku: ${ses.payer.name}.` : tr(' Pracodawca pozostaje taki jak w poprzednim wniosku.')}`) : null);
/** Sam formularz kroku; strona startowa używa go razem z opisem aplikacji. */
export function stepForm(app: App, step: Form): HTMLElement {
  const ses = app.session!, kin = ses.draft.kind === 'relative', steps = STEPS[ses.path], at = steps.indexOf(step), after = steps.slice(at + 1).map((n) => (n === 2 && kin ? tr('osoba pod opieką') : NEXT[n]));
  const box = h('div', { className: 'stack' }), days = h('div', { className: 'stack' }), told = h('ul', { className: 'warnings' }), extra = h('div', { 'aria-live': 'polite', className: 'stack' }, days, told), root = h('div', { className: 'step' });
  const ctx: FieldContext = { app, live: (fn) => { fn(); app.live(fn); } };
  if (step === 1) box.append(...[carePick(app), childPick(app), ses.payer ? null : payerPicker(app, () => app.refresh())].filter((x) => x !== null), ...VIEWS.period(ctx));
  else for (const id of GROUPS_IN[step].filter((g) => !kin || !CHILD_ONLY.includes(g))) {
    const card = h('section', { className: 'card', 'aria-label': titleOf(GROUP.get(id)!, kin) }, h('h2', {}, titleOf(GROUP.get(id)!, kin)), ...VIEWS[id](ctx));
    box.append(card);
    if (id === 'shared') ctx.live(() => {
      // Pytanie dotyczy tylko starszego dziecka; dla młodszego odpowiedź wynika z wieku.
      const c = check(app), child = c.s.children.find((x) => x.id === c.d.childId), birth = child ? birthDateOf(child.identity) : null;
      card.hidden = !birth || !c.d.periods.flatMap(eachDay).some((d) => ageOn(birth, d) >= AGE.sick);
    });
    if (id === 'parentCare') ctx.live(() => { const s = app.store.get(), child = s.children.find((x) => x.id === app.session!.draft.childId); card.hidden = !child || child.otherParentUnknown || !s.parents.some((p) => p.id === child.otherParentId); });
  }
  const reset = tip(button(tr('Zacznij od nowa'), () => app.restart(), 'btn quiet reset'), TIPS.restart);
  ctx.live(() => { reset.hidden = !unfinished(app.session); });
  const mark = () => {
    const c = check(app), tried = app.session!.tried.includes(step);
    if (step === 1) {
      const list = c.warnings.filter((w) => w.field && GROUPS_IN[1].includes(groupOf(w.field).id) && (tried || !isMissing(w, c.answers) && w.code !== 'date-invalid'));
      days.replaceChildren(...counter(c)); days.hidden = !days.firstChild; redraw(told, list, () => list.map((w) => warningItem(w)));
    } else markFields(root, c, tried);
    go.textContent = tried && noDays() ? tr('Kontynuuj bez dni') : tr('Dalej');
  };
  const back = prevStep(ses.path, step), noDays = () => step === 1 && check(app).warnings.some((w) => w.code === 'period-missing');
  // Bez dat pierwsze kliknięcie tylko o nich przypomina, a drugie przechodzi dalej.
  const go = button(tr('Dalej'), () => {
    const now = app.session!, remind = noDays() && !now.tried.includes(1);
    app.setSession({ ...now, touched: now.touched || (!remind && !now.recordId), tried: [...new Set([...now.tried, step])] });
    if (remind) { mark(); root.querySelector<HTMLInputElement>('input[type=date]')?.focus(); return; }
    app.go(nextStep(now.path, step));
  }, 'btn primary big');
  root.append(h('p', { className: 'progress' }, h('strong', {}, tr`Krok ${at + 1} z ${steps.length}`), h('span', {}, tr`Dalej: ${after.join(', ')}`)),
    box, extra, h('div', { className: 'actions between' }, back ? link(tr('Wstecz'), hashOf(back), 'btn') : h('span'),
      reset, go));
  app.live(mark); mark();
  root.addEventListener('focusout', () => afterPress(mark));
  return root;
}
export function renderStep(root: HTMLElement, app: App, step: Form) {
  root.append(h('div', { className: 'narrow' }, h('h1', {}, step === 2 && app.session!.draft.kind === 'relative' ? tr('Osoba pod opieką') : TITLE[step]), correctingNote(app.session!), h('p', { className: 'lead' }, LEAD[step]), stepForm(app, step)));
}
