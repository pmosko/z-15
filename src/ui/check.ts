import { tr } from '../i18n';
import { buildAnswers } from '../domain/answers';
import { rowForDay } from '../domain/care';
import { yearOf } from '../domain/dates';
import { birthDateOf } from '../domain/identifiers';
import { LIMITS, draftDays, usage } from '../domain/ledger';
import { limitCheck, yearLimit } from '../domain/limits';
import type { Draft, FormAnswers, Row, State, Usage, Used, Warning } from '../domain/types';
import { extraStarted } from '../domain/extra';
import { warn } from '../validators/context';
import { validate } from '../validators/index';
import { today, type App } from './app';
import { h, rejudge, uid } from './dom';
import { effective, workState } from './session';
import { whyButton } from './explain';
import { isMissing } from './groups';

export interface Checked { s: State; d: Draft; answers: FormAnswers; warnings: Warning[] }
/** Bieżący wniosek policzony tak, jak pójdzie na druk. */
export function check(app: App): Checked {
  const ses = app.session!, s = workState(app.store.get(), ses), d = effective(ses), answers = buildAnswers(s, d);
  const before = s.applications.some((r) => r.draft.childId === d.childId);
  // Po utworzeniu PDF „poprzednia odpowiedź” pochodzi z tego samego wniosku.
  const warnings = validate({ state: s, draft: d, answers, today: today(), replacesId: null }).filter((w) => w.code !== 'disability-changed' || before || !ses.recordId);
  // „Tak” z kreatora bez wpisanej osoby: walidator widzi tylko szkic, a druk ma o tym przypomnieć.
  if (ses.relatives === 'yes' && !warnings.some((w) => w.code === 'other-relative') && !(['rel1', 'rel2'] as const).some((p) => extraStarted(d, p))) warnings.push(warn('other-relative', 'rel1.firstName', tr('Zasiłek brał też inny członek rodziny. Druk wymaga jego danych na stronie 4 lub 5.')));
  return { s, d, answers, warnings };
}
export const warningItem = (w: Warning, ...more: (Node | null)[]) => h('li', { className: w.level, 'data-code': w.code }, h('span', {}, w.message, ' ', whyButton(w.code, w.message)), ...more);

/** Te błędy pole z numerem opisuje samo, także poza wnioskiem. */
const JUDGED = new Set(['checksum', 'zus-account', 'foreign-account', 'duplicate-pesel', 'age', 'days-range', 'days-limit']);
const HINT = tr('Uzupełnij teraz albo później, na podglądzie druku');
/** Uwagi przy polach. `missing` włącza też te o pustych polach. Pola, w którym ktoś właśnie pisze, nie poprawiamy. */
export function markFields(root: HTMLElement, { answers, warnings }: Pick<Checked, 'answers' | 'warnings'>, missing: boolean) {
  rejudge(root);
  // Podczas pisania stara uwaga jest już nieaktualna, a nowa byłaby przedwczesna.
  const typing = document.activeElement?.closest('[data-key]');
  if (typing && root.contains(typing) && typing.tagName !== 'FIELDSET' && document.activeElement instanceof HTMLInputElement) typing.querySelectorAll(':scope > .need, :scope > .why').forEach((x) => x.remove());
  const boxes = [...root.querySelectorAll<HTMLElement>('[data-key]')].filter((b) => !b.contains(document.activeElement) || !(document.activeElement instanceof HTMLInputElement && document.activeElement.type === 'text'));
  for (const box of boxes) {
    const key = box.dataset.key!, w = warnings.find((x) => x.field && (x.field === key || (box.tagName === 'FIELDSET' && x.field.startsWith(`${key}.`))) && x.level === 'warning' && !(box.querySelector('.count, .judge') && !isMissing(x, answers) && JUDGED.has(x.code)));
    const text = !w ? '' : isMissing(w, answers) ? (missing ? HINT : '') : w.message;
    let note = box.querySelector<HTMLElement>(':scope > .need');
    const target = box.tagName === 'FIELDSET' ? box : box.querySelector('input, textarea, select');
    if (!text) { if (note) { target?.setAttribute('aria-describedby', (target.getAttribute('aria-describedby') ?? '').replace(note.id, '').trim()); note.remove(); box.querySelector(':scope > .why')?.remove(); } continue; }
    if (!note) { note = h('small', { className: 'need', id: uid('u') }); box.append(note); target?.setAttribute('aria-describedby', `${target.getAttribute('aria-describedby') ?? ''} ${note.id}`.trim()); }
    if (note.textContent === text) continue;
    note.textContent = text; box.querySelector(':scope > .why')?.remove();
    const why = text === HINT ? null : whyButton(w!.code, text);
    if (why) note.after(why);
  }
}

