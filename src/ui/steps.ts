import { tr } from '../i18n';
import { newDraft } from '../domain/answers';
import { yearOf } from '../domain/dates';
import { clearExtra, extraStarted } from '../domain/extra';
import { inCare, isSpouse } from '../domain/family';
import { careYear, relativesKnown } from '../domain/ledger';
import type { YesNo } from '../domain/types';
import { today, type App } from './app';
import { check, counter, markFields, warningItem } from './check';
import { afterPress, button, choice, h, link, redraw, tip, uid } from './dom';
import { TIPS } from './tips';
import { VIEWS, type FieldContext } from './fields/index';
import { HOME_CHILD, HOME_KIN, askPayer } from './fields/answers';
import { daysView, newbornNote } from './fields/period';
import { groupOf, isMissing, missingFields, GROUP, type GroupId, titleOf } from './groups';
import { payerPicker } from './profiles';
import { nextStep, prevStep, questions } from './questions';
import { PRINT, hashOf, type Step } from './router';
import { ready, sessionFor, startSession, unfinished, type Session } from './session';

type Ask = Exclude<Step, 'druk'>;
/** Części druku, o które pyta ekran. Widoki są te same co w okienkach na druku. */
const GROUPS_IN: Record<Ask, GroupId[]> = { kto: [], dni: ['period'], dziecko: ['child'], orzeczenie: ['disability'], domownik: ['household'], gospodarstwo: ['shared'], rodzic: ['parent'], 'rodzic-zasilek': ['parentCare'], malzonek: ['spouse'], krewni: ['rel1', 'rel2'], ty: ['me'], adres: ['address'], konto: ['account'], pracodawca: ['payer'], 'zmiana-pracodawcy': ['payerChange'] };
/** Tytuł jest pytaniem, więc powtórzony nad odpowiedziami zostaje tylko dla czytników ekranu. */
const SOLO: readonly Ask[] = ['kto', 'domownik', 'gospodarstwo', 'krewni', 'zmiana-pracodawcy'];
const PARTS: [string, Ask[]][] = [[tr('Opieka'), ['kto', 'dni']], [tr('Osoba'), ['dziecko', 'orzeczenie', 'domownik', 'gospodarstwo']], [tr('Rodzina'), ['rodzic', 'rodzic-zasilek', 'malzonek', 'krewni']], [tr('Ty'), ['ty', 'adres', 'konto']], [tr('Praca'), ['pracodawca', 'zmiana-pracodawcy']]];
const KEPT = tr('Te dane zostają w tej przeglądarce. Następnym razem nie trzeba ich wpisywać.');
/** Tytuł i objaśnienie; drugi tytuł jest dla osoby, która nie jest dzieckiem. */
const TEXT: Record<Ask, { title: string | ((year: number) => string); kin?: string; lead?: string }> = {
  kto: { title: tr('Kim się opiekujesz?') },
  dni: { title: tr('Za które dni chcesz dostać zasiłek?'), lead: tr('Liczą się dni kalendarzowe, więc także weekendy i święta.') },
  dziecko: { title: tr('Dziecko'), kin: tr('Osoba pod opieką'), lead: tr('Te dane trafią na druk. Zapamiętamy je, więc następnym razem wystarczy wybrać osobę.') },
  orzeczenie: { title: tr('Orzeczenie o niepełnosprawności'), lead: tr('Od odpowiedzi zależy limit dni, jeśli dziecko ma od 8 do 18 lat.') },
  domownik: { title: HOME_CHILD, kin: HOME_KIN, lead: tr('Jeśli mieszkasz tylko z dzieckiem, zaznacz „Nie”.') },
  gospodarstwo: { title: tr('Czy mieszkasz razem z tym dzieckiem?'), lead: tr('Druk pyta o to, gdy dziecko ma co najmniej 14 lat.') },
  rodzic: { title: tr('Drugi rodzic'), lead: tr('Druk prosi o dane obojga rodziców. Zapamiętamy je na następny raz.') },
  'rodzic-zasilek': { title: tr('Zasiłek drugiego rodzica'), lead: tr('Limit dni jest wspólny dla całej rodziny, więc druk pyta też o dni drugiego rodzica.') },
  malzonek: { title: tr('Mąż lub żona'), lead: tr('Jeśli to drugi rodzic dziecka, nie trzeba wpisywać danych jeszcze raz.') },
  krewni: { title: (y) => tr`Czy w ${y} r. ktoś jeszcze z rodziny dostał zasiłek opiekuńczy?`, lead: tr('Np. babcia, która opiekowała się tym samym dzieckiem. Nie chodzi o drugiego rodzica ani o małżonka.') },
  ty: { title: tr('Twoje dane'), lead: KEPT }, adres: { title: tr('Adres i telefon'), lead: KEPT }, konto: { title: tr('Konto do wypłaty'), lead: KEPT },
  pracodawca: { title: tr('Pracodawca'), lead: KEPT },
  'zmiana-pracodawcy': { title: askPayer, lead: tr('Dni wykorzystane u poprzedniego pracodawcy też liczą się do limitu.') },
};
/** Druk dotyczy roku opieki, a nie dzisiejszego: w styczniu to często rok poprzedni. */
export function questionTitle(q: Ask, kin = false, year = yearOf(today())): string { const { title, kin: other } = TEXT[q]; return (kin && other) || (typeof title === 'string' ? title : title(year)); }
const KIN_LEAD: Partial<Record<Ask, string>> = { malzonek: tr('Przy opiece nad kimś innym niż dziecko druk zawsze pyta o małżonka.'), krewni: tr('Np. Twoja siostra, która opiekowała się tą samą osobą. Nie chodzi o małżonka.'), domownik: tr('Jeśli nikt inny z Tobą nie mieszka, zaznacz „Nie”.') };

