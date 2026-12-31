import { tr } from '../i18n';
import { samePayer, usage } from '../domain/ledger';
import { addPayer, removePayer, usePayer } from '../domain/payers';
import { addProfile, familyRecords, hasProfile, removeProfile, switchTo } from '../domain/profiles';
import { formatPl, yearOf } from '../domain/dates';
import type { State } from '../domain/types';
import { newId, today, type App } from './app';
import { describePeriods } from './care';
import { button, choice, confirmButton, h, textField, tip } from './dom';
import { sessionFor } from './session';
import { TIPS } from './tips';

const nameOf = (s: State, id: string) => { const p = id === s.applicant.id ? s.applicant : s.parents.find((x) => x.id === id); return [p?.firstName, p?.lastName].filter(Boolean).join(' ') || tr('osoba bez imienia'); };
const people = (s: State) => [s.applicant.id, ...(s.profiles ?? []).map((p) => p.id)].map((id) => ({ id, name: nameOf(s, id) })).sort((a, b) => a.name.localeCompare(b.name, 'pl') || a.id.localeCompare(b.id));
/** Zmiana osoby to też koniec zaczętego wniosku, bo należał do poprzedniej. */
export async function changePerson(app: App, id: string, then: () => void = () => app.refresh()): Promise<void> {
  if (!(await app.abandon())) { app.refresh(); return; }
  app.setSession(null);
  if (app.save((s) => switchTo(s, id))) then();
}
/** Pokazuje się dopiero, gdy jest z czego wybierać. */
export function whoPicker(app: App): HTMLElement | null {
  const s = app.store.get();
  if (!s.profiles?.length) return null;
  return h('div', { className: 'who' }, choice(tr('Kto składa wniosek?'), people(s).map((p) => [p.id, p.name] as [string, string]), s.applicant.id, (id) => void changePerson(app, id)).el);
}
export function profilesSection(app: App): HTMLElement[] {
  const s = app.store.get(), free = s.parents.filter((p) => !hasProfile(s, p.id)), year = yearOf(today()), used = usage(s, year);
  let first = '', last = '';
  const open = (id: string, fresh?: { firstName: string; lastName: string }) => void app.abandon().then((yes) => {
    if (!yes) return;
    app.setSession(null);
    if (app.save((x) => switchTo(addProfile(x, id, fresh), id))) { app.go({ page: 'data', section: 'ty' }); app.notify(tr`Profil gotowy. Uzupełnij dane i pracodawcę osoby: ${nameOf(app.store.get(), id)}.`); }
  });
  return [
    h('section', { className: 'card', 'aria-label': tr('Osoby z profilem') }, h('h2', {}, tr('Kto składa wnioski')),
      h('ul', { className: 'entries' }, ...people(s).map(({ id, name }) => h('li', { 'data-person': id }, h('div', {}, h('strong', {}, name), h('span', { className: 'muted' }, id === s.applicant.id ? tr('wybrana osoba') : tr('drugi profil'))),
        id === s.applicant.id ? null : h('div', { className: 'actions' }, button(tr('Przełącz'), () => void changePerson(app, id)), tip(confirmButton(tr('Usuń profil'), tr('Na pewno usunąć profil?'), () => { app.save((x) => removeProfile(x, id)); app.refresh(); }), TIPS.profile))))),
      s.profiles?.length ? h('p', { className: 'muted' }, tr`W ${year} r. rodzina wykorzystała ${used.all.total} dni. Dzieci, dni i limit są wspólne, a wnioski, adres, konto i pracodawca osobne.`) : null),
    h('section', { className: 'card', 'aria-label': tr('Nowy profil') }, h('h2', {}, tr('Dodaj osobę')),
      h('p', { className: 'lead' }, tr('Gdy drugi rodzic też składa wnioski, daj mu profil. Dzieci i dni będą wspólne, więc jego wnioski same policzą się do limitu i trafią na Twój druk.')),
      free.length ? h('div', { className: 'actions' }, ...free.map((p) => button(`+ ${nameOf(s, p.id)}`, () => open(p.id), 'btn primary'))) : null,
      h('details', { open: !free.length && !s.profiles?.length }, h('summary', {}, tr('Ktoś inny')), h('div', { className: 'manual' }, h('div', { className: 'grid' }, textField(tr('Imię'), '', (v) => { first = v; }), textField(tr('Nazwisko'), '', (v) => { last = v; })),
        button(tr('Dodaj profil'), () => { if (!first.trim() || !last.trim()) app.notify(tr('Podaj imię i nazwisko nowej osoby.')); else open(newId(), { firstName: first.trim(), lastName: last.trim() }); }))),
      h('p', { className: 'muted' }, tr('Każdy ma swój telefon lub komputer? Wtedy wystarczy przesłać sobie plik z działu „Kopia i przenoszenie”.'))),
  ];
}
/** Wnioski osób z innym profilem: do wglądu, bo poprawia je ten, kto je składa. */
export function familyList(app: App): HTMLElement | null {
  const s = app.store.get(), list = familyRecords(s).sort((a, b) => b.record.createdAt.localeCompare(a.record.createdAt));
  if (!s.profiles?.length) return null;
  return h('section', { className: 'card', 'aria-label': tr('Wnioski rodziny') }, h('h2', {}, tr('Wnioski innych osób')), list.length ? h('ul', { className: 'entries' }, ...list.map(({ personId, record }) => h('li', {}, h('div', {}, h('strong', {}, nameOf(s, personId)), h('span', {}, record.childName), h('span', {}, describePeriods(record.draft)), h('span', { className: 'muted' }, tr`z ${formatPl(record.draft.date)}`)),
    h('div', { className: 'actions' }, button(tr('Przełącz'), () => void changePerson(app, personId), 'btn quiet'))))) : h('p', { className: 'muted' }, tr('Na razie nikt inny nie ma tu wniosku.')));
}

