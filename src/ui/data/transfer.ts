import { LANG_KEY, tr } from '../../i18n';
import { samePayer } from '../../domain/ledger';
import type { State } from '../../domain/types';
import { MIN_PASSWORD, decryptState, encryptState } from '../../store/crypto';
import { doubtful, isEmpty, merge, sameOwner } from '../../store/transfer';
import { isPhone, today, type App } from '../app';
import { button, confirmButton, h, textField } from '../dom';
import { download } from '../pdf';
import { setHints } from '../consent';
import { THEME_KEY, setTheme } from '../theme';

export const LAST_EXPORT = 'z15.lastExport';
export const wipeCard = (app: App) => h('section', { className: 'card' }, h('h2', {}, tr('Usuń dane')), h('p', { className: 'lead' }, tr('Usuwa z tej przeglądarki wszystkie dane i historię. Tego nie da się cofnąć.')),
  confirmButton(tr('Usuń wszystko'), tr('Tak, usuń wszystko'), () => {
    app.store.clear();
    try { localStorage.removeItem(LAST_EXPORT); localStorage.removeItem(THEME_KEY); localStorage.removeItem(LANG_KEY); } catch { /* pamięć zablokowana */ }
    setTheme('system'); setHints(false); app.setSession(null); app.refresh(); app.notify(tr('Dane usunięte.'));
  }));