/** Sesja do pierwszego kroku, gdy żadnej nie ma. */
export function ensureSession(app: App) {
  const s = app.store.get();
  // Nieruszony wniosek zaczynamy od nowa, bo w międzyczasie mogły dojść dane.
  if (!app.session || (app.session.path === 'first' && !app.session.touched && !app.session.recordId)) app.session = startSession(s, inCare(s)[0]?.id ?? null, today());
}
function childPick(app: App): HTMLElement | null {
  const s = app.store.get(), ses = app.session!, people = inCare(s);
  if (ses.path === 'child') return null;
  if (!ready(s) || (people.length === 1 && ses.draft.childId === people[0]!.id)) {
    const only = ready(s) ? people[0] ?? null : null;
    return only && h('p', { className: 'lead' }, only.relative ? tr`Wniosek na osobę: ${only.firstName || tr('bez imienia')}` : tr`Wniosek na dziecko: ${only.firstName || tr('bez imienia')}`);
  }
  return choice(people.some((c) => c.relative) ? tr('Kogo dotyczy wniosek?') : tr('Na które dziecko?'), people.map((c) => [c.id, c.firstName || tr('bez imienia')] as [string, string]), ses.draft.childId, (id) => {
    // Inne dziecko to zawsze nowy wniosek. Numer zwolnienia należy do poprzedniego dziecka.
    // Przy poprawianiu to nadal ten sam wniosek, tylko z właściwym dzieckiem.
    const now = app.session!, old = now.draft, same = now.corrects && !now.recordId ? { corrects: now.corrects, payer: now.payer } : {};
    // Odpowiedź o domowniku przechodzi na inną osobę tylko wtedy, gdy ktoś ją tu zmienił, a nie gdy była podpowiedzią.
    const fresh = newDraft(app.store.get(), id, old.date), own = old.household !== newDraft(app.store.get(), old.childId, old.date).household && (old.kind === 'relative') === (fresh.kind === 'relative');
    app.setSession({ ...sessionFor({ ...fresh, periods: old.periods.map((p) => ({ ...p, zla: '' })), ...(own ? { household: old.household, householdDays: old.householdDays } : {}), kind: fresh.kind === 'relative' ? 'relative' : old.kind === 'relative' ? 'sick' : old.kind, notes: old.notes }, now.path === 'first' ? 'first' : 'short'), ...same, touched: true });
    app.refresh();
  }).el;
}

