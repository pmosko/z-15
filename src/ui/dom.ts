type Child = Node | string | null | undefined | false;
type Props = Record<string, unknown>;
/** Tworzy element. Tekst zawsze trafia jako tekst, nigdy jako HTML. */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v as EventListener);
    else if (k in el && !k.includes('-') && k !== 'list' && k !== 'form') (el as unknown as Props)[k] = v;
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  el.append(...children.filter((c): c is Node | string => !!c));
  return el;
}
let n = 0;
export const uid = (p = 'f') => `${p}${++n}`;
export const link = (text: string, href: string, className?: string) => h('a', { href, className }, text);
export const outside = (text: string, href: string) => h('a', { href, target: '_blank', rel: 'noopener noreferrer' }, text);
export const button = (text: string, onclick: () => void, className = 'btn') => h('button', { type: 'button', className, onclick }, text);

export interface FieldOptions { hint?: string; type?: string; inputMode?: string; wide?: boolean; list?: string[]; min?: string; max?: string; autocomplete?: string; /** Klucz pola druku: przy nim pokażą się uwagi. */ key?: string }
export function textField(label: string, value: string, commit: (v: string) => void, o: FieldOptions = {}): HTMLElement {
  const id = uid(), hint = o.hint ? h('small', { id: `${id}h` }, o.hint) : null;
  const list = o.list ? h('datalist', { id: `${id}l` }, ...o.list.map((v) => h('option', { value: v }))) : null;
  const input = h('input', { id, type: o.type ?? 'text', value, autocomplete: o.autocomplete ?? 'off', oninput: () => commit(input.value) });
  if (o.inputMode) input.inputMode = o.inputMode;
  if (o.min) input.min = o.min;
  if (o.max) input.max = o.max;
  if (hint) input.setAttribute('aria-describedby', hint.id);
  if (list) input.setAttribute('list', list.id);
  return h('div', { className: o.wide ? 'field wide' : 'field', 'data-key': o.key }, h('label', { htmlFor: id }, label), input, hint, list);
}
export function areaField(label: string, value: string, commit: (v: string) => void, hint?: string): HTMLElement {
  const id = uid(), area = h('textarea', { id, rows: 2, value, oninput: () => commit(area.value) });
  return h('div', { className: 'field wide' }, h('label', { htmlFor: id }, label), area, hint && h('small', {}, hint));
}
export function selectField<T extends string>(label: string, value: T, options: [T, string][], commit: (v: T) => void): HTMLElement {
  const id = uid(), sel = h('select', { id, onchange: () => commit(sel.value as T) }, ...options.map(([v, t]) => h('option', { value: v, selected: v === value }, t)));
  return h('div', { className: 'field' }, h('label', { htmlFor: id }, label), sel);
}
/** Pytanie z odpowiedziami do wyboru; `set` odświeża zaznaczenie bez przebudowy ekranu. */
export function choice<T extends string>(question: string, options: [T, string][], value: T | null, commit: (v: T) => void, hint?: Child, key?: string): { el: HTMLFieldSetElement; set: (v: T | null) => void } {
  const name = uid('r');
  const inputs = options.map(([v]) => h('input', { type: 'radio', name, value: v, checked: v === value, onchange: () => commit(v) }));
  const el = h('fieldset', { className: options.length === 2 && options.every(([, x]) => x.length < 5) ? 'question short' : 'question', 'data-key': key }, h('legend', {}, question),
    h('div', { className: 'options' }, ...options.map(([, t], i) => h('label', { className: 'option' }, inputs[i]!, h('span', {}, t)))), hint);
  return { el, set: (v) => inputs.forEach((i) => { i.checked = i.value === v; }) };
}
/** Przycisk kasujący dopiero po drugim kliknięciu. */
export function confirmButton(text: string, sure: string, act: () => void): HTMLButtonElement {
  let armed = false;
  const b = h('button', { type: 'button', className: 'btn quiet danger', onclick: () => {
    if (armed) return act();
    armed = true; b.textContent = sure;
    setTimeout(() => { armed = false; b.textContent = text; }, 4000);
  } }, text);
  return b;
}
