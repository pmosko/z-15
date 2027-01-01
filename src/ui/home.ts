import { days, tr } from '../i18n';
import { formatPl, yearOf } from '../domain/dates';
import { inCare } from '../domain/family';
import { LIMITS, ROWS, activeRecords, usage } from '../domain/ledger';
import { yearLimit } from '../domain/limits';
import { firstDay } from '../domain/records';
import { today, type App } from './app';
import { canCorrect, correct, describePeriods } from './care';
import { daysBar, legend, rowLimits } from './check';
import { whyButton } from './explain';
import { downloadAgain } from './create';
import { button, h, link, tip } from './dom';
import { whoPicker } from './profiles';
import { TIPS } from './tips';
import { startSession, unfinished } from './session';

const overLimit = (n: number) => { const text = tr`${days(n)} ponad limit. Za te dni zasiłek może nie przysługiwać.`; return h('p', { className: 'note' }, text, ' ', whyButton('limit', text)); };
export function renderHome(root: HTMLElement, app: App) {
  const s = app.store.get(), year = yearOf(today()), ses = app.session;
  const records = activeRecords(s).slice().sort((a, b) => firstDay(b.draft).localeCompare(firstDay(a.draft)));
  const begin = (id: string | null, relative = false) => { const ses = startSession(app.store.get(), id, today(), relative); app.begin(ses, { page: 'step', step: ses.step }); };
  root.append(h('h1', {}, tr('Na kogo składasz wniosek?')), ...[whoPicker(app)].filter((x) => x !== null));
  if (unfinished(ses)) {
    const child = s.children.find((c) => c.id === ses!.draft.childId), when = describePeriods(ses!.draft);
    root.append(h('div', { className: 'note resume' }, h('p', {}, h('strong', {}, tr('Niedokończony wniosek')), ` ${[child?.firstName, when].filter(Boolean).join(', ')}`), button(tr('Wróć do niego'), () => app.go({ page: 'step', step: ses!.step }), 'btn primary')));
  }
  root.append(h('div', { className: 'tiles' }, ...inCare(s).map((c, i) => {
    const last = records.find((r) => r.draft.childId === c.id);
    return h('button', { type: 'button', className: `tile t${i % 2}`, onclick: () => begin(c.id) }, h('strong', {}, c.firstName || tr('bez imienia')), h('span', {}, last ? tr`Ostatnio ${describePeriods(last.draft)}` : tr('Nie ma jeszcze wniosku')));
  }), h('button', { type: 'button', className: 'tile add', onclick: () => begin(null) }, h('strong', {}, tr('Dodaj dziecko'))), h('button', { type: 'button', className: 'tile add', onclick: () => begin(null, true) }, h('strong', {}, tr('Ktoś inny z rodziny')))));

  const limit = yearLimit(s, year), u = usage(s, year), { rows, total: used } = u.all, over = Math.max(used - (rows.a ? limit : Math.min(limit, LIMITS.totalWithoutA)), ...ROWS.map((r) => rows[r] - LIMITS[r]));
  root.append(h('section', { className: 'days', 'aria-labelledby': 'days' }, h('div', { className: 'actions between' }, h('h2', { id: 'days' }, tr`Dni opieki w ${year} r.`), h('p', { className: used > limit ? 'left over' : 'left' }, used > limit ? null : tr('zostało '), h('strong', {}, used > limit ? tr`${used} z ${limit}` : tr`${limit - used} z ${limit}`))),
    daysBar(u, year, limit), h('div', { className: 'actions between' }, legend(s, u), link(tr('Zobacz i popraw dni'), '#/dni/dopisane', 'btn')), rowLimits({ rows, total: used }), over > 0 ? overLimit(over) : null));

  root.append(h('section', { 'aria-labelledby': 'recent' }, h('h2', { id: 'recent' }, tr('Ostatnie wnioski')), records.length ? h('ul', { className: 'entries' }, ...records.slice(0, 3).map((r) => h('li', {},
    h('div', {}, h('strong', {}, r.childName || (r.draft.kind === 'relative' ? tr('osoba pod opieką') : tr('dziecko'))), h('span', {}, tr`Opieka: ${describePeriods(r.draft)}`), h('span', { className: 'muted' }, tr`wniosek z ${formatPl(r.draft.date)}`)),
    h('div', { className: 'actions' }, canCorrect(s, r) && tip(button(tr('Popraw'), () => correct(app, r)), TIPS.correct), tip(button('PDF', () => void downloadAgain(app, r)), TIPS.pdf))))) : h('p', { className: 'muted' }, tr('Tu pojawią się wnioski, które utworzysz.'))));
}