type Care = 'sick' | 'healthy' | 'newborn' | 'relative';
/** Pierwsze pytanie kreatora: kto i dlaczego. Tu też wychodzi na jaw jedyny przypadek, którego nie obsługujemy. */
function carePick(app: App): HTMLElement[] {
  const ses = () => app.session!, stop = h('div', { role: 'status' });
  const see = () => stop.replaceChildren(...(ses().special ? [h('div', { className: 'note' }, ...newbornNote())] : []));
  const kind = ses().draft.kind, now: Care = ses().special ? 'newborn' : kind === 'relative' || kind === 'healthy' ? kind : 'sick';
  see();
  const ask = choice<Care>(tr('Kim się opiekujesz?'), [['sick', tr('Chorym dzieckiem'), tr('Do 18 lat.')], ['healthy', tr('Zdrowym dzieckiem'), tr('Np. zamknięto przedszkole lub szkołę albo choruje niania. Także wtedy, gdy drugi rodzic, który zajmuje się dzieckiem, choruje, rodzi lub jest w szpitalu.')], ['newborn', tr('Noworodkiem do 8 tygodni'), tr('Gdy jego mama nie może się nim zająć, np. jest w szpitalu.')], ['relative', tr('Kimś innym z rodziny'), tr('Np. mężem, mamą, dorosłym dzieckiem albo wnukiem.')]], now, (v) => {
    const relative = v === 'relative', turned = relative !== (ses().draft.kind === 'relative');
    app.setSession({ ...ses(), special: v === 'newborn' });
    if (turned) turnTo(app, relative);
    if (!relative) app.setDraft({ kind: v === 'healthy' ? 'healthy' : 'sick' });
    see();
    // Inna osoba to inna lista pytań.
    if (turned) { app.refresh(); document.querySelector<HTMLInputElement>('[data-key="cared"] input:checked')?.focus(); }
  }, null, 'cared').el;
  ask.classList.add('tall');
  return [ask, stop];
}
/** Przejście między dzieckiem a kimś innym z rodziny. */
function turnTo(app: App, relative: boolean) {
  const { path, draft, made } = app.session!, now = app.store.get(), fresh = { kind: relative ? 'relative' as const : 'sick' as const, disability: null, shared: null, parentReceived: null, parentDays: null, household: null };
  // Osobę wpisaną w tym wniosku przestawiamy: imię i numery zostają, a pokrewieństwo i drugi rodzic są wtedy inne. Zapamiętanych nie ruszamy.
  const turns = draft.childId !== '' && draft.childId === made, known = path === 'first' ? inCare(now).find((c) => !!c.relative === relative) : undefined;
  if (turns) app.save((s) => ({ ...s, children: s.children.map((c) => { if (c.id !== draft.childId) return c; const { relative: _, ...rest } = c; return { ...rest, relationship: '', otherParentId: relative ? null : s.parents[0]?.id ?? null, otherParentUnknown: false, ...(relative ? { relative: true as const } : {}) }; }) }));
  app.setDraft({ ...fresh, childId: turns ? draft.childId : known?.id ?? '', ...(known && !turns ? { disability: known.lastDisabilityAnswer, household: known.lastHouseholdAnswer ?? null } : {}) });
}

