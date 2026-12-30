import { button, h } from './dom';
import type { App } from './app';
import { GROUP, savesTo, type GroupId } from './groups';
import { VIEWS } from './fields/index';
import { check, markFields } from './check';

const open = new Set<HTMLDialogElement>();
/** Zmiana ekranu zamyka okienka bez ruszania fokusu. */
export function closeDialogs() { for (const d of [...open]) { d.returnValue = 'route'; d.close(); } }

function show(d: HTMLDialogElement, onClose: () => void) {
  document.body.append(d); open.add(d);
  d.addEventListener('close', () => { open.delete(d); d.remove(); onClose(); });
  // Kliknięcie w tło trafia w sam <dialog>, a nie w jego zawartość.
  d.addEventListener('mousedown', (e) => { if (e.target === d) d.close(); });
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
  show(d, () => { off.forEach((f) => f()); if (d.returnValue !== 'route') back(); });
  const own = focusKey && [...body.querySelectorAll<HTMLElement>('[data-key]')].find((x) => x.dataset.key === focusKey || focusKey.startsWith(`${x.dataset.key}.`));
  ((own || body).querySelector<HTMLElement>('input:checked, input:not([type=radio]), textarea') ?? body.querySelector<HTMLElement>('input, textarea'))?.focus();
  if (near && matchMedia('(min-width: 720px)').matches) {
    // Pod klikniętym polem, nad nim albo obok, żeby było widać, co się zmienia.
    const box = d.getBoundingClientRect(), below = near.bottom + 8, above = near.top - box.height - 8;
    const fits = below + box.height < innerHeight - 8 || above > 8, beside = near.left - box.width - 12 > 8 ? near.left - box.width - 12 : near.right + box.width + 20 < innerWidth ? near.right + 12 : null;
    d.style.margin = '0'; d.style.left = `${!fits && beside !== null ? beside : Math.max(16, Math.min(near.left, innerWidth - box.width - 16))}px`;
    d.style.top = `${below + box.height < innerHeight - 8 ? below : above > 8 ? above : Math.max(8, Math.min(near.top - 80, innerHeight - box.height - 8))}px`;
  }
}
