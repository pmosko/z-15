import { tr } from '../i18n';
import { h, uid } from './dom';

/** Lista podpowiedzi pod polem: mysz, dotyk, strzałki, Enter i Esc. Leży w układzie strony, więc okienko jej nie utnie. */
export function combo(field: HTMLElement, pick: (value: string) => void): { show(options: string[]): void; hide(): void } {
  const input = field.querySelector('input')!, id = uid('c'), box = h('ul', { id, role: 'listbox', className: 'combo', 'aria-label': tr('Podpowiedzi'), hidden: true }), said = h('p', { className: 'sr', role: 'status' });
  let options: string[] = [], at = -1;
  input.setAttribute('role', 'combobox'); input.setAttribute('aria-autocomplete', 'list'); input.setAttribute('aria-controls', id); input.setAttribute('aria-expanded', 'false');
  const mark = () => { [...box.children].forEach((li, i) => li.setAttribute('aria-selected', String(i === at))); if (at >= 0) { input.setAttribute('aria-activedescendant', `${id}-${at}`); box.children[at]!.scrollIntoView({ block: 'nearest' }); } else input.removeAttribute('aria-activedescendant'); };
  const hide = () => { options = []; at = -1; box.hidden = true; box.replaceChildren(); input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); said.textContent = ''; };
  const choose = (v: string) => { hide(); input.focus(); pick(v); };
  input.addEventListener('keydown', (e) => {
    if (box.hidden) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { at = (at + (e.key === 'ArrowDown' ? 1 : at < 0 ? 0 : -1) + options.length) % options.length; mark(); }
    else if (e.key === 'Enter' && at >= 0) choose(options[at]!);
    else if (e.key === 'Escape') { hide(); e.stopPropagation(); }
    else return;
    e.preventDefault();
  });
  input.addEventListener('blur', () => setTimeout(() => { if (!field.contains(document.activeElement)) hide(); }, 200));
  (input.closest('.control') ?? input).after(box, said);
  return { hide, show(next) {
    if (!next.length) return hide();
    options = next; at = -1;
    box.replaceChildren(...next.map((v, i) => { const li = h('li', { id: `${id}-${i}`, role: 'option' }, v); li.addEventListener('pointerdown', (e) => e.preventDefault()); li.addEventListener('click', () => choose(v)); return li; }));
    box.hidden = false; input.setAttribute('aria-expanded', 'true'); mark(); said.textContent = tr`Podpowiedzi: ${next.length}`;
  } };
}
