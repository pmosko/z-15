import { tr } from '../i18n';
import { h, tip } from './dom';
import { themeIcon } from './icons';
import { THEME_EVENT, nextTheme, readTheme, setTheme, type Theme } from './theme';

const NAMES: Record<Theme, string> = { light: tr('jasny'), system: tr('jak w systemie'), dark: tr('ciemny') };
const darkOutside = () => matchMedia('(prefers-color-scheme: dark)').matches;
/** Jeden przycisk: pokazuje obecny motyw, a kliknięcie przechodzi do następnego. */
export function themeSwitch(changed: () => void): HTMLElement {
  const label = () => tr`Motyw: ${NAMES[readTheme()]}. Kliknij, żeby zmienić na: ${NAMES[nextTheme(readTheme(), darkOutside())]}`;
  const b = tip(h('button', { type: 'button', className: 'icon theme', onclick: () => { setTheme(nextTheme(readTheme(), darkOutside())); changed(); } }), label);
  const mark = () => { b.replaceChildren(themeIcon(readTheme())); b.dataset.now = readTheme(); b.setAttribute('aria-label', label()); };
  addEventListener(THEME_EVENT, mark); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', mark); mark();
  return b;
}
