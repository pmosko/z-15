import templateUrl from '../assets/z15.pdf?url';
import { formatPl } from '../domain/dates';
import { ENTRIES, loadHelp, type Entry, type Topic, type Words } from '../help';
import { cite } from '../help/refs';
import { search } from '../help/search';
import { language, tr } from '../i18n';
import { GUIDE, ZUS_PAGE } from './app';
import { h, link, outside, textField } from './dom';

const TOPICS: Record<Topic, string> = { kto: tr('Kto i kiedy'), dni: tr('Ile dni'), rodzina: tr('Drugi rodzic i domownicy'), praca: tr('Praca'), zwolnienie: tr('Zwolnienie i załączniki'), daty: tr('Daty'), podpis: tr('Podpis i oddanie'), strona: tr('Druk i ta strona') };
const MAX = 8;
/** Odpowiedź z podstawą prawną i przypisami. Przepisy podajemy po polsku w każdym języku, bo tak trzeba ich szukać. */
export function answer(e: Entry, w: Words): Node[] {
  const { parts, refs } = cite(e.source ?? '');
  return [h('p', {}, w.a), w.doubt ? h('p', { className: 'unsure' }, `${w.doubt} `, tr('Jeśli od tego zależą pieniądze, zapytaj kadry albo ZUS.')) : null,
    e.id === 'pelny-druk' ? h('p', {}, outside(tr('Otwórz pusty druk ZUS (PDF)'), templateUrl)) : null,
    h('p', { className: 'basis' }, ...(e.source ? [tr('Podstawa: '), h('span', { lang: 'pl' }, ...parts.flatMap(([text, n]) => [text, n ? h('sup', {}, `[${n}]`) : null])), ' · '] : []), tr`sprawdzone ${formatPl(e.checkedAt)}`),
    refs.length ? h('ol', { className: 'refs', lang: 'pl' }, ...refs.map((r) => h('li', {}, outside(r.name, r.url)))) : null].filter((x) => x !== null);
}

function item(e: Entry, w: Words, open = false): HTMLElement {
  const said = h('span', { role: 'status', className: 'muted' }), a = link(tr('Kopiuj link do tego pytania'), `#/pomoc/${e.id}`);
  // Zwykłe kliknięcie kopiuje. Gdy przeglądarka nie pozwala, link po prostu otwiera to pytanie.
  a.addEventListener('click', (ev) => { if (!navigator.clipboard || ev.ctrlKey || ev.metaKey || ev.shiftKey) return; ev.preventDefault(); void navigator.clipboard.writeText(a.href).then(() => { said.textContent = tr('Link skopiowany.'); }, () => { location.hash = a.hash; }); });
  return h('details', { className: 'answer', open, 'data-entry': e.id }, h('summary', {}, w.q), ...answer(e, w), h('p', { className: 'basis' }, a, ' ', said));
}
/** Wyszukiwarka pytań. Wpisany tekst nie trafia ani do adresu strony, ani do pamięci. */
export function helpSearch(wanted?: string): HTMLElement {
  const title = tr('Pytania i odpowiedzi'), count = h('p', { role: 'status', className: 'muted' }), out = h('div', { className: 'answers' });
  const ready = loadHelp(language()), byId = (id: string) => ENTRIES.find((e) => e.id === id)!;
  let query = '';
  const show = (q: string) => { query = q; void ready.then((words) => { if (q === query) draw(q, words); }, () => { count.textContent = tr('Nie udało się wczytać odpowiedzi. Odśwież stronę.'); }); };
  const draw = (q: string, words: Record<string, Words>) => {
    if (!q.trim()) {
      count.textContent = '';
      out.replaceChildren(...((Object.keys(TOPICS) as Topic[]).map((t) => h('section', {}, h('h3', {}, TOPICS[t]), ...ENTRIES.filter((e) => e.topic === t).map((e) => item(e, words[e.id]!, e.id === wanted))))));
      return;
    }
    const ids = search(q, ENTRIES, words).slice(0, MAX);
    count.textContent = ids.length ? tr`Odpowiedzi: ${ids.length}` : tr('Nie mamy na to odpowiedzi.');
    out.replaceChildren(...(ids.length ? ids.map((id, i) => item(byId(id), words[id]!, i === 0)) : [h('p', {}, tr('Spróbuj innym słowem albo zapytaj kadry lub '), outside('ZUS', ZUS_PAGE), '.')]));
  };
  const field = textField(tr('Czego szukasz?'), '', show, { hint: tr('Np. zamknięte przedszkole, weekend, drugi rodzic. Tekst zostaje w Twojej przeglądarce.'), autocomplete: 'off' });
  field.querySelector('input')!.type = 'search';
  show('');
  if (wanted) void ready.then(() => out.querySelector(`[data-entry="${CSS.escape(wanted)}"]`)?.scrollIntoView({ block: 'center' }), () => { /* komunikat już jest */ });
  return h('section', { className: 'card', 'aria-label': title }, h('h2', {}, title), field, h('div', { className: 'found' }, count, out),
    h('p', { className: 'links' }, link(tr('Krótki poradnik na jednej stronie'), GUIDE[language()])));
}
