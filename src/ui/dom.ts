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
const bubble = h('div', { className: 'tip', role: 'tooltip', popover: 'manual' });
let tipTimer = 0;
const hideTip = () => { clearTimeout(tipTimer); if (bubble.isConnected && bubble.matches(':popover-open')) bubble.hidePopover(); };
/** Dymek z wyjaśnieniem przy najechaniu i przy fokusie z klawiatury. Leży nad okienkami, więc nic go nie ucina. */
export function tip<T extends HTMLElement>(el: T, text: string): T {
  if (text !== el.getAttribute('aria-label')) el.setAttribute('aria-description', text);
  const show = () => {
    if (!('showPopover' in bubble) || !el.isConnected) return;
    bubble.textContent = text; if (!bubble.isConnected) document.body.append(bubble);
    hideTip(); bubble.showPopover();
    // Obok przycisku, a gdy nie ma miejsca, pod nim. Nad nim zwykle jest pole, które ktoś właśnie wypełnił.
    const r = el.getBoundingClientRect(), b = bubble.getBoundingClientRect(), beside = r.right + 10 + b.width < innerWidth - 8, below = r.bottom + 8 + b.height < innerHeight;
    bubble.style.left = `${beside ? r.right + 10 : Math.max(8, Math.min(r.left + r.width / 2 - b.width / 2, innerWidth - b.width - 8))}px`;
    bubble.style.top = `${beside ? Math.max(8, Math.min(r.top + r.height / 2 - b.height / 2, innerHeight - b.height - 8)) : below ? r.bottom + 8 : r.top - b.height - 8}px`;
  };
  el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { clearTimeout(tipTimer); tipTimer = window.setTimeout(show, 350); } });
  el.addEventListener('focus', () => { if (el.matches(':focus-visible')) show(); });
  for (const e of ['pointerleave', 'blur', 'click', 'keydown']) el.addEventListener(e, hideTip);
  return el;
}
addEventListener('scroll', () => hideTip(), { passive: true, capture: true });
let pressed = false;
const waiting = new Set<() => void>();
addEventListener('pointerdown', () => { pressed = true; }, true);
for (const e of ['pointerup', 'pointercancel']) addEventListener(e, () => setTimeout(() => { pressed = false; const all = [...waiting]; waiting.clear(); all.forEach((f) => f()); }), true);
/** Zmiana układu między wciśnięciem a puszczeniem przycisku sprawia, że kliknięcie trafia obok. Dlatego czeka na puszczenie. */
export const afterPress = (fn: () => void) => { if (pressed) waiting.add(fn); else fn(); };

/** Same cyfry, pokazane w grupach jak na umowie czy w banku. `sizes` to długości kolejnych grup. */
export const grouped = (digits: string, sizes: number[]) => { let at = 0; return sizes.map((n) => digits.slice(at, (at += n))).filter(Boolean).join(' '); };
export interface Verdict { ok: boolean; text: string }
export interface NumberOptions extends FieldOptions { /** Ocena numeru: od razu po ostatniej cyfrze, a niepełnego po wyjściu z pola. */ judge?: (digits: string) => Verdict | null; /** Zwraca komunikat, gdy wklejonego numeru nie wolno skrócić do samych cyfr. */ refuse?: (raw: string) => string | null }
/** Pole na numer: litery się nie wpisują, a kursor zostaje na miejscu mimo odstępów. */
export function numberField(label: string, value: string, sizes: number[], commit: (digits: string) => void, o: NumberOptions = {}): HTMLElement {
  const max = sizes.reduce((a, b) => a + b, 0), box = textField(label, '', () => { /* zapis niżej */ }, { ...o, inputMode: 'numeric' }), input = box.querySelector('input')!, note = h('small', { className: 'count', 'aria-live': 'polite' });
  const only = (s: string) => s.replace(/\D/g, '');
  let now = '', refused: string | null = null;
  const say = (typing: boolean) => {
    const verdict = !refused && now && (!typing || now.length === max) ? o.judge?.(now) ?? null : null;
    note.textContent = refused ?? verdict?.text ?? (typing && max > 11 && now && now.length < max ? `Wpisano ${now.length} z ${max} cyfr` : '');
    note.className = refused || (verdict && !verdict.ok) ? 'judge bad' : verdict ? 'judge good' : 'count';
    if (note.classList.contains('bad')) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
  };
  const show = (digits: string, before: number | null) => {
    now = digits; input.value = grouped(digits, sizes);
    if (before === null) return;
    let at = 0; for (let left = before; left > 0 && at < input.value.length; at++) if (input.value[at] !== ' ') left--;
    input.setSelectionRange(at, at);
  };
  refused = o.refuse?.(value) ?? null; show(refused ? '' : only(value).slice(0, max), null); say(false);
  input.addEventListener('input', (e) => {
    const raw = input.value, kind = (e as InputEvent).inputType ?? '';
    let before = only(raw.slice(0, input.selectionStart ?? raw.length)).length, digits = only(raw);
    refused = o.refuse?.(raw) ?? null;
    if (refused) { digits = ''; before = 0; }
    // Skasowanie samego odstępu ma skasować cyfrę obok, inaczej klawisz wygląda na zepsuty.
    else if (digits === now && kind === 'deleteContentBackward' && before > 0) { digits = digits.slice(0, before - 1) + digits.slice(before); before--; }
    else if (digits === now && kind === 'deleteContentForward') digits = digits.slice(0, before) + digits.slice(before + 1);
    // Dopisanie cyfry do pełnego numeru nie może wypchnąć ostatniej.
    else if (digits.length > max && now.length === max && kind === 'insertText') { digits = now; before = Math.max(0, before - 1); }
    show(digits.slice(0, max), before); say(true); commit(now);
  });
  const leave = () => say(document.activeElement === input);
  input.addEventListener('blur', () => afterPress(leave));
  note.id = `${input.id}n`; input.setAttribute('aria-describedby', `${input.getAttribute('aria-describedby') ?? ''} ${note.id}`.trim());
  box.append(note);
  return box;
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
