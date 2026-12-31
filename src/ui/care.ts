import { reuse } from '../domain/answers';
import { formatPl, yearOf } from '../domain/dates';
import { childBirth, draftDays, usage, zeroDays } from '../domain/ledger';
import { deleteRecord, firstDay } from '../domain/records';
import type { ApplicationRecord, Draft, ManualEntry, Row, State } from '../domain/types';
import { newId, today, type App } from './app';
import { downloadAgain } from './create';
import { button, choice, confirmButton, h, numberField, selectField, textField, tip } from './dom';
import { familyList } from './profiles';
import { TIPS } from './tips';
import { daysInputs } from './fields/answers';
import { sessionFor } from './session';

const WHO = { me: 'Ty', parent: 'drugi rodzic', other: 'inny członek rodziny' } as const;
const start = (r: ApplicationRecord) => firstDay(r.draft);
/** Poprawka zostaje przy odpowiedzi o pracodawcy, która poszła na druk; resztę liczymy od nowa z danych. */
const toCorrect = (r: ApplicationRecord): Draft => ({ ...r.draft, date: today(), payerChange: r.draft.payerChange ?? (['unchanged', 'no', 'yes'] as const).find((v) => r.answers.checks.includes(`decl.payer.${v}`)) ?? null });
const total = (d: { a: number; b: number; c: number }) => d.a + d.b + d.c;
export const describePeriods = (d: Draft) => d.periods.filter((p) => p.from || p.to).map((p) => (p.to && p.to !== p.from ? `${formatPl(p.from)}–${formatPl(p.to)}` : formatPl(p.from))).join(', ');
/** Bez dziecka w danych nie ma czego wpisać na druk; zostaje pobranie starego PDF. */
export const canCorrect = (s: State, r: ApplicationRecord) => r.draft.childId === '' || s.children.some((c) => c.id === r.draft.childId);
export const correct = (app: App, r: ApplicationRecord) => app.begin({ ...sessionFor(toCorrect(r)), step: 4, corrects: r.id, payer: { ...r.payer }, parentId: r.parentId }, { page: 'step', step: 4 });

export function renderCare(root: HTMLElement, app: App) {
  const s = app.store.get();
  const years = [...new Set([yearOf(today()), ...s.applications.flatMap((r) => r.draft.periods.flatMap((p) => [yearOf(p.from), yearOf(p.to)])), ...s.manual.map((m) => (m.period ? yearOf(m.period.from) : m.year))])].filter((y) => y > 1900).sort((a, b) => b - a);
  root.append(h('h1', {}, 'Dni opieki'), h('section', { className: 'card' }, h('h2', {}, 'Wykorzystane dni'),
    h('table', {}, h('thead', {}, h('tr', {}, ...['Rok', 'Ty', 'Drugi rodzic', 'Inni', 'Razem'].map((t) => h('th', { scope: 'col' }, t)))),
      h('tbody', {}, ...years.map((y) => { const u = usage(s, y); return h('tr', {}, h('th', { scope: 'row' }, String(y)), ...[u.me, u.parent, u.other, u.all].map((x) => h('td', {}, String(x.total)))); }))),
    h('p', { className: 'lead' }, 'Limit rodziny to 60 dni w roku kalendarzowym, a 30, jeśli nie było opieki nad dzieckiem do 14 lat. Rozstrzyga ZUS, licznik tylko pomaga.')));

  const records = [...s.applications].sort((a, b) => start(b).localeCompare(start(a)));
  root.append(h('section', { className: 'card' }, h('h2', {}, 'Wnioski'),
    records.length ? h('ul', { className: 'entries' }, ...records.map((r) => h('li', { className: r.replacedBy ? 'replaced' : '' },
      h('div', {}, h('strong', {}, r.childName || 'dziecko'), h('span', {}, describePeriods(r.draft)), h('span', { className: 'muted' }, r.replacedBy ? 'zastąpiony, nie liczy się' : `${draftDays(r.draft, childBirth(s, r)).length} dni · z ${formatPl(r.draft.date)}`)),
      h('div', { className: 'actions' },
        s.children.some((c) => c.id === r.draft.childId) && tip(button('Użyj ponownie', () => app.begin(sessionFor(reuse(app.store.get(), r.id, today())), { page: 'step', step: 1 }), 'btn quiet'), TIPS.reuse),
        !r.replacedBy && canCorrect(s, r) && tip(button('Popraw', () => correct(app, r), 'btn quiet'), TIPS.correct),
        tip(button('PDF', () => void downloadAgain(app, r), 'btn quiet'), TIPS.pdf),
        tip(confirmButton('Usuń', 'Na pewno usunąć?', () => { app.save((x) => deleteRecord(x, r.id)); app.refresh(); }), TIPS.remove)))))
      : h('p', { className: 'muted' }, 'Tu pojawią się utworzone wnioski.')));

  const family = familyList(app); if (family) root.append(family);
  root.append(h('section', { className: 'card' }, h('h2', {}, 'Dni spoza aplikacji'),
    h('p', { className: 'lead' }, 'Dopisz dni drugiego rodzica, innych członków rodziny albo swoje sprzed używania tej strony. Nie wpisuj dodatkowego zasiłku na noworodka (do 56 dni).'),
    s.manual.length ? h('ul', { className: 'entries' }, ...s.manual.map((m) => h('li', {}, h('div', {}, h('strong', {}, m.who === 'parent' ? s.parents.find((p) => p.id === m.personId)?.firstName || WHO.parent : m.label || WHO[m.who]),
      h('span', {}, m.period ? `${formatPl(m.period.from)}–${formatPl(m.period.to)}` : `${total(m.days)} dni w ${m.year} r.`), m.atPreviousPayer && h('span', { className: 'muted' }, 'u poprzedniego pracodawcy')),
      h('div', { className: 'actions' }, confirmButton('Usuń', 'Na pewno usunąć?', () => { app.save((x) => ({ ...x, manual: x.manual.filter((e) => e.id !== m.id) })); app.refresh(); }))))) : null,
    manualForm(app)));
}