const PEOPLE = [['me', tr('Ty')], ['parent', tr('drugi rodzic')], ['other', tr('inni')]] as const;
const ROW_NAME: Record<'b' | 'c', string> = { b: tr('Inne chore osoby i dzieci od 14 lat'), c: tr('Dzieci z orzeczeniem') };
/** Dni jednego wiersza druku albo wszystkie razem. */
const inRow = (u: Used, row: Row | null) => (row ? u.rows[row] : u.total);
/** Pasek dni z podziałem na osoby; szerokości przez CSSOM, bo style w atrybutach są zablokowane. */
export function daysBar(u: Usage, year: number, ceiling: number, now = 0, row: Row | null = null): HTMLElement {
  // Ponad limitem pasek pokazuje wszystkie dni, a kreska miejsce limitu.
  const used = inRow(u.all, row), all = Math.max(ceiling, used + now), part = (cls: string, n: number) => { const el = h('span', { className: cls }); el.style.width = `${(n / all) * 100}%`; return el; };
  const mark = all > ceiling ? h('span', { className: ceiling / all > .8 ? 'mark-limit flip' : 'mark-limit', 'aria-hidden': 'true' }, tr`limit ${ceiling}`) : null;
  if (mark) mark.style.left = `${(ceiling / all) * 100}%`;
  const bar = h('div', { className: 'bar', role: 'img', 'aria-label': tr`Wykorzystane dni w ${year} r.: ${used + now} z ${ceiling}` }, ...PEOPLE.map(([k]) => part(k, inRow(u[k], row))), now ? part('now', now) : null);
  return mark ? h('div', { className: 'bar-over' }, bar, mark) : bar;
}
/** Pozostałe limity, z których ktoś w tym roku korzystał. `shown` to wiersz z paska: wtedy osobno podajemy sumę. */
export function rowLimits({ rows, total }: Used, shown: Row | null = null): HTMLElement | null {
  const list: [string, number, number][] = (['b', 'c'] as const).filter((r) => rows[r] && r !== shown).map((r) => [ROW_NAME[r], rows[r], LIMITS[r]]);
  if (rows.b && rows.c && !rows.a) list.push([tr('Razem, bez opieki nad dzieckiem do 14 lat'), total, LIMITS.totalWithoutA]);
  else if (shown && rows.a) list.push([tr('Razem w rodzinie'), total, LIMITS.total]);
  return list.length ? h('ul', { className: 'row-limits' }, ...list.map(([label, n, max]) => h('li', { className: n > max ? 'over' : '' }, `${label}: `, h('strong', {}, tr`${n} z ${max}`)))) : null;
}
export function legend(s: State, u: Usage, now = 0, row: Row | null = null): HTMLElement {
  const parents = s.parents.filter((p) => p.firstName);
  const name = (k: string, label: string) => (k === 'parent' && parents.length === 1 ? parents[0]!.firstName : label);
  return h('p', { className: 'legend' }, ...PEOPLE.filter(([k]) => k === 'me' || inRow(u[k], row) || (k === 'parent' && s.parents.length)).map(([k, label]) => h('span', { className: k }, `${name(k, label)}: ${inRow(u[k], row)}`)), now ? h('span', { className: 'now' }, tr`ten wniosek: ${now}`) : null);
}
/** Licznik przy wniosku pokazuje limit osoby, której on dotyczy, bo ten kończy się pierwszy. */
export function counter({ s, d }: Checked): HTMLElement[] {
  const child = s.children.find((c) => c.id === d.childId), birth = child ? birthDateOf(child.identity) : null, picked = draftDays(d, birth).length;
  if (!birth && d.kind !== 'relative') return picked ? [h('p', { className: 'year' }, tr`Wybrane dni: ${picked}`)] : [];
  const checks = limitCheck(s, d), year = yearOf(today()), before = usage(s, year);
  // Bez dat limit wynika z dzisiejszego wieku.
  const row = d.kind === 'relative' ? 'b' : rowForDay(birth!, today(), d.kind, d.disability);
  return (checks.length ? checks : [{ year, before, after: before.all.total, ceiling: yearLimit(s, year), rows: before.all.rows, row, over: 0 }]).map((y) => {
    const main = y.row === 'a' ? null : y.row, used: Used = { rows: y.rows, total: y.after }, n = inRow(used, main), max = main ? LIMITS[main] : y.ceiling, now = Math.max(0, n - inRow(y.before.all, main));
    return h('div', { className: n > max || (y.over && !main) ? 'year over' : 'year' }, h('strong', {}, main ? tr`${ROW_NAME[main]}, ${y.year} r.` : tr`Dni opieki w ${y.year} r.`), h('span', { className: 'total' }, tr`${n} z ${max}`),
      daysBar(y.before, y.year, max, now, main), legend(s, y.before, now, main), rowLimits(used, main));
  });
}
