import { days, tr } from '../i18n';
import { reuse } from '../domain/answers';
import { formatPl, yearOf } from '../domain/dates';
import { kids } from '../domain/family';
import { LIMITS, childBirth, draftDays, usage, zeroDays } from '../domain/ledger';
import { deleteRecord, firstDay } from '../domain/records';
import type { ApplicationRecord, Draft, ManualEntry, Row, State } from '../domain/types';
import { doubtful } from '../store/transfer';
import { newId, today, type App } from './app';
import { downloadAgain } from './create';
import { button, choice, confirmButton, h, numberField, selectField, textField, tip } from './dom';
import { familyList } from './profiles';
import { TIPS } from './tips';
import { daysInputs } from './fields/answers';
import { PRINT } from './router';
import { sessionFor } from './session';

const WHO = { me: tr('Ty'), parent: tr('drugi rodzic'), other: tr('inny członek rodziny') } as const;
const start = (r: ApplicationRecord) => firstDay(r.draft);
/** Poprawka zostaje przy odpowiedzi o pracodawcy, która poszła na druk; resztę liczymy od nowa z danych. */
const toCorrect = (r: ApplicationRecord): Draft => ({ ...r.draft, date: today(), payerChange: r.draft.payerChange ?? (['unchanged', 'no', 'yes'] as const).find((v) => r.answers.checks.includes(`decl.payer.${v}`)) ?? null });
const total = (d: { a: number; b: number; c: number }) => d.a + d.b + d.c;
export const describePeriods = (d: Draft) => d.periods.filter((p) => p.from || p.to).map((p) => (p.to && p.to !== p.from ? `${formatPl(p.from)}–${formatPl(p.to)}` : formatPl(p.from))).join(', ');
/** Bez dziecka w danych nie ma czego wpisać na druk; zostaje pobranie starego PDF. */
export const canCorrect = (s: State, r: ApplicationRecord) => r.draft.childId === '' || s.children.some((c) => c.id === r.draft.childId);
export const correct = (app: App, r: ApplicationRecord) => app.begin({ ...sessionFor(toCorrect(r)), step: PRINT, corrects: r.id, payer: { ...r.payer }, parentId: r.parentId }, { page: 'step', step: PRINT });

