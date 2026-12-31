import type { Lang } from '../i18n';
import type { Theme } from './theme';

const NS = 'http://www.w3.org/2000/svg';
type Part = [tag: string, attrs: Record<string, string>];
export function draw(parts: Part[], box = '0 0 24 24'): SVGElement {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', box); svg.setAttribute('aria-hidden', 'true');
  for (const [tag, attrs] of parts) { const el = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v); svg.append(el); }
  return svg;
}
/** Rysowane ścieżkami, bo znaki ☀ i ☾ wyglądają inaczej na każdym systemie. */
const THEMES: Record<Theme, Part[]> = {
  light: [['circle', { cx: '12', cy: '12', r: '4.2', fill: 'currentColor' }], ['path', { d: 'M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8', stroke: 'currentColor', 'stroke-width': '2', 'stroke-linecap': 'round' }]],
  system: [['circle', { cx: '12', cy: '12', r: '8.5', fill: 'none', stroke: 'currentColor', 'stroke-width': '2' }], ['path', { d: 'M12 3.5a8.5 8.5 0 0 1 0 17z', fill: 'currentColor' }]],
  dark: [['path', { d: 'M20.5 14.2A8.7 8.7 0 0 1 9.8 3.5a8.7 8.7 0 1 0 10.7 10.7z', fill: 'currentColor' }]],
};
/** Lupa z plusem albo minusem. */
export const magnifier = (out = false) => draw([['circle', { cx: '10.5', cy: '10.5', r: '7', fill: 'none', stroke: 'currentColor', 'stroke-width': '2' }], ['path', { d: `M15.7 15.7 21 21M7.5 10.5h6${out ? '' : 'M10.5 7.5v6'}`, stroke: 'currentColor', 'stroke-width': '2', 'stroke-linecap': 'round' }]]);
export const themeIcon = (t: Theme) => draw(THEMES[t]);
const TEETH = Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4, p = (r: number) => `${(12 + r * Math.cos(a)).toFixed(1)} ${(12 + r * Math.sin(a)).toFixed(1)}`; return `M${p(7)}L${p(10)}`; }).join('');
export const gear = () => draw([['circle', { cx: '12', cy: '12', r: '5.6', fill: 'none', stroke: 'currentColor', 'stroke-width': '3' }], ['path', { d: TEETH, stroke: 'currentColor', 'stroke-width': '3.2', 'stroke-linecap': 'butt' }]]);

const area = (fill: string, x: number, y: number, width: number, height: number): Part => ['rect', { fill, x: String(x), y: String(y), width: String(width), height: String(height) }];
const line = (d: string, stroke: string, width: number): Part => ['path', { d, stroke, 'stroke-width': String(width), fill: 'none' }];
/** Flagi też rysujemy, bo Windows zamiast flag z emoji pokazuje litery. */
const FLAGS: Record<Lang, Part[]> = {
  pl: [area('#ffffff', 0, 0, 24, 8), area('#dc143c', 0, 8, 24, 8)],
  en: [area('#012169', 0, 0, 24, 16), line('M0 0 24 16M24 0 0 16', '#ffffff', 3.2), line('M0 0 24 16M24 0 0 16', '#c8102e', 1.3), line('M12 0V16M0 8H24', '#ffffff', 5.2), line('M12 0V16M0 8H24', '#c8102e', 3)],
  uk: [area('#0057b7', 0, 0, 24, 8), area('#ffd700', 0, 8, 24, 8)],
};
export function flag(l: Lang): SVGElement { const f = draw(FLAGS[l], '0 0 24 16'); f.classList.add('flag'); return f; }
