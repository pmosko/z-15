import { buildAnswers, careYear, childOf, newDraft, resolve } from '../domain/answers';
import { formatPl, yearOf } from '../domain/dates';
import { birthDateOf } from '../domain/identifiers';
import { LIMITS, usage, zeroDays } from '../domain/ledger';
import { limitCheck, withoutRecord } from '../domain/limits';
import { firstDay, saveRecord, sharesDay } from '../domain/records';
import type { ApplicationRecord, Draft, Row, RowDays, State, Warning, YesNo } from '../domain/types';
import { fileName } from '../pdf/fill-name';
import { validate } from '../validators/index';
import { ZUS_PAGE, freshSession, newId, ready, today, type App } from './app';
import { areaField, button, choice, h, textField } from './dom';
import { download, makePdf } from './pdf';

const YES_NO: [YesNo, string][] = [['yes', 'Tak'], ['no', 'Nie']];
const ROW_LABEL: Record<Row, string> = { a: 'na dzieci do 14 lat', b: 'na dziecko od 14 lat lub inną chorą osobę', c: 'na dziecko z orzeczeniem (wiersz trzeci druku)' };
export const ATTACHMENTS = [
  'chore dziecko: nic, jeśli zwolnienie jest elektroniczne; przy zwolnieniu z zagranicy samo zaświadczenie',
  'zamknięty żłobek, przedszkole lub szkoła: Twoje oświadczenie',
  'chora niania lub dzienny opiekun: oświadczenie albo zaświadczenie lekarskie opiekuna',
  'poród, choroba lub szpital drugiego rodzica: zaświadczenie lekarskie',
  'izolacja dziecka: decyzja',
  'dziecko z orzeczeniem od 14 lat (zdrowe: od 8 lat): orzeczenie',
];

export function daysInputs(value: RowDays, commit: (d: RowDays) => void, whose: string): HTMLElement {
  const days = { ...value };
  return h('div', { className: 'grid' }, ...(['a', 'b', 'c'] as Row[]).map((r) =>
    textField(`${whose}: dni ${ROW_LABEL[r]}`, days[r] ? String(days[r]) : '', (v) => { days[r] = v.trim() === '' ? 0 : Number(v.replace(',', '.')); if (Number.isNaN(days[r])) days[r] = -1; commit({ ...days }); }, { inputMode: 'numeric' })));
}

