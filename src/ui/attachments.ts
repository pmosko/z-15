import { tr } from '../i18n';
import type { IsoDate } from '../domain/types';
import { draftDays } from '../domain/ledger';
import type { Draft } from '../domain/types';
import { choice, h } from './dom';

/** Druk nie pyta o powód opieki nad zdrowym dzieckiem, a od niego zależy załącznik. */
const REASONS = {
  closed: [tr('Zamknięto żłobek, przedszkole lub szkołę'), tr('Twoje oświadczenie o zamknięciu placówki')],
  nanny: [tr('Choruje niania lub dzienny opiekun'), tr('oświadczenie albo zaświadczenie lekarskie opiekuna')],
  parent: [tr('Drugi rodzic lub małżonek, który zajmuje się dzieckiem, rodzi, choruje lub jest w szpitalu'), tr('zaświadczenie lekarskie tej osoby')],
  isolation: [tr('Dziecko jest w izolacji'), tr('decyzja o izolacji dziecka')],
} as const;
type Reason = keyof typeof REASONS;

export const ATTACHMENTS = [
  tr('chore dziecko lub inna chora osoba: nic, jeśli zwolnienie jest elektroniczne; przy zwolnieniu z zagranicy samo zaświadczenie'),
  tr('zamknięty żłobek, przedszkole lub szkoła: Twoje oświadczenie'),
  tr('chora niania lub dzienny opiekun: oświadczenie albo zaświadczenie lekarskie opiekuna'),
  tr('poród, choroba lub pobyt drugiego rodzica w szpitalu: zaświadczenie lekarskie'),
  tr('izolacja dziecka: decyzja'),
  tr('dziecko z orzeczeniem od 14 lat (zdrowe: od 8 lat): orzeczenie'),
];
const ZUS = () => h('p', { className: 'muted' }, tr('Gdy zasiłek wypłaca ZUS, pracodawca dołącza zaświadczenie Z-3.'));
const list = () => h('ul', {}, ...ATTACHMENTS.map((a) => h('li', {}, a)));
export const attachments = () => h('div', {}, list(), ZUS());

/** Załączniki do tego wniosku. Powód zostaje tylko na ekranie: nie trafia na druk ani do zapisu. */
export function ownAttachments(d: Draft, birth: IsoDate | null): HTMLElement {
  // Trzeci wiersz druku to dokładnie te dni, do których potrzebne jest orzeczenie.
  const certificate = draftDays(d, birth).some((x) => x.row === 'c') ? [tr('orzeczenie o niepełnosprawności dziecka')] : [];
  const out = h('ul', { className: 'papers', 'aria-live': 'polite' }), put = (...items: string[]) => { out.replaceChildren(...items.map((t) => h('li', {}, t))); out.hidden = !items.length; };
  const healthy = d.kind === 'healthy';
  put(...(healthy ? [] : [tr('zwolnienia elektronicznego (e-ZLA) nie dołączasz, bo pracodawca widzi je w ZUS'), tr('zwolnienie z zagranicy: dołącz samo zaświadczenie')]), ...certificate);
  return h('section', { className: 'card', 'aria-labelledby': 'papers' }, h('h2', { id: 'papers' }, tr('Co dołączyć do tego wniosku')),
    healthy ? choice<Reason>(tr('Dlaczego opiekujesz się zdrowym dzieckiem?'), (Object.keys(REASONS) as Reason[]).map((r) => [r, REASONS[r][0]] as [Reason, string]), null, (r) => put(REASONS[r][1], ...certificate), h('small', {}, tr('Pytamy tylko po to, żeby wskazać załącznik. Odpowiedź nie trafia na druk i nie jest zapisywana.'))).el : null,
    out, ZUS(), h('details', {}, h('summary', {}, tr('Załączniki w innych sytuacjach')), list()));
}