const fullName = (p: { firstName: string; lastName: string }) => `${p.firstName} ${p.lastName}`.trim() || tr('osoba bez imienia');
/** Co się stanie po dołączeniu: to samo liczymy, zanim cokolwiek zapiszemy. */
function whatHappens(mine: State, file: State): string[] {
  const next = merge(mine, file), records = (s: State) => s.applications.length + (s.profiles ?? []).reduce((n, p) => n + p.applications.length, 0), out: string[] = [];
  if (isEmpty(mine)) return [tr('Ta przeglądarka jest pusta, więc wczytamy wszystko.')];
  if (!sameOwner(mine, file)) out.push(tr`To dane innej osoby. Dołączymy je jako profil: ${fullName(file.applicant)}. Twoje zostają bez zmian.`);
  else out.push(tr('To Twoje dane. Obecne imię, adres i konto zostają, a z pliku dojdzie to, czego tu nie ma.'));
  const more = records(next) - records(mine), kids = next.children.length - mine.children.length, days = next.manual.length - mine.manual.length;
  out.push(tr`Nowe wnioski: ${more}. Nowe dzieci: ${kids}. Nowe wpisy dni: ${days}.`);
  if (doubtful(next).length > doubtful(mine).length) out.push(tr('Część dni jest wpisana samą liczbą, a te osoby mają też wnioski z tego roku. Sprawdź w Dniach opieki, czy nie liczą się podwójnie.'));
  const lost = file.payer.name.trim();
  if (sameOwner(mine, file) && lost && ![next.payer, ...(next.otherPayers ?? [])].some((p) => samePayer(p, file.payer))) out.push(tr`Pracodawcy z pliku (${lost}) nie dołączymy, bo masz tu innego. Jeśli nadal tam pracujesz, dodaj go w dziale Pracodawca.`);
  return out;
}
export function transferCard(app: App): HTMLElement {
  let out = '', inn = '', file: File | null = null;
  const chosen = h('small', {}, tr('nie wybrano')), picker = h('input', { id: 'import', className: 'sr', type: 'file', accept: '.z15,application/json', onchange: () => take(picker.files?.[0] ?? null) });
  const msg = h('p', { role: 'status', className: 'status' }), preview = h('div', { className: 'stack' });
  const take = (f: File | null) => { file = f; chosen.textContent = f?.name ?? tr('nie wybrano'); preview.replaceChildren(); msg.textContent = ''; };
  const pass = (label: string, commit: (v: string) => void, hint?: string) => textField(label, '', commit, { type: 'password', autocomplete: 'new-password', hint });
  const importFile = async () => {
    preview.replaceChildren();
    if (!file) { msg.textContent = tr('Wybierz plik eksportu.'); return; }
    msg.textContent = tr('Odszyfrowuję…');
    const r = await decryptState(await file.text(), inn);
    if (!r.ok) { msg.textContent = { password: tr('Złe hasło albo zmieniony plik. Twoje dane są bez zmian.'), corrupt: tr('To nie jest poprawny plik eksportu. Twoje dane są bez zmian.'), newer: tr('Plik pochodzi z nowszej wersji aplikacji. Odśwież stronę i spróbuj ponownie. Twoje dane są bez zmian.') }[r.reason]; return; }
    const st = r.state, apply = (fn: (x: State) => State) => { if (app.save(fn)) { app.setSession(null); app.refresh(); app.notify(tr('Dane wczytane.')); } };
    msg.textContent = '';
    const names = [st.applicant, ...(st.profiles ?? []).map((p) => st.parents.find((x) => x.id === p.id)).filter((p) => p !== undefined)].map(fullName).join(', ');
    preview.replaceChildren(h('div', { className: 'note stack' }, h('p', {}, h('strong', {}, tr`W pliku: ${names}`), tr`, dzieci: ${st.children.length}, wnioski: ${st.applications.length}, inne wpisy: ${st.manual.length}.`), h('ul', {}, ...whatHappens(app.store.get(), st).map((t) => h('li', {}, t))),
      h('div', { className: 'actions' }, button(tr('Dołącz do obecnych'), () => apply((x) => merge(x, st)), 'btn primary'), confirmButton(tr('Zastąp obecne'), tr('Na pewno zastąpić?'), () => apply(() => st)))));
  };
  /** Gotowy, zaszyfrowany plik albo null, gdy hasło jest za krótkie. */
  const make = async (): Promise<File | null> => {
    if (out.length < MIN_PASSWORD) { msg.textContent = tr`Hasło musi mieć co najmniej ${MIN_PASSWORD} znaków.`; return null; }
    msg.textContent = tr('Szyfruję…');
    return new File([await encryptState(app.store.get(), out)], `z15-dane-${today()}.z15`, { type: 'application/json' });
  };
  const done = (text: string) => { try { localStorage.setItem(LAST_EXPORT, today()); } catch { /* pamięć zablokowana */ } msg.textContent = text; };
  const save = async () => { const f = await make(); if (f) { download(f, f.name, f.type); done(tr('Plik zapisany.')); } };
  // Telefon przekaże plik od razu do komunikatora czy na dysk. Rozszerzenie .z15 nie wszędzie przechodzi, stąd kopia w .json.
  const share = async () => { const f = await make(); if (!f) return; try { await navigator.share({ files: [new File([f], f.name.replace(/z15$/, 'json'), { type: f.type })] }); done(tr('Plik wysłany.')); } catch { msg.textContent = tr('Nie wysłano. Możesz zapisać plik i wysłać go samodzielnie.'); } };
  const canShare = isPhone() && !!navigator.canShare?.({ files: [new File(['{}'], 'z15.json', { type: 'application/json' })] });
  const card = h('section', { className: 'card drop', 'aria-label': tr('Przenoszenie danych') }, h('h2', {}, tr('Zaszyfrowany plik')),
    h('p', { className: 'lead' }, tr('Zaszyfrowany plik przeniesie dane na telefon, drugi komputer albo do drugiego rodzica. Przeglądarka może kiedyś wyczyścić dane, więc warto mieć kopię. Zapomnianego hasła nie da się odzyskać.')),
    h('h3', {}, tr('Zapisz')), pass(tr`Hasło do nowego pliku (co najmniej ${MIN_PASSWORD} znaków)`, (v) => { out = v; }, tr('Podaj je drugiej osobie inną drogą niż plik, np. przez telefon.')),
    h('div', { className: 'actions' }, button(tr('Eksportuj'), () => void save(), 'btn primary'), canShare && button(tr('Wyślij plik'), () => void share())),
    h('h3', {}, tr('Wczytaj')), h('div', { className: 'field file' }, h('label', { htmlFor: 'import' }, tr('Plik eksportu')), picker, h('label', { htmlFor: 'import', className: 'btn', 'aria-hidden': 'true' }, tr('Wybierz plik')), chosen),
    pass(tr('Hasło do pliku'), (v) => { inn = v; }), h('div', { className: 'actions' }, button(tr('Wczytaj plik'), () => void importFile())), msg, preview);
  // Upuszczenie pliku poza kartą otworzyłoby go zamiast strony.
  card.addEventListener('dragover', (e) => { e.preventDefault(); card.classList.add('over'); });
  card.addEventListener('dragleave', (e) => { if (!card.contains(e.relatedTarget as Node | null)) card.classList.remove('over'); });
  card.addEventListener('drop', (e) => { e.preventDefault(); card.classList.remove('over'); const f = e.dataTransfer?.files[0]; if (f) take(f); });
  return card;
}
