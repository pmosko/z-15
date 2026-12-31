import { tr } from '../../i18n';
import type { App } from '../app';
import { h, link, rejudge } from '../dom';
import { VIEWS, type FieldContext } from '../fields/index';
import { hashOf, type Section } from '../router';
import { childrenSection, meSection } from './people';
import { payersSection, profilesSection, whoPicker } from '../profiles';
import { linkCard, transferCard, wipeCard } from './transfer';

export const SECTION_NAMES: Record<Section, string> = { ty: tr('Ty'), dzieci: tr('Dzieci i drugi rodzic'), pracodawca: tr('Pracodawca'), osoby: tr('Profile'), kopia: tr('Kopia i przenoszenie') };
const views: Record<Section, (c: FieldContext) => HTMLElement[]> = {
  ty: meSection, dzieci: childrenSection, pracodawca: (c) => payersSection(c.app, () => VIEWS.payer(c)), osoby: ({ app }) => profilesSection(app),
  kopia: ({ app }) => [linkCard(app), transferCard(app), wipeCard(app)].filter((x) => x !== null),
};
export function renderData(root: HTMLElement, app: App, section: Section) {
  const ctx: FieldContext = { app, data: true, live: (fn) => { fn(); app.live(fn); } };
  root.append(h('div', { className: 'split' },
    h('nav', { className: 'sections', 'aria-label': tr('Dane') }, ...(Object.keys(SECTION_NAMES) as Section[]).map((k) => { const a = link(SECTION_NAMES[k], hashOf({ page: 'data', section: k })); if (k === section) a.setAttribute('aria-current', 'page'); return a; })),
    h('div', {}, h('h1', {}, SECTION_NAMES[section]), ['ty', 'pracodawca'].includes(section) ? whoPicker(app) : null, section === 'kopia' || section === 'osoby' ? null : h('p', { className: 'lead' }, tr('Zapisuje się samo, tylko w tej przeglądarce. Zmiana dotyczy nowych wniosków, a wcześniejsze zostają bez zmian.')), ...views[section](ctx))));
  app.live(() => rejudge(root));
}
