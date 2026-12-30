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
/** Pytanie z dwiema odpowiedziami; null = okno zamknięte bez wyboru. */
export function ask(title: string, text: string, yes: string, no: string): Promise<boolean | null> {
  return new Promise((done) => {
    let answer: boolean | null = null;
    const d = h('dialog', { className: 'ask', 'aria-labelledby': 'ask-title' }, h('div', { className: 'inner' }, h('h2', { id: 'ask-title' }, title), h('p', {}, text),
      h('div', { className: 'actions' }, button(no, () => { answer = false; d.close(); }, 'btn primary'), button(yes, () => { answer = true; d.close(); }))));
    show(d, () => done(answer));
  });
}
/** Okienko edycji jednej części druku. Wszystko zapisuje się od razu, więc zamknięcie niczego nie cofa. */
export function openGroup(app: App, id: GroupId, focusKey: string | null, near: DOMRect | null, back: () => void): void {
  const g = GROUP.get(id)!, off: (() => void)[] = [], body = h('div', { className: 'stack' });
  const d = h('dialog', { className: 'edit', 'aria-labelledby': 'edit-title' }, h('div', { className: 'inner' }, h('h2', { id: 'edit-title' }, g.title), body,
    h('div', { className: 'foot' }, h('small', {}, savesTo(g, !!app.session?.payer)), button('Gotowe', () => d.close(), 'btn primary'))));
  body.append(...VIEWS[id]({ app, live: (fn) => { fn(); off.push(app.live(fn)); } }));
  const marks = () => markFields(body, check(app), false);
  off.push(app.live(marks)); marks();
  show(d, () => { off.forEach((f) => f()); if (d.returnValue === 'route') return; if (app.settle()) app.refresh(); else back(); });
  const own = focusKey && [...body.querySelectorAll<HTMLElement>('[data-key]')].reduce<HTMLElement | null>((best, x) => (x.dataset.key === focusKey ? x : best ?? (focusKey.startsWith(`${x.dataset.key}.`) ? x : null)), null);
  ((own || body).querySelector<HTMLElement>('input:checked, input:not([type=radio]), textarea') ?? body.querySelector<HTMLElement>('input, textarea'))?.focus();
  if (near) {
    // Okienko rośnie po odpowiedzi „Tak”, więc ustawiamy je po każdej zmianie wysokości.
    const watch = new ResizeObserver(() => place(d, near));
    watch.observe(d); off.push(() => watch.disconnect()); place(d, near);
  }
}
/** Pod klikniętym polem, nad nim albo obok, żeby było widać, co się zmienia. Na telefonie okienko leży na dole. */
function place(d: HTMLDialogElement, near: DOMRect) {
  if (isPhone()) { d.style.margin = d.style.left = d.style.top = ''; return; }
  const { width, height } = d.getBoundingClientRect(), below = near.bottom + 8, above = near.top - height - 8, right = innerWidth - width - 16, lowest = innerHeight - height - 8;
  const fits = below <= lowest || above >= 8, left = near.left - width - 12, after = near.right + 12;
  const x = fits ? near.left : left >= 8 ? left : after <= right ? after : near.left;
  d.style.margin = '0'; d.style.left = `${Math.max(16, Math.min(x, right))}px`;
  d.style.top = `${Math.max(8, below <= lowest ? below : above >= 8 ? above : Math.min(near.top - 80, lowest))}px`;
}