export function renderCare(root: HTMLElement, app: App) {
  const s = app.store.get(), unsure = new Set(doubtful(s).map((m) => m.id));
  const years = [...new Set([yearOf(today()), ...s.applications.flatMap((r) => r.draft.periods.flatMap((p) => [yearOf(p.from), yearOf(p.to)])), ...s.manual.map((m) => (m.period ? yearOf(m.period.from) : m.year))])].filter((y) => y > 1900).sort((a, b) => b - a);
  root.append(h('h1', {}, tr('Dni opieki')), h('section', { className: 'card' }, h('h2', {}, tr('Wykorzystane dni')),
    h('table', {}, h('thead', {}, h('tr', {}, ...[tr('Rok'), tr('Ty'), tr('Drugi rodzic'), tr('Inni'), tr('Razem')].map((t) => h('th', { scope: 'col' }, t)))),
      h('tbody', {}, ...years.map((y) => { const u = usage(s, y); return h('tr', {}, h('th', { scope: 'row' }, String(y)), ...[u.me, u.parent, u.other, u.all].map((x) => h('td', {}, String(x.total)))); }))),
    h('p', { className: 'lead' }, tr`Cała rodzina ma razem ${LIMITS.total} dni w roku kalendarzowym. Na dzieci od 14 lat bez orzeczenia i inne chore osoby można z tego wykorzystać najwyżej ${LIMITS.b} dni. Jeśli w danym roku nikt nie opiekował się dzieckiem do 14 lat, limit to ${LIMITS.totalWithoutA} dni. Licznik tylko pomaga, rozstrzyga ZUS.`)));

  const records = [...s.applications].sort((a, b) => start(b).localeCompare(start(a)));
  root.append(h('section', { className: 'card' }, h('h2', {}, tr('Wnioski')),
    records.length ? h('ul', { className: 'entries' }, ...records.map((r) => h('li', { className: r.replacedBy ? 'replaced' : '' },
      h('div', {}, h('strong', {}, r.childName || (r.draft.kind === 'relative' ? tr('osoba pod opieką') : tr('dziecko'))), h('span', {}, describePeriods(r.draft)), h('span', { className: 'muted' }, r.replacedBy ? tr('zastąpiony, nie liczy się') : tr`${days(draftDays(r.draft, childBirth(s, r)).length)} · wniosek z ${formatPl(r.draft.date)}`)),
      h('div', { className: 'actions' },
        s.children.some((c) => c.id === r.draft.childId) && tip(button(tr('Użyj ponownie'), () => app.begin(sessionFor(reuse(app.store.get(), r.id, today())), { page: 'step', step: 'dni' }), 'btn quiet'), TIPS.reuse),
        !r.replacedBy && canCorrect(s, r) && tip(button(tr('Popraw'), () => correct(app, r), 'btn quiet'), TIPS.correct),
        tip(button('PDF', () => void downloadAgain(app, r), 'btn quiet'), TIPS.pdf),
        tip(confirmButton(tr('Usuń'), tr('Na pewno usunąć?'), () => { app.save((x) => deleteRecord(x, r.id)); app.refresh(); }), TIPS.remove)))))
      : h('p', { className: 'muted' }, tr('Tu pojawią się utworzone wnioski.'))));

  const family = familyList(app); if (family) root.append(family);
  root.append(h('section', { className: 'card' }, h('h2', { id: 'dopisane' }, tr('Dni spoza tej strony')),
    h('p', { className: 'lead' }, tr('Dopisz dni drugiego rodzica, innych członków rodziny albo własne, z wniosków zrobionych bez tej strony. Nie wpisuj dodatkowego zasiłku na noworodka (do 56 dni).')),
    s.manual.length ? h('ul', { className: 'entries' }, ...s.manual.map((m) => manualItem(app, m, unsure.has(m.id)))) : null,
    h('details', { className: 'more', open: false }, h('summary', {}, tr('Dopisz dni')), manualForm(app))));
}
function manualItem(app: App, m: ManualEntry, unsure: boolean): HTMLElement {
  const s = app.store.get(), name = m.who === 'parent' ? s.parents.find((p) => p.id === m.personId)?.firstName || WHO.parent : m.label || WHO[m.who];
  const what = m.period ? `${formatPl(m.period.from)}–${formatPl(m.period.to)}` : tr`${days(total(m.days))} w ${m.year} r.`;
  const li = h('li', {}), change = button(tr('Zmień'), () => {
    const form = manualForm(app, m, () => { view(); change.focus(); });
    li.className = 'editing'; li.replaceChildren(form); form.querySelector<HTMLElement>('select')?.focus();
  }, 'btn quiet');
  change.setAttribute('aria-label', tr`Zmień: ${name}, ${what}`); change.dataset.entry = m.id;
  const view = () => { li.className = ''; li.replaceChildren(
    h('div', {}, h('strong', {}, name), h('span', {}, what), m.atPreviousPayer && h('span', { className: 'muted' }, tr('u poprzedniego pracodawcy')), unsure && h('small', { className: 'need' }, tr('Ta osoba ma też wnioski z tego roku. Jeśli to te same dni, usuń ten wpis.'))),
    h('div', { className: 'actions' }, change, confirmButton(tr('Usuń'), tr('Na pewno usunąć?'), () => { app.save((x) => ({ ...x, manual: x.manual.filter((e) => e.id !== m.id) })); app.refresh(); }))); };
  view();
  return li;
}

