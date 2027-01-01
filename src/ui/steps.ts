import { tr } from '../i18n';
import { newDraft } from '../domain/answers';
import { yearOf } from '../domain/dates';
import { clearExtra, extraStarted } from '../domain/extra';
import { inCare, isSpouse } from '../domain/family';
import { careYear, relativesKnown } from '../domain/ledger';
import type { YesNo } from '../domain/types';
import { today, type App } from './app';
import { check, counter, markFields, warningItem } from './check';
import { afterPress, button, choice, h, link, tip, redraw } from './dom';
import { TIPS } from './tips';
import { VIEWS, type FieldContext } from './fields/index';
import { daysView, reasonView } from './fields/period';
import { groupOf, isMissing, missingFields, GROUP, type GroupId, titleOf } from './groups';
import { payerPicker } from './profiles';
import { nextStep, prevStep, questions } from './questions';
import { PRINT, hashOf, type Step } from './router';
import { ready, sessionFor, startSession, unfinished, type Session } from './session';

type Ask = Exclude<Step, 'druk'>;
/** Części druku, o które pyta ekran. Widoki są te same co w okienkach na druku. */
const GROUPS_IN: Record<Ask, GroupId[]> = { dni: ['period'], powod: [], dziecko: ['child'], orzeczenie: ['disability'], domownik: ['household'], gospodarstwo: ['shared'], rodzic: ['parent'], 'rodzic-zasilek': ['parentCare'], malzonek: ['spouse'], krewni: ['rel1', 'rel2'], ty: ['me'], adres: ['address'], konto: ['account'], pracodawca: ['payer'], 'zmiana-pracodawcy': ['payerChange'] };
/** Tytuł jest pytaniem, więc powtórzony nad odpowiedziami zostaje tylko dla czytników ekranu. */
const SOLO: readonly Ask[] = ['powod', 'domownik', 'gospodarstwo', 'krewni', 'zmiana-pracodawcy'];
const PARTS: [string, Ask[]][] = [[tr('Opieka'), ['dni', 'powod']], [tr('Osoba'), ['dziecko', 'orzeczenie', 'domownik', 'gospodarstwo']], [tr('Rodzina'), ['rodzic', 'rodzic-zasilek', 'malzonek', 'krewni']], [tr('Ty'), ['ty', 'adres', 'konto']], [tr('Praca'), ['pracodawca', 'zmiana-pracodawcy']]];
const KEPT = tr('Zostają w tej przeglądarce, więc następnym razem nie trzeba ich wpisywać.');
/** Tytuł i objaśnienie; drugi tytuł jest dla osoby, która nie jest dzieckiem. */
const TEXT: Record<Ask, { title: string | ((year: number) => string); kin?: string; lead?: string }> = {
  dni: { title: tr('Kiedy sprawujesz opiekę?'), lead: tr('Podaj dni, za które chcesz dostać zasiłek. Liczą się dni kalendarzowe, więc także weekendy i święta.') },
  powod: { title: tr('Dlaczego potrzebna jest opieka?'), lead: tr('To nie trafia na druk, ale od tego zależy, które limity obowiązują.') },
  dziecko: { title: tr('Dziecko'), kin: tr('Osoba pod opieką'), lead: tr('Te dane trafią na druk. Zapamiętamy je, więc następnym razem wystarczy wybrać osobę.') },
  orzeczenie: { title: tr('Orzeczenie dziecka'), lead: tr('Od tego zależy limit dni, gdy dziecko ma od 8 do 18 lat.') },
  domownik: { title: tr('Czy ktoś w domu może się wtedy zająć dzieckiem?'), kin: tr('Czy ktoś w domu może się wtedy zająć tą osobą?'), lead: tr('Chodzi o osobę, z którą mieszkasz i która w te dni może zapewnić opiekę.') },
  gospodarstwo: { title: tr('Czy mieszkasz razem z tym dzieckiem?'), lead: tr('Druk pyta o to, gdy dziecko ma co najmniej 14 lat.') },
  rodzic: { title: tr('Drugi rodzic'), lead: tr('Zapamiętamy go i podpowiemy przy kolejnym dziecku.') },
  'rodzic-zasilek': { title: tr('Zasiłek drugiego rodzica'), lead: tr('Limit dni jest wspólny, więc druk pyta też o dni drugiego rodzica.') },
  malzonek: { title: tr('Małżonek'), lead: tr('Jeśli to drugi rodzic dziecka, wystarczy go wskazać.') },
  krewni: { title: (y) => tr`Czy w ${y} r. zasiłek opiekuńczy brał ktoś jeszcze z rodziny?`, lead: tr('Np. babcia, która opiekowała się tym samym dzieckiem. Drugiego rodzica i małżonka tu nie licz.') },
  ty: { title: tr('Twoje dane'), lead: KEPT }, adres: { title: tr('Adres i telefon'), lead: KEPT }, konto: { title: tr('Konto do wypłaty'), lead: KEPT },
  pracodawca: { title: tr('Pracodawca'), lead: KEPT },
  'zmiana-pracodawcy': { title: (y) => tr`Czy w ${y} r. zmienił się Twój pracodawca?`, lead: tr('Dni wykorzystane u poprzedniego pracodawcy też liczą się do limitu.') },
};
/** Druk dotyczy roku opieki, a nie dzisiejszego: w styczniu to często rok poprzedni. */
export function questionTitle(q: Ask, kin = false, year = yearOf(today())): string { const { title, kin: other } = TEXT[q]; return (kin && other) || (typeof title === 'string' ? title : title(year)); }
const KIN_LEAD: Partial<Record<Ask, string>> = { malzonek: tr('Przy opiece nad kimś innym niż dziecko druk zawsze pyta o małżonka.'), krewni: tr('Np. Twoje rodzeństwo, które opiekowało się tą samą osobą. Małżonka tu nie licz.') };

