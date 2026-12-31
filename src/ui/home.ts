import { days, tr } from '../i18n';
import { AGE } from '../domain/care';
import { ageOn, formatPl, yearOf } from '../domain/dates';
import { kids } from '../domain/family';
import { birthDateOf, digits } from '../domain/identifiers';
import { LIMITS, activeRecords, usage } from '../domain/ledger';
import { firstDay } from '../domain/records';
import type { Child, State } from '../domain/types';
import { today, type App } from './app';
import { canCorrect, correct, describePeriods } from './care';
import { daysBar, legend, rowLimits } from './check';
import { whyButton } from './explain';
import { downloadAgain } from './create';
import { button, h, link, tip } from './dom';
import { whoPicker } from './profiles';
import { TIPS } from './tips';
import { startSession, unfinished } from './session';

/** 60 dni, a 30, gdy w roku nie było i nie będzie opieki nad dzieckiem do 14 lat. */
export function yearLimit(s: State, year: number): number {
  const older = s.children.length > 0 && kids(s.children).every((c) => { const b = birthDateOf(c.identity); return !!b && ageOn(b, `${year}-01-01`) >= AGE.sick; });
  return older && usage(s, year).all.rows.a === 0 ? LIMITS.totalWithoutA : LIMITS.total;
}
/** Chory małżonek z własnym profilem nie składa wniosku na siebie. */
const isMe = (s: State, c: Child) => !!c.relative && digits(c.identity.pesel) !== '' && digits(c.identity.pesel) === digits(s.applicant.identity.pesel);
const overLimit = (n: number) => { const text = tr`${days(n)} ponad limit. Za te dni zasiłek może nie przysługiwać.`; return h('p', { className: 'note' }, text, ' ', whyButton('limit', text)); };
export function renderHome(root: HTMLElement, app: App) {
  const s = app.store.get(), year = yearOf(today()), ses = app.session;
  const records = activeRecords(s).slice().sort((a, b) => firstDay(b.draft).localeCompare(firstDay(a.draft)));
  const begin = (id: string | null, relative = false) => app.begin(startSession(app.store.get(), id, today(), relative), { page: 'step', step: 1 });
  root.append(h('h1', {}, tr('Na kogo dziś wniosek?')), ...[whoPicker(app)].filter((x) => x !== null));
  if (unfinished(ses)) {
    const child = s.children.find((c) => c.id === ses!.draft.childId), when = describePeriods(ses!.draft);
    root.append(h('div', { className: 'note resume' }, h('p', {}, h('strong', {}, tr('Niedokończony wniosek')), ` ${[child?.firstName, when].filter(Boolean).join(', ')}`), button(tr('Wróć do niego'), () => app.go({ page: 'step', step: ses!.step }), 'btn primary')));
  }
  root.append(h('div', { className: 'tiles' }, ...s.children.filter((c) => !isMe(s, c)).map((c, i) => {
    const last = records.find((r) => r.draft.childId === c.id);
    return h('button', { type: 'button', className: `tile t${i % 2}`, onclick: () => begin(c.id) }, h('strong', {}, c.firstName || tr('bez imienia')), h('span', {}, last ? tr`Ostatnio ${describePeriods(last.draft)}` : tr('Jeszcze bez wniosku')));
  }), h('button', { type: 'button', className: 'tile add', onclick: () => begin(null) }, h('strong', {}, tr('Dodaj dziecko'))), h('button', { type: 'button', className: 'tile add', onclick: () => begin(null, true) }, h('strong', {}, tr('Ktoś inny z rodziny')))));

  const limit = yearLimit(s, year), used = usage(s, year).all.total;
  root.append(h('section', { className: 'days', 'aria-labelledby': 'days' }, h('div', { className: 'actions between' }, h('h2', { id: 'days' }, tr`Dni opieki w ${year} r.`), h('p', { className: used > limit ? 'left over' : 'left' }, used > limit ? null : tr('zostało '), h('strong', {}, used > limit ? tr`${used} z ${limit}` : tr`${limit - used} z ${limit}`))),
    daysBar(s, year, limit), h('div', { className: 'actions between' }, legend(s, year), link(tr('Zobacz i popraw dni'), '#/dni/dopisane', 'btn')), rowLimits(usage(s, year).all.rows), used > limit ? overLimit(used - limit) : null));

  root.append(h('section', { 'aria-labelledby': 'recent' }, h('h2', { id: 'recent' }, tr('Ostatnie wnioski')), records.length ? h('ul', { className: 'entries' }, ...records.slice(0, 3).map((r) => h('li', {},
    h('div', {}, h('strong', {}, r.childName || tr('dziecko')), h('span', {}, tr`Opieka: ${describePeriods(r.draft)}`), h('span', { className: 'muted' }, tr`wniosek z ${formatPl(r.draft.date)}`)),
    h('div', { className: 'actions' }, canCorrect(s, r) && tip(button(tr('Popraw'), () => correct(app, r)), TIPS.correct), tip(button('PDF', () => void downloadAgain(app, r)), TIPS.pdf))))) : h('p', { className: 'muted' }, tr('Tu pojawią się wnioski, które utworzysz.'))));
}
