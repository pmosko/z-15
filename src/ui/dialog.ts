import { button, h } from './dom';
import { isPhone, type App } from './app';
import { GROUP, savesTo, type GroupId } from './groups';
import { VIEWS } from './fields/index';
import { check, markFields } from './check';

const open = new Set<HTMLDialogElement>();
export const dialogOpen = () => open.size > 0;
/** Zmiana ekranu zamyka okienka bez ruszania fokusu. */
export function closeDialogs() { for (const d of [...open]) { d.returnValue = 'route'; d.close(); } }

function show(d: HTMLDialogElement, onClose: () => void) {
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
    show(d, () => done(answer));
  });
}
/** Okienko edycji jednej części druku. Wszystko zapisuje się od razu, więc zamknięcie niczego nie cofa. */
export function openGroup(app: App, id: GroupId, focusKey: string | null, sheet: HTMLElement | null, back: () => void): void {
  const g = GROUP.get(id)!, off: (() => void)[] = [], body = h('div', { className: 'stack' });
  const d = h('dialog', { className: 'edit', 'aria-labelledby': 'edit-title' }, h('div', { className: 'inner' }, h('h2', { id: 'edit-title' }, g.title), h('div', { className: 'scroll' }, body),
    h('div', { className: 'foot' }, h('small', {}, savesTo(g, !!app.session?.payer)), button('Gotowe', () => d.close(), 'btn primary'))));
  body.append(...VIEWS[id]({ app, live: (fn) => { fn(); off.push(app.live(fn)); } }));
  const marks = () => markFields(body, check(app), false);
  off.push(app.live(marks)); marks();
  show(d, () => { off.forEach((f) => f()); if (d.returnValue === 'route') return; if (app.settle()) app.refresh(); else back(); });
  const own = focusKey && [...body.querySelectorAll<HTMLElement>('[data-key]')].reduce<HTMLElement | null>((best, x) => (x.dataset.key === focusKey ? x : best ?? (focusKey.startsWith(`${x.dataset.key}.`) ? x : null)), null);
  const target = own ? own.querySelector<HTMLElement>('input:checked, input:not([type=radio]), textarea') ?? own.querySelector<HTMLElement>('input') : null;
  (target ?? body.querySelector<HTMLElement>('input:checked, input:not([type=radio]), textarea') ?? body.querySelector<HTMLElement>('input'))?.focus({ preventScroll: true });
  if (!sheet) return;
  const spot = h('div', { className: 'spot' }), move = () => place(d, sheet, spot, g.keys, focusKey);
  sheet.append(spot); off.push(() => spot.remove());
  // Okienko rośnie po odpowiedzi „Tak”, a stronę pod nim da się przewinąć.
  const watch = new ResizeObserver(move);
  watch.observe(d); watch.observe(sheet); addEventListener('scroll', move, { passive: true });
  off.push(() => { watch.disconnect(); removeEventListener('scroll', move); }); move();
}
/** Zaznacza na druku całą edytowaną część, a okienko stawia zawsze z lewej strony druku, ze strzałką na wysokości pola. */
function place(d: HTMLDialogElement, sheet: HTMLElement, spot: HTMLElement, keys: string[], key: string | null) {
  const paper = sheet.getBoundingClientRect(), rects = [...sheet.querySelectorAll<HTMLElement>('.f')].filter((f) => keys.includes(f.dataset.key!)).map((f) => ({ k: f.dataset.key!, r: f.getBoundingClientRect() }));
  if (!rects.length) { spot.hidden = true; return; }
  const pad = paper.width * 0.012, top = Math.min(...rects.map((x) => x.r.top)) - pad, bottom = Math.max(...rects.map((x) => x.r.bottom)) + pad;
  spot.style.top = `${((top - paper.top) / paper.height) * 100}%`; spot.style.height = `${((bottom - top) / paper.height) * 100}%`;
  if (isPhone()) { d.style.margin = d.style.left = d.style.top = d.style.width = ''; return; }
  const width = Math.min(480, paper.left - 30), at = rects.find((x) => x.k === key)?.r, middle = at ? (at.top + at.bottom) / 2 : (top + bottom) / 2;
  d.style.margin = '0'; d.style.width = `${width}px`; d.style.left = `${paper.left - width - 14}px`;
  const height = d.offsetHeight, y = Math.max(12, Math.min(middle - 90, innerHeight - height - 12));
  d.style.top = `${y}px`; d.style.setProperty('--arrow', `${Math.max(20, Math.min(middle - y, height - 20))}px`);
}
