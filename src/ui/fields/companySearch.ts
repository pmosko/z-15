import { byName, byNip, nipOf, understand, type Company } from '../../lookup/company';
import { wasAborted } from '../../lookup/http';
import { today } from '../app';
import { button, h, textField } from '../dom';

const NOTHING = 'Nic nie znaleziono. Wpisz całe słowa z nazwy albo NIP z paska wypłaty. Możesz też wypełnić pola poniżej ręcznie.';
/** Pyta dopiero po „Szukaj”. Wybrana firma z rejestru GLEIF dostaje NIP z KRS. */
export function companySearch(use: (c: Company) => void): HTMLElement {
  let query = '', now: AbortController | null = null;
  const status = h('p', { role: 'status', className: 'status' }), results = h('ul', { className: 'found' });
  const say = (t: string) => { status.textContent = t; };
  const guard = async (work: (signal: AbortSignal) => Promise<void>) => {
    now?.abort(); const c = new AbortController(); now = c;
    try { await work(c.signal); } catch (e) { if (!wasAborted(e) && now === c) say('Rejestr teraz nie odpowiada. Spróbuj później albo wpisz dane ręcznie.'); }
  };
  const take = (c: Company) => guard(async (signal) => {
    results.replaceChildren(); let nip = c.nip;
    if (!nip && c.krs) { say('Sprawdzam NIP w KRS…'); nip = await nipOf(c.krs, signal).catch((e) => { if (wasAborted(e)) throw e; return ''; }); }
    if (!box.isConnected || signal.aborted) return;
    use({ ...c, nip }); say(nip ? `Wpisano: ${c.name}. Sprawdź, czy to na pewno Twój pracodawca.` : 'Nazwa wpisana. NIP-u nie ma w rejestrze, przepisz go z paska wypłaty.');
  });
  const search = () => guard(async (signal) => {
    results.replaceChildren(); const q = understand(query);
    if (q.kind === 'short') return say('Wpisz nazwę firmy albo NIP.');
    if (q.kind === 'badNip') return say('Ten NIP jest błędny. Powinien mieć 10 cyfr i poprawną sumę kontrolną.');
    say('Szukam…');
    const list = q.kind === 'nip' ? await byNip(q.nip, today(), signal) : await byName(q.name, signal);
    if (!box.isConnected) return;
    say(list.length ? `Znalezione firmy: ${list.length}. Wybierz swoją.` : NOTHING);
    results.replaceChildren(...list.map((c) => h('li', {}, h('button', { type: 'button', onclick: () => void take(c) }, h('strong', {}, c.name), h('span', {}, [c.place, c.nip ? `NIP ${c.nip}` : c.krs && `KRS ${c.krs}`].filter(Boolean).join(', '))))));
  });
  const input = textField('Znajdź pracodawcę', '', (v) => { query = v; }, { hint: 'Nazwa albo NIP. Po „Szukaj” wpisany tekst trafi do publicznych rejestrów firm.' });
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); void search(); } });
  const box = h('div', { className: 'search' }, h('div', { className: 'search-row' }, input, button('Szukaj', () => void search(), 'btn')), status, results);
  return box;
}
