import { tr } from '../../i18n';
import { MANY, byName, byNip, nipOf, understand, type Company } from '../../lookup/company';
import { wasAborted } from '../../lookup/http';
import { today } from '../app';
import { button, h, textField } from '../dom';

const NOTHING = tr('Nic nie znaleziono. Wpisz całe słowa z nazwy albo NIP z paska wypłaty. Możesz też wypełnić pola poniżej ręcznie.');
/** Pyta dopiero po „Szukaj”. Wybrana firma z rejestru GLEIF dostaje NIP z KRS, chyba że podał go już rejestr (CEIDG). */
export function companySearch(use: (c: Company) => void): HTMLElement {
  let query = '', now: AbortController | null = null;
  const status = h('p', { role: 'status', className: 'status' }), results = h('ul', { className: 'found' });
  const say = (t: string) => { status.textContent = t; };
  const guard = async (work: (signal: AbortSignal) => Promise<void>) => {
    now?.abort(); const c = new AbortController(); now = c;
    try { await work(c.signal); } catch (e) { if (!wasAborted(e) && now === c) say(tr('Rejestr teraz nie odpowiada. Spróbuj później albo wpisz dane ręcznie.')); }
  };
  const take = (c: Company) => guard(async (signal) => {
    results.replaceChildren(); let nip = c.nip;
    if (!nip && c.krs) { say(tr('Sprawdzanie NIP-u w KRS…')); nip = await nipOf(c.krs, signal).catch((e) => { if (wasAborted(e)) throw e; return ''; }); }
    if (!box.isConnected || signal.aborted) return;
    use({ ...c, nip }); say(nip ? tr`Wpisano: ${c.name}. Sprawdź, czy to na pewno Twój pracodawca.` : tr('Nazwa wpisana. NIP-u nie ma w rejestrze, przepisz go z paska wypłaty.'));
  });
  const search = () => guard(async (signal) => {
    results.replaceChildren(); const q = understand(query);
    if (q.kind === 'short') return say(tr('Wpisz nazwę firmy albo NIP.'));
    if (q.kind === 'badNip') return say(tr('Ten NIP jest błędny. Sprawdź, czy ma 10 cyfr i czy nie ma w nim pomyłki.'));
    say(tr('Szukanie…'));
    const list = q.kind === 'nip' ? await byNip(q.nip, today(), signal) : await byName(q.name, signal);
    if (!box.isConnected) return;
    say(list.length >= MANY ? tr`Pokazujemy pierwsze ${MANY} firm. Jeśli nie ma Twojej, wpisz więcej słów z nazwy albo NIP.` : list.length ? tr`Znalezione firmy: ${list.length}. Wybierz swojego pracodawcę.` : NOTHING);
    results.replaceChildren(...list.map((c) => h('li', {}, h('button', { type: 'button', onclick: () => void take(c) }, h('strong', {}, c.name), h('span', {}, [c.place, c.nip ? tr`NIP ${c.nip}` : c.krs && tr`KRS ${c.krs}`].filter(Boolean).join(', '))))));
  });
  const input = textField(tr('Znajdź pracodawcę'), '', (v) => { query = v; }, { hint: tr('Wpisz nazwę albo NIP. Gdy klikniesz „Szukaj”, tekst trafi do publicznych rejestrów firm.') });
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); void search(); } });
  const box = h('div', { className: 'search' }, h('div', { className: 'search-row' }, input, button(tr('Szukaj'), () => void search(), 'btn')), status, results);
  return box;
}
