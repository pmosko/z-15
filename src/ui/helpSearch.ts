import { formatPl } from '../domain/dates';
import { ENTRIES, loadHelp, type Entry, type Topic, type Words } from '../help';
import { search } from '../help/search';
import { language, tr } from '../i18n';
import { ZUS_PAGE } from './app';
import { h, link, outside, textField } from './dom';

const TOPICS: Record<Topic, string> = { kto: tr('Kto i kiedy'), dni: tr('Ile dni'), rodzina: tr('Drugi rodzic i domownicy'), praca: tr('Praca'), zwolnienie: tr('Zwolnienie i załączniki'), daty: tr('Daty'), podpis: tr('Podpis i oddanie'), strona: tr('Druk i ta strona') };
const MAX = 8;
/** Odpowiedź z podstawą prawną. Przepisy podajemy po polsku w każdym języku, bo tak trzeba ich szukać. */
export const answer = (e: Entry, w: Words): Node[] => [h('p', {}, w.a), e.sure ? null : h('p', { className: 'unsure' }, tr('Przepisy nie mówią o tym w pełni wprost. Jeśli od tego zależą pieniądze, zapytaj kadry albo ZUS.')),
  h('p', { className: 'basis' }, ...(e.source ? [tr('Podstawa: '), h('span', { lang: 'pl' }, e.source), ' · '] : []), tr`sprawdzone ${formatPl(e.checkedAt)}`)].filter((x) => x !== null);

function item(e: Entry, w: Words, open = false): HTMLElement {
  const said = h('span', { role: 'status', className: 'muted' }), a = link(tr('Kopiuj link do tego pytania'), `#/pomoc/${e.id}`);
  // Zwykłe kliknięcie kopiuje. Gdy przeglądarka nie pozwala, link po prostu otwiera to pytanie.
  a.addEventListener('click', (ev) => { if (!navigator.clipboard || ev.ctrlKey || ev.metaKey || ev.shiftKey) return; ev.preventDefault(); void navigator.clipboard.writeText(a.href).then(() => { said.textContent = tr('Link skopiowany.'); }, () => { location.hash = a.hash; }); });
  return h('details', { className: 'answer', open, 'data-entry': e.id }, h('summary', {}, w.q), ...answer(e, w), h('p', { className: 'basis' }, a, ' ', said));
}
/** Wyszukiwarka pytań. Wpisany tekst nie trafia ani do adresu strony, ani do pamięci. */
export function helpSearch(wanted?: string): HTMLElement {
  const count = h('p', { role: 'status', className: 'muted' }), out = h('div', { className: 'answers' });
  const box = h('section', { className: 'card', 'aria-label': tr('Pytania i odpowiedzi') });
  void loadHelp(language()).then((words) => {
    const byId = (id: string) => ENTRIES.find((e) => e.id === id)!;
    const all = () => { count.textContent = ''; out.replaceChildren(...(Object.keys(TOPICS) as Topic[]).map((t) => h('section', {}, h('h3', {}, TOPICS[t]), ...ENTRIES.filter((e) => e.topic === t).map((e) => item(e, words[e.id]!, e.id === wanted))))); };
    const show = (q: string) => {
      if (!q.trim()) { all(); return; }
      const ids = search(q, ENTRIES, words).slice(0, MAX);
      count.textContent = ids.length ? tr`Odpowiedzi: ${ids.length}` : '';
      if (ids.length) { out.replaceChildren(...ids.map((id, i) => item(byId(id), words[id]!, i === 0))); return; }
      count.textContent = tr('Nie mam na to odpowiedzi.'); out.replaceChildren(h('p', {}, tr('Spróbuj innym słowem albo zapytaj kadry lub '), outside('ZUS', ZUS_PAGE), '.'));
    };
    const field = textField(tr('Czego szukasz?'), '', show, { hint: tr('Np. zamknięte przedszkole, weekend, drugi rodzic. Tekst zostaje w Twojej przeglądarce.'), autocomplete: 'off' }), input = field.querySelector('input')!;
    input.type = 'search';
    box.append(field, count, out); all();
    if (wanted) out.querySelector(`[data-entry="${CSS.escape(wanted)}"]`)?.scrollIntoView({ block: 'center' });
  }, () => box.append(h('p', {}, tr('Nie udało się wczytać odpowiedzi. Odśwież stronę.'))));
  box.append(h('h2', {}, tr('Pytania i odpowiedzi')));
  return box;
}