export function renderNew(root: HTMLElement, app: App) {
  const s0 = app.store.get();
  if (!ready(s0)) {
    root.append(h('section', { className: 'card intro' }, h('h2', {}, 'Zacznij od danych'),
      h('p', {}, 'Wpisz raz swoje dane, płatnika i dzieci. Potem wniosek to wybór dziecka i dni. Wszystko zostaje w tej przeglądarce.'),
      button('Uzupełnij dane', () => app.go('data'), 'btn primary')));
    return;
  }
  if (!app.session || !childOf(s0, app.session.draft)) app.session = freshSession(newDraft(s0, s0.children[0]!.id, today()));
  const ses = app.session;
  if (ses.draft.periods.length === 0) ses.draft.periods = [{ from: '', to: '', zla: '' }];

  const live: (() => void)[] = [], done = h('div', { 'aria-live': 'polite' });
  const note = h('p', { className: 'note' }, `Poprawiasz wcześniejszy wniosek. Nowy go zastąpi, a dni policzą się raz.${ses.payer ? ` Wniosek zostaje z płatnikiem ${ses.payer.name || 'z tamtego dnia'}.` : ''}`);
  const set = (o: Partial<Draft>) => { ses.draft = { ...ses.draft, ...o }; update(); };
  /** Dane, na których liczymy: bez poprawianego wniosku i z jego płatnikiem. */
  const st = (): State => { const s = withoutRecord(withoutRecord(app.store.get(), ses.recordId), ses.corrects); return ses.payer ? { ...s, payer: ses.payer } : s; };
  /** Do obliczeń nie bierzemy zupełnie pustych okresów. */
  const effective = (): Draft => ({ ...ses.draft, periods: ses.draft.periods.filter((p) => p.from || p.to) });

  // Dziecko
  const childPick = choice('Na które dziecko?', s0.children.map((c) => [c.id, c.firstName || 'bez imienia'] as [string, string]), ses.draft.childId, (id) => {
    // Inne dziecko to zawsze nowy wniosek. Numer zwolnienia należy do poprzedniego dziecka.
    const old = ses.draft;
    app.session = freshSession({ ...newDraft(app.store.get(), id, old.date), periods: old.periods.map((p) => ({ ...p, zla: '' })), household: old.household, householdDays: old.householdDays, notes: old.notes });
    app.refresh();
  });

  // Okres
  const periods = h('div', { className: 'periods' });
  const drawPeriods = () => {
    periods.replaceChildren(...ses.draft.periods.map((p, i) => {
      const change = (o: Partial<typeof p>) => set({ periods: ses.draft.periods.map((x, j) => (j === i ? { ...x, ...o } : x)) });
      const n = ses.draft.periods.length > 1 ? ` (${i + 1})` : '';
      const from = textField(`Od${n}`, p.from, (v) => {
        const current = ses.draft.periods[i]!, follow = !current.to || current.to === current.from;
        change({ from: v, ...(follow ? { to: v } : {}) });
        if (follow) (to.querySelector('input') as HTMLInputElement).value = v;
      }, { type: 'date' });
      const to = textField(`Do${n}`, p.to, (v) => change({ to: v }), { type: 'date' });
      return h('div', { className: 'period' }, from, to, textField(`Seria i numer zwolnienia${n}`, p.zla, (v) => change({ zla: v }), { hint: 'Jeśli pamiętasz' }),
        ses.draft.periods.length > 1 && button('Usuń okres', () => { set({ periods: ses.draft.periods.filter((_, j) => j !== i) }); drawPeriods(); }, 'btn quiet'));
    }), button('+ Kolejny okres', () => { set({ periods: [...ses.draft.periods, { from: '', to: '', zla: '' }] }); drawPeriods(); }, 'btn quiet'));
  };
  drawPeriods();

  // Odpowiedzi
  const disability = choice('Czy dziecko ma orzeczenie o znacznym stopniu niepełnosprawności albo orzeczenie ze wskazaniem stałej opieki?', YES_NO, ses.draft.disability, (v) => set({ disability: v }));
  const householdDays = textField('W które dni domownik może się zająć dzieckiem?', ses.draft.householdDays, (v) => set({ householdDays: v }), { hint: 'Np. 09.01.2027', wide: true });
  const household = choice('Czy jest domownik, który może zapewnić opiekę?', YES_NO, ses.draft.household, (v) => set({ household: v }),
    h('details', {}, h('summary', {}, 'Kto się nie liczy jako domownik?'), h('p', {}, 'Osoba chora, całkowicie niezdolna do pracy, niesprawna ze względu na wiek, odpoczywająca po nocnej zmianie, prowadząca działalność albo niezobowiązana prawnie do opieki, która jej odmawia. Wtedy zaznacz Nie.')));
  const shared = choice('Czy mieszkasz we wspólnym gospodarstwie z dzieckiem powyżej 14 lat, na które składasz wniosek?', YES_NO, null, (v) => set({ shared: v }), h('small', {}, 'Dla młodszego dziecka zostaw Nie.'));
  const payer = choice('Czy w tym roku zmieniłeś płatnika składek (pracodawcę)?', [['unchanged', 'Nie zmieniałem'], ['no', 'Zmieniłem, zasiłku nie brałem'], ['yes', 'Zmieniłem i brałem zasiłek']], null, (v) => set({ payerChange: v, previousPayerDays: null }),
    h('small', {}, 'NIE na druku znaczy: zmieniłem płatnika, ale u poprzedniego nie brałem zasiłku.'));
  const payerDays = h('div'), parentBox = h('div'), parentDays = h('div');
  const parent = choice('', YES_NO, null, (v) => { set({ parentReceived: v, parentDays: v === 'no' ? zeroDays() : null }); });

  live.push(() => {
    const s = st(), d = resolve(s, effective()), child = childOf(s, d), year = careYear(effective());
    householdDays.hidden = d.household !== 'yes';
    shared.set(d.shared); payer.set(d.payerChange); parent.set(d.parentReceived);
    const p = child && !child.otherParentUnknown ? s.parents.find((x) => x.id === child.otherParentId) : undefined;
    parentBox.hidden = !p;
    if (p) parent.el.querySelector('legend')!.textContent = `Czy w ${year} r. zasiłek opiekuńczy był wypłacony drugiemu rodzicowi${p.firstName ? ` (${p.firstName})` : ''}?`;
    toggleDays(payerDays, d.payerChange === 'yes', () => daysInputs(d.previousPayerDays ?? zeroDays(), (v) => set({ previousPayerDays: v }), 'Poprzedni płatnik'), JSON.stringify(ses.draft.previousPayerDays === null ? d.previousPayerDays : 'własne'));
    toggleDays(parentDays, !!p && d.parentReceived === 'yes', () => daysInputs(d.parentDays ?? zeroDays(), (v) => set({ parentReceived: 'yes', parentDays: v }), 'Drugi rodzic'), JSON.stringify(ses.draft.parentDays === null ? d.parentDays : 'własne'));
  });
  parentBox.append(parent.el, parentDays);

  const kind = choice('Dziecko w tych dniach jest', [['sick', 'chore'], ['healthy', 'zdrowe (np. zamknięte przedszkole)']], ses.draft.kind, (v) => set({ kind: v }));

  // Podsumowanie
  const counter = h('div', { className: 'counter' }), list = h('ul', { className: 'warnings' }), status = h('p', { role: 'status', className: 'status' });
  const create = h('button', { type: 'button', className: 'btn primary big', onclick: () => void submit() });
  let fitWarnings: Warning[] = [], timer = 0, run = 0;
  live.push(() => {
    const s = st(), d = effective();
    const answers = buildAnswers(s, d);
    const found = [...validate({ state: s, draft: d, answers, today: today(), replacesId: null }), ...fitWarnings];
    counter.replaceChildren(...drawCounter(s, d));
    list.replaceChildren(...found.map((w) => h('li', { className: w.level, 'data-code': w.code }, w.message,
      ['spouse-not-parent', 'other-relative'].includes(w.code) && h('a', { href: ZUS_PAGE, target: '_blank', rel: 'noopener noreferrer' }, ' Druk na stronie ZUS'))));
    const n = found.filter((w) => w.level === 'warning').length;
    create.textContent = n ? `Utwórz mimo ostrzeżeń: ${n}` : repeats() ? 'Utwórz PDF ponownie' : 'Utwórz PDF';
    // Długość tekstów zna dopiero sam druk, więc sprawdzamy go w tle.
    clearTimeout(timer); const mine = ++run;
    timer = window.setTimeout(async () => {
      const w = await makePdf(answers).then((r) => r.warnings, () => []);
      if (mine === run && JSON.stringify(w) !== JSON.stringify(fitWarnings)) { fitWarnings = w; update(); }
    }, 500);
  });
  /** Po utworzeniu PDF zmiana na zupełnie inne dni to nowy wniosek, a nie poprawka tego samego. */
  const repeats = () => { const r = app.store.get().applications.find((x) => x.id === ses.recordId); return !!r && sharesDay(r.draft, effective()); };
  const update = () => {
    if (ses.recordId && firstDay(ses.draft) && !repeats()) { if (ses.payer) ses.draft.payerChange = null; Object.assign(ses, { recordId: null, corrects: null, payer: null }); done.replaceChildren(); }
    note.hidden = !ses.corrects || !!ses.recordId;
    live.forEach((f) => f());
  };

  async function submit() {
    create.disabled = true; status.textContent = 'Tworzę PDF…';
    try {
      const s = st(), d = effective(), answers = buildAnswers(s, d), child = childOf(s, d)!;
      const { pdf, warnings: late } = await makePdf(answers);
      if (late.length && JSON.stringify(late) !== JSON.stringify(fitWarnings)) {
        fitWarnings = late; update();
        status.textContent = 'Nie wszystko zmieściło się na druku. Sprawdź ostrzeżenie i kliknij jeszcze raz.';
        return;
      }
      download(pdf as Uint8Array<ArrayBuffer>, fileName(firstDay(d), child.firstName), 'application/pdf');
      const id = ses.recordId ?? newId();
      const rec: ApplicationRecord = { id, draft: d, payer: { ...s.payer }, parentId: child.otherParentUnknown ? null : child.otherParentId, childBirthDate: birthDateOf(child.identity), childName: `${child.firstName} ${child.lastName}`.trim(), answers, createdAt: new Date().toISOString(), replacedBy: null };
      const ok = app.save((x) => ({ ...saveRecord(x, rec, ses.corrects), ...remembered(x, d, !!ses.payer) }));
      if (!ok) { app.notify('PDF się pobrał, ale wniosek nie trafił do historii, bo dane zmieniły się w innej karcie. Utwórz PDF jeszcze raz.'); return; }
      ses.recordId = id;
      void navigator.storage?.persist?.();
      status.replaceChildren(); done.replaceChildren(drawDone(app, !!ses.corrects)); update();
      done.scrollIntoView({ block: 'nearest' });
    } catch (e) {
      console.error(e); status.textContent = 'Nie udało się utworzyć PDF. Odśwież stronę i spróbuj ponownie. Tego wniosku nie ma jeszcze w historii.';
    } finally { create.disabled = false; }
  }

  root.append(
    note,
    h('section', { className: 'card' }, h('h2', {}, 'Dziecko i dni opieki'), childPick.el, periods),
    h('section', { className: 'card' }, h('h2', {}, 'Odpowiedzi na druk'), h('p', { className: 'lead' }, 'Podpowiedziane z Twoich danych. Sprawdź je, bo podpisujesz je jako swoje oświadczenie.'),
      disability.el, household.el, householdDays, shared.el, payer.el, payerDays, parentBox,
      h('details', { className: 'more', open: !!ses.draft.notes || ses.draft.kind === 'healthy' }, h('summary', {}, 'Więcej: zdrowe dziecko, uwagi'), kind.el, areaField('Uwagi na druku', ses.draft.notes, (v) => set({ notes: v })))),
    h('section', { className: 'card finish' }, h('h2', {}, 'Sprawdź i utwórz'), counter, list,
      h('div', { className: 'finish-row' }, textField('Data wniosku', ses.draft.date, (v) => set({ date: v }), { type: 'date' }), create), status, done),
    h('div', { className: 'after' }, button('Zacznij od nowa', () => { app.session = null; app.refresh(); }, 'btn quiet')),
  );
  update();
}

