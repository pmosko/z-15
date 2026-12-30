import type { App } from '../app';
import { choice, h, link } from '../dom';
import { VIEWS, type FieldContext } from '../fields/index';
import { hashOf, type Section } from '../router';
import { readTheme, setTheme, type Theme } from '../theme';
import { childrenSection, meSection } from './people';
import { transferCard, wipeCard } from './transfer';

export const SECTION_NAMES: Record<Section, string> = { ty: 'Ty', dzieci: 'Dzieci i drugi rodzic', pracodawca: 'Pracodawca', kopia: 'Kopia i przenoszenie', wyglad: 'Wygląd' };
const views: Record<Section, (c: FieldContext) => HTMLElement[]> = {
  ty: meSection, dzieci: childrenSection, pracodawca: (c) => [h('section', { className: 'card', 'aria-label': 'Pracodawca' }, ...VIEWS.payer(c))],
  kopia: ({ app }) => [transferCard(app), wipeCard(app)],
  wyglad: () => [h('section', { className: 'card' }, choice<Theme>('Motyw', [['system', 'Jak w systemie'], ['light', 'Jasny'], ['dark', 'Ciemny']], readTheme(), setTheme).el)],
};
export function renderData(root: HTMLElement, app: App, section: Section) {
  const ctx: FieldContext = { app, data: true, live: (fn) => { fn(); app.live(fn); } };
  root.append(h('div', { className: 'split' },
    h('nav', { className: 'sections', 'aria-label': 'Dane' }, ...(Object.keys(SECTION_NAMES) as Section[]).map((k) => { const a = link(SECTION_NAMES[k], hashOf({ page: 'data', section: k })); if (k === section) a.setAttribute('aria-current', 'page'); return a; })),
    h('div', {}, h('h1', {}, SECTION_NAMES[section]), section === 'wyglad' ? null : h('p', { className: 'lead' }, 'Zapisuje się samo, tylko w tej przeglądarce. Zmiana dotyczy nowych wniosków, a wcześniejsze zostają bez zmian.'), ...views[section](ctx))));
}
