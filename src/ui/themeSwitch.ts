import { tr } from '../i18n';
import { h, tip } from './dom';
import { THEME_EVENT, readTheme, setTheme, type Theme } from './theme';

const NS = 'http://www.w3.org/2000/svg';
/** Rysowane ścieżkami, bo znaki ☀ i ☾ wyglądają inaczej na każdym systemie. */
const ICONS: Record<Theme, [tag: string, attrs: Record<string, string>][]> = {
  light: [['circle', { cx: '12', cy: '12', r: '4.2', fill: 'currentColor' }], ['path', { d: 'M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8', stroke: 'currentColor', 'stroke-width': '2', 'stroke-linecap': 'round' }]],
  system: [['circle', { cx: '12', cy: '12', r: '8.5', fill: 'none', stroke: 'currentColor', 'stroke-width': '2' }], ['path', { d: 'M12 3.5a8.5 8.5 0 0 1 0 17z', fill: 'currentColor' }]],
  dark: [['path', { d: 'M20.5 14.2A8.7 8.7 0 0 1 9.8 3.5a8.7 8.7 0 1 0 10.7 10.7z', fill: 'currentColor' }]],
};
function icon(t: Theme): SVGElement { return draw(ICONS[t]); }
const TEETH = Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4, p = (r: number) => `${(12 + r * Math.cos(a)).toFixed(1)} ${(12 + r * Math.sin(a)).toFixed(1)}`; return `M${p(7)}L${p(10)}`; }).join('');
export const gear = () => draw([['circle', { cx: '12', cy: '12', r: '5.6', fill: 'none', stroke: 'currentColor', 'stroke-width': '3' }], ['path', { d: TEETH, stroke: 'currentColor', 'stroke-width': '3.2', 'stroke-linecap': 'butt' }]]);
function draw(parts: [tag: string, attrs: Record<string, string>][]): SVGElement {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('aria-hidden', 'true');
  for (const [tag, attrs] of parts) { const el = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v); svg.append(el); }
  return svg;
}
export function themeSwitch(changed: () => void): HTMLElement {
  const all = ([['light', tr('Jasny')], ['system', tr('Jak w systemie')], ['dark', tr('Ciemny')]] as const).map(([t, name]) =>
    [t, tip(h('button', { type: 'button', 'aria-label': name, onclick: () => { setTheme(t); changed(); } }, icon(t)), name)] as const);
  const mark = () => { const now = readTheme(); for (const [t, b] of all) b.setAttribute('aria-pressed', String(t === now)); };
  addEventListener(THEME_EVENT, mark); mark();
  return h('div', { className: 'theme', role: 'group', 'aria-label': tr('Motyw') }, ...all.map(([, b]) => b));
}