export const payerName = (p: { name: string; nip: string }) => p.name.trim() || p.nip || tr('bez nazwy');
/** Inny pracodawca to inny wniosek: gotowy PDF dla poprzedniego zostaje w historii, a odpowiedzi o zmianie pracy pytamy od nowa. */
function changePayer(app: App, fn: (s: State) => State) {
  if (!app.save(fn) || !app.session || app.session.payer) return;
  const { draft, path, step, tried, touched, recordId } = app.session;
  app.setSession({ ...sessionFor({ ...draft, payerChange: null, previousPayerDays: null }, path), step, tried, touched: touched || !!recordId });
}
/** Wybór pracodawcy, gdy jest ich kilku. */
export function payerPicker(app: App, done: () => void): HTMLElement | null {
  const s = app.store.get(), all = [s.payer, ...(s.otherPayers ?? [])];
  if (all.length < 2) return null;
  const order = all.map((p, i) => ({ i, name: payerName(p) })).sort((a, b) => a.name.localeCompare(b.name, 'pl'));
  return choice(tr('U którego pracodawcy?'), order.map((p) => [String(p.i), p.name] as [string, string]), '0', (v) => { changePayer(app, (x) => usePayer(x, Number(v) - 1)); done(); }, h('small', {}, tr('Każdy pracodawca dostaje osobny wniosek. Te same dni liczą się raz.'))).el;
}
export function payersSection(app: App, fields: () => HTMLElement[]): HTMLElement[] {
  const s = app.store.get(), many = !!s.otherPayers?.length;
  return [
    ...(many ? [h('section', { className: 'card', 'aria-label': tr('Pracodawcy') }, payerPicker(app, () => app.refresh()))] : []),
    h('section', { className: 'card', 'aria-label': tr('Pracodawca') }, ...(many ? [h('h2', {}, payerName(s.payer))] : []), ...fields(), many ? confirmButton(tr('Usuń tego pracodawcę'), tr('Na pewno usunąć?'), () => { changePayer(app, removePayer); app.refresh(); }) : null),
    h('div', {}, button(tr('+ Dodaj drugiego pracodawcę'), () => { changePayer(app, (x) => addPayer(x)); app.refresh(); app.notify(tr('Wpisz dane drugiego pracodawcy. Pierwszy zostaje na liście.')); }, 'btn add'),
      h('small', {}, tr('Tylko gdy pracujesz w dwóch miejscach naraz. Po zmianie pracy zmień dane obecnego pracodawcy.'))),
  ];
}
/** Obecni pracodawcy, którzy nie dostali jeszcze wniosku na te dni. */
export const payersLeft = (s: State, days: (p: State['payer']) => boolean) => (s.otherPayers ?? []).map((p, i) => ({ p, i })).filter(({ p }) => !samePayer(p, s.payer) && !days(p));
