import { tr } from '../i18n';
import { h } from './dom';

export const HINTS_KEY = 'z15.podpowiedzi', HINTS_EVENT = 'z15-podpowiedzi';
let memory = true;
/** Pytanie rejestru adresów w trakcie pisania. Domyślnie tak, bo rejestr jest publiczny i bezpłatny; w pamięci zostaje tylko wyłączenie. */
export function hintsOn(): boolean { try { return memory && localStorage.getItem(HINTS_KEY) !== '0'; } catch { return memory; } }
export function setHints(on: boolean) {
  memory = on;
  try { if (on) localStorage.removeItem(HINTS_KEY); else localStorage.setItem(HINTS_KEY, '0'); } catch { /* wybór działa do zamknięcia karty */ }
  dispatchEvent(new Event(HINTS_EVENT));
}
export function hintsSwitch(): HTMLElement {
  const box = h('input', { type: 'checkbox', checked: hintsOn(), onchange: () => setHints(box.checked) });
  return h('div', { className: 'consent' }, h('label', { className: 'option' }, box, h('span', {}, tr('Podpowiadaj adresy'))), h('small', {}, tr('Wpisana miejscowość, ulica i numer domu trafią do państwowego rejestru adresów (GUGiK). Nic więcej.')));
}
