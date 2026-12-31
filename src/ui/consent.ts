import { tr } from '../i18n';
import { h } from './dom';

export const HINTS_KEY = 'z15.podpowiedzi', HINTS_EVENT = 'z15-podpowiedzi';
let memory = false;
/** Zgoda na pytanie rejestru adresów w trakcie pisania. Domyślnie nie. */
export function hintsOn(): boolean { try { return localStorage.getItem(HINTS_KEY) === '1' || memory; } catch { return memory; } }
export function setHints(on: boolean) {
  memory = on;
  try { if (on) localStorage.setItem(HINTS_KEY, '1'); else localStorage.removeItem(HINTS_KEY); } catch { /* wybór działa do zamknięcia karty */ }
  dispatchEvent(new Event(HINTS_EVENT));
}
export function hintsSwitch(): HTMLElement {
  const box = h('input', { type: 'checkbox', checked: hintsOn(), onchange: () => setHints(box.checked) });
  return h('div', { className: 'consent' }, h('label', { className: 'option' }, box, h('span', {}, tr('Podpowiadaj adresy'))), h('small', {}, tr('Wpisana miejscowość, ulica i numer domu trafią do państwowego rejestru adresów (GUGiK). Nic więcej.')));
}
