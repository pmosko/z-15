import { tr } from '../i18n';
import { button, h } from './dom';
import { isPhone, type App } from './app';
import size from '../assets/druk/szablon.json';
import { BANDS } from './bands';
import { titleOf, GROUP, savesTo, type Group, type GroupId } from './groups';
import { VIEWS } from './fields/index';
import { check, markFields } from './check';

const open = new Set<HTMLDialogElement>();
export const dialogOpen = () => open.size > 0;
/** Zmiana ekranu zamyka okienka bez ruszania fokusu. */
export function closeDialogs() { for (const d of [...open]) { d.returnValue = 'route'; d.close(); } }

export function showDialog(d: HTMLDialogElement, onClose: () => void) {
  document.body.append(d); open.add(d);
  d.addEventListener('close', () => { open.delete(d); d.remove(); onClose(); });
  // Tło i pasek przewijania zgłaszają się tak samo, rozróżnia je dopiero położenie.
  d.addEventListener('mousedown', (e) => { const r = d.getBoundingClientRect(); if (e.target === d && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) d.close(); });
  d.showModal();
}
/** Pytanie z kilkoma odpowiedziami, pierwsza jest wyróżniona; null = okno zamknięte bez wyboru. */
export function ask<T>(title: string, text: string, choices: [string, T][]): Promise<T | null> {
  return new Promise((done) => {
    let answer: T | null = null;
    const d = h('dialog', { className: 'ask', 'aria-labelledby': 'ask-title' }, h('div', { className: 'inner' }, h('h2', { id: 'ask-title' }, title), h('p', {}, text),
      h('div', { className: 'actions' }, ...choices.map(([label, v], i) => button(label, () => { answer = v; d.close(); }, i ? 'btn' : 'btn primary')))));
    showDialog(d, () => done(answer));
  });
}
/** Okienko edycji jednej części druku. Wszystko zapisuje się od razu, więc zamknięcie niczego nie cofa. */
export function openGroup(app: App, id: GroupId, focusKey: string | null, sheet: HTMLElement | null, back: () => void): void {
  const g = GROUP.get(id)!, off: (() => void)[] = [], body = h('div', { className: 'stack' });
  const d = h('dialog', { className: 'edit', 'aria-labelledby': 'edit-title' }, h('div', { className: 'inner' }, h('h2', { id: 'edit-title' }, titleOf(g, app.session?.draft.kind === 'relative')), h('div', { className: 'scroll' }, body),
    h('div', { className: 'foot' }, h('small', {}, savesTo(g, !!app.session?.payer)), button(tr('Gotowe'), () => d.close(), 'btn primary'))));
  body.append(...VIEWS[id]({ app, live: (fn) => { fn(); off.push(app.live(fn)); } }));
  const marks = () => markFields(body, check(app), false);
  off.push(app.live(marks)); marks();
  showDialog(d, () => { off.forEach((f) => f()); if (d.returnValue === 'route') return; if (app.settle()) app.refresh(); else back(); });
  // Krzyżyk przy wierszu wynika z liczby dni, więc prowadzi do niej.
  const wanted = focusKey?.replace('.row.', '.days.'), own = wanted && [...body.querySelectorAll<HTMLElement>('[data-key]')].reduce<HTMLElement | null>((best, x) => (x.dataset.key === wanted ? x : best ?? (wanted.startsWith(`${x.dataset.key}.`) ? x : null)), null);
  const target = own ? own.querySelector<HTMLElement>('input:checked, input:not([type=radio]), textarea, select') ?? own.querySelector<HTMLElement>('input') : null;
  (target ?? body.querySelector<HTMLElement>('input:checked, input:not([type=radio]), textarea, select') ?? body.querySelector<HTMLElement>('input'))?.focus({ preventScroll: true });
  if (!sheet) return;
  const spot = h('div', { className: 'spot' }), move = () => place(d, sheet, spot, g, focusKey);
  sheet.append(spot); off.push(() => spot.remove());
  // Okienko rośnie po odpowiedzi „Tak”, a stronę pod nim da się przewinąć.
  const watch = new ResizeObserver(move);
  watch.observe(d); watch.observe(sheet); addEventListener('scroll', move, { passive: true });
  off.push(() => { watch.disconnect(); removeEventListener('scroll', move); }); move();
}
/** Zaznacza na druku całą edytowaną część, a okienko stawia zawsze z lewej strony druku, ze strzałką na wysokości pola. */
function place(d: HTMLDialogElement, sheet: HTMLElement, spot: HTMLElement, g: Group, key: string | null) {
  const paper = sheet.getBoundingClientRect(), rects = [...sheet.querySelectorAll<HTMLElement>('.f')].filter((f) => g.keys.includes(f.dataset.key!)).map((f) => ({ k: f.dataset.key!, r: f.getBoundingClientRect() }));
  if (!rects.length) { spot.hidden = true; return; }
  const [low, high] = BANDS[g.id], y0 = (v: number) => paper.top + (1 - v / size.height) * paper.height, top = y0(high), bottom = y0(low);
  spot.style.top = `${((top - paper.top) / paper.height) * 100}%`; spot.style.height = `${((bottom - top) / paper.height) * 100}%`;
  if (isPhone()) { d.style.margin = d.style.left = d.style.top = d.style.width = ''; return; }
  const width = Math.min(480, paper.left - 34), at = rects.find((x) => x.k === key)?.r, middle = at ? (at.top + at.bottom) / 2 : (top + bottom) / 2;
  d.style.margin = '0'; d.style.width = `${width}px`; d.style.left = `${paper.left - width - 18}px`;
  const height = d.offsetHeight, y = Math.max(12, Math.min(middle - 90, innerHeight - height - 12));
  d.style.top = `${y}px`; d.style.setProperty('--arrow', `${Math.max(30, Math.min(middle - y, height - 30))}px`);
}
