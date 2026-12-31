import { tr } from '../i18n';
import { buildAnswers } from '../domain/answers';
import { yearOf } from '../domain/dates';
import { birthDateOf } from '../domain/identifiers';
import { LIMITS, draftDays, usage } from '../domain/ledger';
import { limitCheck, yearLimit } from '../domain/limits';
import type { Draft, FormAnswers, RowDays, State, Warning } from '../domain/types';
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
/** Pasek dni z podziałem na osoby; szerokości przez CSSOM, bo style w atrybutach są zablokowane. */
export function daysBar(s: State, year: number, ceiling: number, now = 0): HTMLElement {
  // Ponad limitem pasek pokazuje wszystkie dni, a kreska miejsce limitu.
  const u = usage(s, year), all = Math.max(ceiling, u.all.total + now), part = (cls: string, n: number) => { const el = h('span', { className: cls }); el.style.width = `${(n / all) * 100}%`; return el; };
  const mark = all > ceiling ? h('span', { className: ceiling / all > .8 ? 'mark-limit flip' : 'mark-limit', 'aria-hidden': 'true' }, tr`limit ${ceiling}`) : null;
  if (mark) mark.style.left = `${(ceiling / all) * 100}%`;
  const bar = h('div', { className: 'bar', role: 'img', 'aria-label': tr`Wykorzystane dni w ${year} r.: ${u.all.total + now} z ${ceiling}` }, ...PEOPLE.map(([k]) => part(k, u[k].total)), now ? part('now', now) : null);
  return mark ? h('div', { className: 'bar-over' }, bar, mark) : bar;
}
/** Osobne limity druku: tylko te, z których ktoś w tym roku korzystał. */
export function rowLimits(rows: RowDays): HTMLElement | null {
  const list = ([['b', tr('Dziecko od 14 lat lub inna chora osoba')], ['c', tr('Dziecko z orzeczeniem')]] as const).filter(([r]) => rows[r]);
  return list.length ? h('ul', { className: 'row-limits' }, ...list.map(([r, label]) => h('li', { className: rows[r] > LIMITS[r] ? 'over' : '' }, `${label}: `, h('strong', {}, tr`${rows[r]} z ${LIMITS[r]}`)))) : null;
}
export function legend(s: State, year: number, now = 0): HTMLElement {
  const u = usage(s, year), parents = s.parents.filter((p) => p.firstName);
  const name = (k: string, label: string) => (k === 'parent' && parents.length === 1 ? parents[0]!.firstName : label);
  return h('p', { className: 'legend' }, ...PEOPLE.filter(([k]) => k !== 'other' || u.other.total).map(([k, label]) => h('span', { className: k }, `${name(k, label)}: ${u[k].total}`)), now ? h('span', { className: 'now' }, tr`ten wniosek: ${now}`) : null);
}
export function counter({ s, d }: Checked): HTMLElement[] {
  const child = s.children.find((c) => c.id === d.childId), birth = child ? birthDateOf(child.identity) : null, picked = draftDays(d, birth).length;
  if (!birth && d.kind !== 'relative') return picked ? [h('p', { className: 'year' }, tr`Wybrane dni: ${picked}`)] : [];
  const checks = limitCheck(s, d).map((y) => ({ ...y, ceiling: d.kind === 'relative' ? Math.min(y.ceiling, yearLimit(s, y.year)) : y.ceiling as number })), year = yearOf(today()), used = usage(s, year).all.total;
  return (checks.length ? checks : [{ year, usedBefore: used, after: used, over: 0, ceiling: LIMITS.total as number, rows: usage(s, year).all.rows }]).map((y) => {
    const now = Math.max(0, y.after - usage(s, y.year).all.total);
    return h('div', { className: y.over ? 'year over' : 'year' }, h('strong', {}, tr`Dni opieki w ${y.year} r.`), h('span', { className: 'total' }, tr`${y.after} z ${y.ceiling}`),
      daysBar(s, y.year, y.ceiling, now), legend(s, y.year, now), rowLimits(y.rows));
  });
}