export const correctingNote = (ses: Session) => (ses.corrects ? h('p', { className: 'note' }, tr`Poprawiasz wcześniejszy wniosek. Nowy go zastąpi, a dni policzą się raz.${!ses.payer ? '' : ses.payer.name ? tr` Pracodawca pozostaje taki jak w poprzednim wniosku: ${ses.payer.name}.` : tr(' Pracodawca pozostaje taki jak w poprzednim wniosku.')}`) : null);
/** Czy zasiłek brał ktoś jeszcze: dopiero „Tak” otwiera dwie części druku. */
function relativesView(app: App, ctx: FieldContext): HTMLElement[] {
  const ses = () => app.session!, parts = () => (['rel1', 'rel2'] as const), box = h('div', { className: 'stack' }), known = () => relativesKnown(app.store.get(), careYear(ses().draft));
  const now = parts().some((p) => extraStarted(ses().draft, p)) ? 'yes' : ses().relatives ?? (known() ? 'yes' : null);
  const draw = (v: YesNo | null) => box.replaceChildren(...(v === 'yes' ? [h('p', {}, tr('Kim ta osoba się opiekowała? Rozwiń właściwą część albo obie.')), ...parts().map((id) => h('details', { className: 'card', open: extraStarted(ses().draft, id) }, h('summary', {}, id === 'rel2' ? tr('Kimś innym z rodziny') : ses().draft.kind === 'relative' ? tr('Tą samą osobą') : tr('Tym samym dzieckiem')), ...VIEWS[id](ctx)))]
    : v === 'no' && known() ? [h('p', { className: 'note' }, tr('Masz już wpisany zasiłek innego członka rodziny z tego roku. Te dni liczą się do limitu, a druk zapyta o tę osobę. Jeśli to pomyłka, popraw wpis: '), link(tr('Dni opieki'), '#/dni/dopisane'))] : []));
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

/** Pytanie i odpowiedzi w jednej ramce. Strona startowa pokazuje pierwsze obok opisu aplikacji, więc ma ono tam niższy nagłówek. */
export function stepForm(app: App, step: Ask, level: 'h1' | 'h2' = 'h1'): HTMLElement {
  const ses = app.session!, kin = ses.draft.kind === 'relative', long = ses.path !== 'short';
  const box = h('div', { className: SOLO.includes(step) ? 'stack solo' : 'stack' }), days = h('div', { className: 'stack' }), told = h('ul', { className: 'warnings' }), extra = h('div', { 'aria-live': 'polite', className: 'stack' }, days, told), root = h('div', { className: 'step' });
  const ctx: FieldContext = { app, live: (fn) => { fn(); app.live(fn); } };
  if (step === 'dni') box.append(...[childPick(app), ses.payer ? null : payerPicker(app, () => app.refresh())].filter((x) => x !== null), ...(long ? daysView : VIEWS.period)(ctx));
  else if (step === 'kto') box.append(...carePick(app));
  else if (step === 'krewni') box.append(...relativesView(app, ctx));
  else for (const id of GROUPS_IN[step]) box.append(...VIEWS[id](ctx));
  const reset = tip(button(tr('Zacznij od nowa'), () => app.restart(), 'btn quiet reset'), TIPS.restart);
  ctx.live(() => { reset.hidden = !unfinished(app.session); });
  const noDays = () => step === 'dni' && check(app).warnings.some((w) => w.code === 'period-missing');
  const where = h('div', {}), count = () => where.replaceChildren(progress(app, step));
  const jump = long && step !== 'dni' && step !== 'kto' ? h('p', { className: 'skip-all' }, link(tr('Przejdź od razu do druku'), hashOf({ page: 'step', step: PRINT })), h('small', {}, tr(' Brakujące dane uzupełnisz na druku.'))) : null;
  const mark = () => {
    const c = check(app), tried = app.session!.tried.includes(step);
    if (step === 'dni') {
      const list = c.warnings.filter((w) => w.field && GROUPS_IN.dni.includes(groupOf(w.field).id) && (tried || !isMissing(w, c.answers) && w.code !== 'date-invalid'));
      days.replaceChildren(...counter(c)); days.hidden = !days.firstChild; redraw(told, list, () => list.map((w) => warningItem(w)));
      go.textContent = tried && noDays() ? tr('Kontynuuj bez dni') : tr('Dalej');
      return;
    }
    markFields(root, c, tried); count();
    const special = step === 'kto' && !!app.session!.special, skip = special || unanswered(app, step);
    go.textContent = special ? tr('Wypełnij zwykły wniosek') : skip ? tr('Pomiń na razie') : tr('Dalej');
    go.classList.toggle('primary', !skip);
  };
  const back = prevStep(app.store.get(), ses, step);
  // Bez dat pierwsze kliknięcie tylko o nich przypomina, a drugie przechodzi dalej.
  const go = button(tr('Dalej'), () => {
    const now = app.session!, remind = noDays() && !now.tried.includes('dni');
    app.setSession({ ...now, special: false, touched: now.touched || (!remind && !now.recordId && step !== 'kto'), tried: [...new Set([...now.tried, step])] });
    if (remind) { mark(); root.querySelector<HTMLInputElement>('input[type=date]')?.focus(); return; }
    app.go(nextStep(app.store.get(), app.session!, step));
  }, 'btn primary big next');
  const lead = (kin && KIN_LEAD[step]) || TEXT[step].lead, id = uid('q'), group = GROUPS_IN[step].length === 1 && step !== 'dni' ? titleOf(GROUP.get(GROUPS_IN[step][0]!)!, kin) : null;
  const title = h(level, { id }, questionTitle(step, kin, careYear(ses.draft)));
  root.append(where, correctingNote(ses) ?? '', h('section', { className: 'card ask-card', ...(group ? { 'aria-label': group } : { 'aria-labelledby': id }) }, title, lead ? h('p', { className: 'lead' }, lead) : null, box, step === 'dni' ? extra : null), h('div', { className: 'actions between' }, back ? link(tr('Wstecz'), hashOf(back), 'btn') : h('span'), go));
  root.append(h('div', { className: 'actions between after' }, reset, jump));
  count(); app.live(mark); mark();
  root.addEventListener('focusout', () => afterPress(mark));
  return root;
}
export const renderStep = (root: HTMLElement, app: App, step: Ask) => root.append(h('div', { className: 'narrow' }, stepForm(app, step)));