/** Nowy wpis albo zmiana `old`: wtedy zapis podmienia go w tym samym miejscu. */
function manualForm(app: App, old?: ManualEntry, cancel?: () => void): HTMLElement {
  const s = app.store.get(), firstParent = s.parents[0];
  let e: ManualEntry = old ?? { id: newId(), who: firstParent ? 'parent' : 'me', personId: firstParent?.id ?? null, childId: null, label: '', year: yearOf(today()), days: zeroDays(), period: null, row: 'a', lastDay: null, atPreviousPayer: false };
  const box = h('div'), error = h('p', { role: 'alert', className: 'status' });
  const draw = () => {
    const who: [string, string][] = [...s.parents.map((p) => [`p:${p.id}`, tr`${p.firstName || tr('Drugi rodzic')} (drugi rodzic)`] as [string, string]), ['me', tr('Ja')], ['other', tr('Inny członek rodziny')]];
    const current = e.who === 'parent' ? `p:${e.personId}` : e.who;
    // Osoby albo dziecka z dawnego wpisu może już nie być w danych.
    if (!who.some(([v]) => v === current)) who.unshift([current, WHO.parent]);
    const about = e.row === 'a' && kids(s.children).some((c) => c.id === e.childId) ? `a:${e.childId}` : `${e.row}:`;
    box.replaceChildren(h('div', { className: 'manual' },
      selectField(tr('Kto brał zasiłek?'), current, who, (v) => { e = v.startsWith('p:') ? { ...e, who: 'parent', personId: v.slice(2), atPreviousPayer: false } : { ...e, who: v as 'me' | 'other', personId: null }; draw(); }),
      e.who === 'other' && textField(tr('Kto to?'), e.label, (v) => { e = { ...e, label: v }; }, { hint: tr('Np. babcia') }),
      choice(tr('Co wiesz o tych dniach?'), [['dates', tr('Znam daty')], ['number', tr('Znam tylko liczbę')]], e.period ? 'dates' : 'number', (v) => { e = { ...e, period: v === 'dates' ? { from: '', to: '', zla: '' } : null }; draw(); }).el,
      ...(e.period ? [
        h('div', { className: 'grid' }, textField(tr('Pierwszy dzień'), e.period.from, (v) => { e = { ...e, period: { ...e.period!, from: v } }; }, { type: 'date' }), textField(tr('Ostatni dzień'), e.period.to, (v) => { e = { ...e, period: { ...e.period!, to: v } }; }, { type: 'date' })),
        selectField(tr('Na kogo był zasiłek?'), about, [...kids(s.children).map((c) => [`a:${c.id}`, tr`${c.firstName} (do 14 lat)`] as [string, string]), ['a:', tr('inne dziecko do 14 lat')], ['b:', tr('dziecko od 14 lat lub inna chora osoba')], ['c:', tr('dziecko z orzeczeniem (chore od 14 lat, zdrowe od 8 lat)')]], (v) => { const [row, id] = v.split(':') as [Row, string]; e = { ...e, row, childId: id || null }; }),
      ] : [numberField(tr('Rok'), String(e.year), [4], (v) => { e = { ...e, year: Number(v) }; }), daysInputs(e.days, (d) => { e = { ...e, days: d }; }, tr('Ile to było dni?'))]),
      e.who === 'me' && h('label', { className: 'option' }, h('input', { type: 'checkbox', checked: e.atPreviousPayer, onchange: (ev: Event) => { e = { ...e, atPreviousPayer: (ev.target as HTMLInputElement).checked }; } }), h('span', {}, tr('To było u poprzedniego pracodawcy'))),
      h('div', { className: 'actions' }, button(old ? tr('Zapisz zmianę') : tr('Dopisz dni'), () => {
        const bad = e.period ? !e.period.from || !e.period.to || e.period.to < e.period.from : total(e.days) <= 0 || Object.values(e.days).some((d) => d < 0 || !Number.isInteger(d)) || !(e.year > 1999 && e.year < 2101);
        if (bad) { error.textContent = e.period ? tr('Podaj poprawny pierwszy i ostatni dzień.') : tr('Podaj rok i co najmniej jeden dzień (liczby całkowite).'); return; }
        const entry = e.period ? { ...e, year: yearOf(e.period.from), days: zeroDays() } : e;
        app.save((x) => ({ ...x, manual: old ? x.manual.map((m) => (m.id === old.id ? entry : m)) : [...x.manual, entry] })); app.refresh();
        document.querySelector<HTMLElement>(`[data-entry="${entry.id}"]`)?.focus();
      }, 'btn primary'), cancel && button(tr('Anuluj'), cancel)), error));
  };
  if (!old && e.who === 'parent') e = { ...e, childId: kids(s.children)[0]?.id ?? null };
  draw();
  return box;
}