function toggleDays(box: HTMLElement, on: boolean, make: () => HTMLElement, version = '') {
  if (!on) { box.replaceChildren(); delete box.dataset.v; return; }
  if (box.dataset.v !== version && !(box.dataset.v !== undefined && box.contains(document.activeElement))) box.replaceChildren(make());
  box.dataset.v = version;
}
/** Co zapamiętać na przyszłość. Poprawka starego wniosku nie zmienia ustawień dla nowych. */
function remembered(s: State, d: Draft, correcting: boolean): Partial<State> {
  if (correcting) return {};
  const year = careYear(d), v = d.payerChange;
  return {
    children: s.children.map((c) => (c.id === d.childId && d.disability ? { ...c, lastDisabilityAnswer: d.disability } : c)),
    payerChange: v === 'yes' || v === 'no' ? { year, answer: v } : v === 'unchanged' && s.payerChange?.year === year ? null : s.payerChange,
  };
}
function drawCounter(s: State, d: Draft): HTMLElement[] {
  const checks = limitCheck(s, d), year = yearOf(today()), used = usage(s, year).all.total;
  const years = checks.length ? checks : [{ year, usedBefore: used, after: used, accepted: 0, over: 0, ceiling: LIMITS.total as 60 }];
  return years.map((y) => {
    const u = usage(s, y.year), after = y.after;
    const who = [`Ty ${u.me.total}`, `drugi rodzic ${u.parent.total}`, ...(u.other.total ? [`inni ${u.other.total}`] : [])].join(' + ');
    return h('div', { className: y.over ? 'year over' : 'year' }, h('strong', {}, String(y.year)), h('span', {}, `Dotąd: ${who}`), h('span', { className: 'total' }, `Z tym wnioskiem: ${after} z ${y.ceiling} dni`),
      h('progress', { max: y.ceiling, value: Math.min(after, y.ceiling), 'aria-label': `Wykorzystane dni w ${y.year} r.` }));
  });
}
function drawDone(app: App, corrected: boolean): HTMLElement {
  return h('div', { className: 'done' }, h('h3', {}, 'PDF gotowy'),
    h('p', {}, 'Podpisz go na stronie 5 i dopisz odręcznie miejscowość, bo druk nie ma na nią pola. Możesz też podpisać cały plik elektronicznie.'),
    corrected && h('p', {}, 'Jeśli poprzednia wersja trafiła już do płatnika, daj mu znać o zmianie.'),
    h('details', {}, h('summary', {}, 'Jakie załączniki?'), h('ul', {}, ...ATTACHMENTS.map((a) => h('li', {}, a))), h('p', {}, 'Gdy zasiłek wypłaca ZUS, pracodawca dołącza zaświadczenie Z-3.')),
    h('p', {}, 'Wniosek jest w historii. ', button('Pokaż historię', () => app.go('history'), 'btn quiet')));
}
export const describePeriods = (d: Draft) => d.periods.map((p) => (p.to && p.to !== p.from ? `${formatPl(p.from)}–${formatPl(p.to)}` : formatPl(p.from))).join(', ');