/** Sesja do pierwszego kroku, gdy żadnej nie ma. */
export function ensureSession(app: App) {
  const s = app.store.get();
  // Nieruszony wniosek zaczynamy od nowa, bo w międzyczasie mogły dojść dane.
  if (!app.session || (app.session.path === 'first' && !app.session.touched && !app.session.recordId)) app.session = startSession(s, inCare(s)[0]?.id ?? null, today());
}
function childPick(app: App): HTMLElement | null {
  const s = app.store.get(), ses = app.session!, people = inCare(s);
  if (ses.path === 'child') return h('p', { className: 'muted' }, ses.draft.kind === 'relative' ? tr('Dane tej osoby podasz za chwilę.') : tr('Dane nowego dziecka podasz za chwilę.'));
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
    app.setSession({ ...sessionFor({ ...fresh, periods: old.periods.map((p) => ({ ...p, zla: '' })), ...(own ? { household: old.household, householdDays: old.householdDays } : {}), kind: fresh.kind === 'relative' ? 'relative' : old.kind === 'relative' ? 'sick' : old.kind, notes: old.notes }, now.path === 'first' ? 'first' : 'short'), ...same, touched: true });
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
/** Czy zasiłek brał ktoś jeszcze: dopiero „Tak” otwiera dwie części druku. */
function relativesView(app: App, ctx: FieldContext): HTMLElement[] {
  const ses = () => app.session!, parts = () => (['rel1', 'rel2'] as const), box = h('div', { className: 'stack' }), known = () => relativesKnown(app.store.get(), careYear(ses().draft));
  const now = parts().some((p) => extraStarted(ses().draft, p)) ? 'yes' : ses().relatives ?? (known() ? 'yes' : null);
  const draw = (v: YesNo | null) => box.replaceChildren(...(v === 'yes' ? parts().map((id) => h('details', { className: 'card', open: extraStarted(ses().draft, id) }, h('summary', {}, titleOf(GROUP.get(id)!, false)), ...VIEWS[id](ctx)))
    : v === 'no' && known() ? [h('p', { className: 'note' }, tr('W dopisanych dniach jest zasiłek innego krewnego z tego roku. Liczy się do limitu i druk zapyta o tę osobę. Jeśli to pomyłka, popraw wpis: '), link(tr('Dni opieki'), '#/dni/dopisane'))] : []));
  draw(now);
  return [choice(questionTitle('krewni', false, careYear(ses().draft)), [['yes', tr('Tak')], ['no', tr('Nie')]], now, (v) => {
    if (v === 'no' && parts().some((p) => extraStarted(ses().draft, p))) app.setDraft({ extra: parts().reduce(clearExtra, ses().draft).extra });
    app.setSession({ ...ses(), touched: true, relatives: v }); draw(v);
  }, null, 'relatives').el, box];
}
/** Brak, którego walidator jeszcze nie widzi, bo bez dziecka albo rodzica nie ma o co pytać. */
function unanswered(app: App, q: Ask): boolean {
  const s = app.store.get(), ses = app.session!, c = check(app), child = s.children.find((x) => x.id === ses.draft.childId);
  if (q === 'rodzic' && !(child && (child.otherParentUnknown || s.parents.some((p) => p.id === child.otherParentId)))) return true;
  if (q === 'malzonek' && s.applicant.marital === null && !(child && isSpouse(child))) return true;
  if (q === 'krewni') return ses.relatives !== 'no' && !(['rel1', 'rel2'] as const).some((p) => extraStarted(ses.draft, p)) || missingFields(c.warnings, c.answers).some((m) => GROUPS_IN.krewni.includes(m.group.id));
  return missingFields(c.warnings, c.answers).some((m) => GROUPS_IN[q].includes(m.group.id));
}
/** Gdzie jesteś: części kreatora i numer pytania. */
function progress(app: App, q: Ask): HTMLElement {
  const ses = app.session!, list = questions(app.store.get(), ses, q);
  if (ses.path === 'short') return h('p', { className: 'progress' }, h('strong', {}, tr`Krok ${1} z ${2}`), h('span', {}, tr('Dalej: sprawdzenie druku')));
  const here = PARTS.findIndex(([, all]) => all.includes(q));
  return h('div', { className: 'progress' }, h('strong', {}, tr`Pytanie ${list.indexOf(q) + 1} z ${list.length - 1}`),
    h('ol', { className: 'parts-bar' }, ...PARTS.flatMap(([name, all], i) => (all.some((x) => list.includes(x)) ? [h('li', { className: i < here ? 'past' : i === here ? 'now' : '', 'aria-current': i === here ? 'step' : undefined }, name)] : []))));
}

/** Samo pytanie; strona startowa używa pierwszego razem z opisem aplikacji. */
export function stepForm(app: App, step: Ask): HTMLElement {
  const ses = app.session!, kin = ses.draft.kind === 'relative', long = ses.path !== 'short';
  const box = h('div', { className: SOLO.includes(step) ? 'stack solo' : 'stack' }), days = h('div', { className: 'stack' }), told = h('ul', { className: 'warnings' }), extra = h('div', { 'aria-live': 'polite', className: 'stack' }, days, told), root = h('div', { className: 'step' });
  const ctx: FieldContext = { app, live: (fn) => { fn(); app.live(fn); } };
  if (step === 'dni') box.append(...[carePick(app), childPick(app), ses.payer ? null : payerPicker(app, () => app.refresh())].filter((x) => x !== null), ...(long ? daysView : VIEWS.period)(ctx));
  else if (step === 'powod') box.append(h('section', { className: 'card' }, ...reasonView(ctx)));
  else if (step === 'krewni') box.append(...relativesView(app, ctx));
  else for (const id of GROUPS_IN[step]) box.append(h('section', { className: 'card', 'aria-label': titleOf(GROUP.get(id)!, kin) }, ...VIEWS[id](ctx)));
  const reset = tip(button(tr('Zacznij od nowa'), () => app.restart(), 'btn quiet reset'), TIPS.restart);
  ctx.live(() => { reset.hidden = !unfinished(app.session); });
  const noDays = () => step === 'dni' && check(app).warnings.some((w) => w.code === 'period-missing');
  const where = h('div', {}), count = () => where.replaceChildren(progress(app, step));
  const jump = long && step !== 'dni' ? h('p', { className: 'skip-all' }, link(tr('Przejdź od razu do druku'), hashOf({ page: 'step', step: PRINT })), h('small', {}, tr(' Brakujące pola uzupełnisz na nim.'))) : null;
  const mark = () => {
    const c = check(app), tried = app.session!.tried.includes(step);
    if (step === 'dni') {
      const list = c.warnings.filter((w) => w.field && GROUPS_IN.dni.includes(groupOf(w.field).id) && (tried || !isMissing(w, c.answers) && w.code !== 'date-invalid'));
      days.replaceChildren(...counter(c)); days.hidden = !days.firstChild; redraw(told, list, () => list.map((w) => warningItem(w)));
      go.textContent = tried && noDays() ? tr('Kontynuuj bez dni') : tr('Dalej');
      return;
    }
    markFields(root, c, tried); count();
    const special = step === 'powod' && !!app.session!.special, skip = special || unanswered(app, step);
    go.textContent = special ? tr('To jednak zwykły zasiłek, dalej') : skip ? tr('Pomiń na razie') : tr('Dalej');
    go.classList.toggle('primary', !skip);
    // Tego wniosku strona nie wypełni, więc nie prowadzimy na skróty do zwykłego druku.
    if (jump) jump.hidden = special;
  };
  const back = prevStep(app.store.get(), ses, step);
  // Bez dat pierwsze kliknięcie tylko o nich przypomina, a drugie przechodzi dalej.
  const go = button(tr('Dalej'), () => {
    const now = app.session!, remind = noDays() && !now.tried.includes('dni');
    app.setSession({ ...now, special: false, touched: now.touched || (!remind && !now.recordId), tried: [...new Set([...now.tried, step])] });
    if (remind) { mark(); root.querySelector<HTMLInputElement>('input[type=date]')?.focus(); return; }
    app.go(nextStep(app.store.get(), app.session!, step));
  }, 'btn primary big next');
  root.append(where, box, extra, h('div', { className: 'actions between' }, back ? link(tr('Wstecz'), hashOf(back), 'btn') : h('span'), go));
  root.append(h('div', { className: 'actions between after' }, reset, jump));
  count(); app.live(mark); mark();
  root.addEventListener('focusout', () => afterPress(mark));
  return root;
}
export function renderStep(root: HTMLElement, app: App, step: Ask) {
  const kin = app.session!.draft.kind === 'relative', lead = (kin && KIN_LEAD[step]) || TEXT[step].lead;
  root.append(h('div', { className: 'narrow' }, h('h1', {}, questionTitle(step, kin, careYear(app.session!.draft))), correctingNote(app.session!), lead ? h('p', { className: 'lead' }, lead) : null, stepForm(app, step)));
}
