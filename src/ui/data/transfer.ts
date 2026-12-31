import { familyRecords } from '../../domain/profiles';
import type { State } from '../../domain/types';
import { MIN_PASSWORD, decryptState, encryptState } from '../../store/crypto';
import { isEmpty, merge, sameOwner } from '../../store/transfer';
import { isPhone, today, type App } from '../app';
import { button, confirmButton, h, textField } from '../dom';
import { download } from '../pdf';
import { setHints } from '../consent';
import { THEME_KEY, setTheme } from '../theme';

export const LAST_EXPORT = 'z15.lastExport';
export const wipeCard = (app: App) => h('section', { className: 'card' }, h('h2', {}, 'Usuń dane'), h('p', { className: 'lead' }, 'Usuwa z tej przeglądarki wszystkie dane i historię. Tego nie da się cofnąć.'),
  confirmButton('Usuń wszystko', 'Tak, usuń wszystko', () => {
    app.store.clear();
    try { localStorage.removeItem(LAST_EXPORT); localStorage.removeItem(THEME_KEY); } catch { /* pamięć zablokowana */ }
    setTheme('system'); setHints(false); app.setSession(null); app.refresh(); app.notify('Dane usunięte.');
  }));

const fullName = (p: { firstName: string; lastName: string }) => `${p.firstName} ${p.lastName}`.trim() || 'osoba bez imienia';
/** Co się stanie po dołączeniu: to samo liczymy, zanim cokolwiek zapiszemy. */
function whatHappens(mine: State, file: State): string[] {
  const next = merge(mine, file), records = (s: State) => s.applications.length + (s.profiles ?? []).reduce((n, p) => n + p.applications.length, 0), out: string[] = [];
  if (isEmpty(mine)) return ['Ta przeglądarka jest pusta, więc wczytamy wszystko.'];
  if (!sameOwner(mine, file)) out.push(`To dane innej osoby. Dołączymy je jako profil: ${fullName(file.applicant)}. Twoje zostają bez zmian.`);
  else out.push('To Twoje dane. Obecne imię, adres i konto zostają, a z pliku dojdzie to, czego tu nie ma.');
  const more = records(next) - records(mine), kids = next.children.length - mine.children.length, days = next.manual.length - mine.manual.length;
  out.push(`Nowe wnioski: ${more}. Nowe dzieci: ${kids}. Nowe wpisy dni: ${days}.`);
  if (next.manual.some((m) => !m.period && m.who === 'parent' && familyRecords(next).some((r) => r.personId === m.personId && r.record.draft.periods.some((p) => p.from.startsWith(String(m.year)))))) out.push('Dni drugiego rodzica są też wpisane ręcznie samą liczbą. Sprawdź w Dniach opieki, czy nie liczą się podwójnie.');
  return out;
}
export function transferCard(app: App): HTMLElement {
  let out = '', inn = '', file: File | null = null;
  const chosen = h('small', {}, 'nie wybrano'), picker = h('input', { id: 'import', className: 'sr', type: 'file', accept: '.z15,application/json', onchange: () => take(picker.files?.[0] ?? null) });
  const msg = h('p', { role: 'status', className: 'status' }), preview = h('div', { className: 'stack' });
  const take = (f: File | null) => { file = f; chosen.textContent = f?.name ?? 'nie wybrano'; preview.replaceChildren(); msg.textContent = ''; };
  const pass = (label: string, commit: (v: string) => void, hint?: string) => textField(label, '', commit, { type: 'password', autocomplete: 'new-password', hint });
  const importFile = async () => {
    preview.replaceChildren();
    if (!file) { msg.textContent = 'Wybierz plik eksportu.'; return; }
    msg.textContent = 'Odszyfrowuję…';
    const r = await decryptState(await file.text(), inn);
    if (!r.ok) { msg.textContent = { password: 'Złe hasło albo zmieniony plik. Twoje dane są bez zmian.', corrupt: 'To nie jest poprawny plik eksportu. Twoje dane są bez zmian.', newer: 'Plik pochodzi z nowszej wersji aplikacji. Odśwież stronę i spróbuj ponownie. Twoje dane są bez zmian.' }[r.reason]; return; }
    const st = r.state, apply = (fn: (x: State) => State) => { if (app.save(fn)) { app.setSession(null); app.refresh(); app.notify('Dane wczytane.'); } };
    msg.textContent = '';
    const names = [st.applicant, ...(st.profiles ?? []).map((p) => st.parents.find((x) => x.id === p.id)).filter((p) => p !== undefined)].map(fullName).join(', ');
    preview.replaceChildren(h('div', { className: 'note stack' }, h('p', {}, h('strong', {}, `W pliku: ${names}`), `, dzieci: ${st.children.length}, wnioski: ${st.applications.length}, inne wpisy: ${st.manual.length}.`), h('ul', {}, ...whatHappens(app.store.get(), st).map((t) => h('li', {}, t))),
      h('div', { className: 'actions' }, button('Dołącz do obecnych', () => apply((x) => merge(x, st)), 'btn primary'), confirmButton('Zastąp obecne', 'Na pewno zastąpić?', () => apply(() => st)))));
  };
  /** Gotowy, zaszyfrowany plik albo null, gdy hasło jest za krótkie. */
  const make = async (): Promise<File | null> => {
    if (out.length < MIN_PASSWORD) { msg.textContent = `Hasło musi mieć co najmniej ${MIN_PASSWORD} znaków.`; return null; }
    msg.textContent = 'Szyfruję…';
    return new File([await encryptState(app.store.get(), out)], `z15-dane-${today()}.z15`, { type: 'application/json' });
  };
  const done = (text: string) => { try { localStorage.setItem(LAST_EXPORT, today()); } catch { /* pamięć zablokowana */ } msg.textContent = text; };
  const save = async () => { const f = await make(); if (f) { download(f, f.name, f.type); done('Plik zapisany.'); } };
  // Telefon przekaże plik od razu do komunikatora czy na dysk. Rozszerzenie .z15 nie wszędzie przechodzi, stąd kopia w .json.
  const share = async () => { const f = await make(); if (!f) return; try { await navigator.share({ files: [new File([f], f.name.replace(/z15$/, 'json'), { type: f.type })] }); done('Plik wysłany.'); } catch { msg.textContent = 'Nie wysłano. Możesz zapisać plik i wysłać go samodzielnie.'; } };
  const canShare = isPhone() && !!navigator.canShare?.({ files: [new File(['{}'], 'z15.json', { type: 'application/json' })] });
  const card = h('section', { className: 'card drop', 'aria-label': 'Przenoszenie danych' }, h('h2', {}, 'Zaszyfrowany plik'),
    h('p', { className: 'lead' }, 'Zaszyfrowany plik przeniesie dane na telefon, drugi komputer albo do drugiego rodzica. Przeglądarka może kiedyś wyczyścić dane, więc warto mieć kopię. Zapomnianego hasła nie da się odzyskać.'),
    h('h3', {}, 'Zapisz'), pass(`Hasło do nowego pliku (co najmniej ${MIN_PASSWORD} znaków)`, (v) => { out = v; }, 'Podaj je drugiej osobie inną drogą niż plik, np. przez telefon.'),
    h('div', { className: 'actions' }, button('Eksportuj', () => void save(), 'btn primary'), canShare && button('Wyślij plik', () => void share())),
    h('h3', {}, 'Wczytaj'), h('div', { className: 'field file' }, h('label', { htmlFor: 'import' }, 'Plik eksportu'), picker, h('label', { htmlFor: 'import', className: 'btn', 'aria-hidden': 'true' }, 'Wybierz plik'), chosen),
    pass('Hasło do pliku', (v) => { inn = v; }), h('div', { className: 'actions' }, button('Wczytaj plik', () => void importFile())), msg, preview);
  // Upuszczenie pliku poza kartą otworzyłoby go zamiast strony.
  card.addEventListener('dragover', (e) => { e.preventDefault(); card.classList.add('over'); });
  card.addEventListener('dragleave', (e) => { if (!card.contains(e.relatedTarget as Node | null)) card.classList.remove('over'); });
  card.addEventListener('drop', (e) => { e.preventDefault(); card.classList.remove('over'); const f = e.dataTransfer?.files[0]; if (f) take(f); });
  return card;
}