function manualForm(app: App): HTMLElement {
  const s = app.store.get(), firstParent = s.parents[0];
  let e: ManualEntry = { id: newId(), who: firstParent ? 'parent' : 'me', personId: firstParent?.id ?? null, childId: null, label: '', year: yearOf(today()), days: zeroDays(), period: null, row: 'a', lastDay: null, atPreviousPayer: false };
  const box = h('div'), error = h('p', { role: 'alert', className: 'status' });
  const draw = () => {
    const who: [string, string][] = [...s.parents.map((p) => [`p:${p.id}`, `${p.firstName || 'Drugi rodzic'} (drugi rodzic)`] as [string, string]), ['me', 'Ja'], ['other', 'Inny członek rodziny']];
    const current = e.who === 'parent' ? `p:${e.personId}` : e.who;
    box.replaceChildren(h('div', { className: 'manual' },
      selectField('Kto brał zasiłek?', current, who, (v) => { e = v.startsWith('p:') ? { ...e, who: 'parent', personId: v.slice(2), atPreviousPayer: false } : { ...e, who: v as 'me' | 'other', personId: null }; draw(); }),
      e.who === 'other' && textField('Kto to?', e.label, (v) => { e = { ...e, label: v }; }, { hint: 'Np. babcia' }),
      choice('Jak podać dni?', [['dates', 'Znam daty'], ['number', 'Znam tylko liczbę']], e.period ? 'dates' : 'number', (v) => { e = { ...e, period: v === 'dates' ? { from: '', to: '', zla: '' } : null }; draw(); }).el,
      ...(e.period ? [
        h('div', { className: 'grid' }, textField('Pierwszy dzień', e.period.from, (v) => { e = { ...e, period: { ...e.period!, from: v } }; }, { type: 'date' }), textField('Ostatni dzień', e.period.to, (v) => { e = { ...e, period: { ...e.period!, to: v } }; }, { type: 'date' })),
        selectField('Na kogo?', `${e.row}:${e.childId ?? ''}`, [...s.children.map((c) => [`a:${c.id}`, `${c.firstName} (do 14 lat)`] as [string, string]), ['a:', 'inne dziecko do 14 lat'], ['b:', 'dziecko od 14 lat lub inna chora osoba'], ['c:', 'dziecko z orzeczeniem (wiersz trzeci druku)']], (v) => { const [row, id] = v.split(':') as [Row, string]; e = { ...e, row, childId: id || null }; }),
      ] : [numberField('Rok', String(e.year), [4], (v) => { e = { ...e, year: Number(v) }; }), daysInputs(e.days, (d) => { e = { ...e, days: d }; }, 'Liczba')]),
      e.who === 'me' && h('label', { className: 'option' }, h('input', { type: 'checkbox', checked: e.atPreviousPayer, onchange: (ev: Event) => { e = { ...e, atPreviousPayer: (ev.target as HTMLInputElement).checked }; } }), h('span', {}, 'To było u poprzedniego pracodawcy')),
      button('Dopisz dni', () => {
        const bad = e.period ? !e.period.from || !e.period.to || e.period.to < e.period.from : total(e.days) <= 0 || Object.values(e.days).some((d) => d < 0 || !Number.isInteger(d)) || !(e.year > 1999 && e.year < 2101);
        if (bad) { error.textContent = e.period ? 'Podaj poprawny pierwszy i ostatni dzień.' : 'Podaj rok i co najmniej jeden dzień (liczby całkowite).'; return; }
        const entry = e.period ? { ...e, year: yearOf(e.period.from), days: zeroDays() } : e;
        app.save((x) => ({ ...x, manual: [...x.manual, entry] })); app.refresh();
      }), error));
  };
  if (e.who === 'parent') e = { ...e, childId: s.children[0]?.id ?? null };
  draw();
  return h('details', { className: 'more', open: false }, h('summary', {}, 'Dopisz dni'), box);
}
