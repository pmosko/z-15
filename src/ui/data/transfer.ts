import type { State } from '../../domain/types';
import { MIN_PASSWORD, decryptState, encryptState } from '../../store/crypto';
import { merge } from '../../store/transfer';
import { today, type App } from '../app';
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

export function transferCard(app: App): HTMLElement {
  let out = '', inn = '';
  const chosen = h('small', {}, 'nie wybrano'), picker = h('input', { id: 'import', className: 'sr', type: 'file', accept: '.z15,application/json', onchange: () => { chosen.textContent = picker.files?.[0]?.name ?? 'nie wybrano'; } });
  const msg = h('p', { role: 'status', className: 'status' }), preview = h('div');
  const pass = (label: string, commit: (v: string) => void) => textField(label, '', commit, { type: 'password', autocomplete: 'new-password' });
  const importFile = async () => {
    preview.replaceChildren();
    const file = picker.files?.[0];
    if (!file) { msg.textContent = 'Wybierz plik eksportu.'; return; }
    msg.textContent = 'Odszyfrowuję…';
    const r = await decryptState(await file.text(), inn);
    if (!r.ok) { msg.textContent = { password: 'Złe hasło albo zmieniony plik. Twoje dane są bez zmian.', corrupt: 'To nie jest poprawny plik eksportu. Twoje dane są bez zmian.', newer: 'Plik pochodzi z nowszej wersji aplikacji. Odśwież stronę i spróbuj ponownie. Twoje dane są bez zmian.' }[r.reason]; return; }
    const st = r.state, apply = (fn: (x: State) => State) => { if (app.save(fn)) { app.setSession(null); app.refresh(); app.notify('Dane wczytane.'); } };
    msg.textContent = '';
    preview.replaceChildren(h('p', {}, `W pliku: ${st.applicant.firstName} ${st.applicant.lastName}, dzieci: ${st.children.length}, wnioski: ${st.applications.length}, inne wpisy: ${st.manual.length}.`),
      button('Dołącz do obecnych', () => apply((x) => merge(x, st))), confirmButton('Zastąp obecne', 'Na pewno zastąpić?', () => apply(() => st)));
  };
  return h('section', { className: 'card', 'aria-label': 'Przenoszenie danych' }, h('h2', {}, 'Zaszyfrowany plik'),
    h('p', { className: 'lead' }, 'Zaszyfrowany plik przeniesie dane na telefon lub drugi komputer. Przeglądarka może kiedyś wyczyścić dane, więc warto mieć kopię. Zapomnianego hasła nie da się odzyskać.'),
    h('div', { className: 'grid' }, pass(`Hasło do nowego pliku (co najmniej ${MIN_PASSWORD} znaków)`, (v) => { out = v; }),
      h('div', { className: 'field end' }, button('Eksportuj', () => void (async () => {
        if (out.length < MIN_PASSWORD) { msg.textContent = `Hasło musi mieć co najmniej ${MIN_PASSWORD} znaków.`; return; }
        msg.textContent = 'Szyfruję…';
        download(await encryptState(app.store.get(), out), `z15-dane-${today()}.z15`, 'application/json');
        try { localStorage.setItem(LAST_EXPORT, today()); } catch { /* pamięć zablokowana */ }
        msg.textContent = 'Plik zapisany.';
      })()))),
    h('div', { className: 'grid' }, h('div', { className: 'field file' }, h('label', { htmlFor: 'import' }, 'Plik eksportu'), picker, h('label', { htmlFor: 'import', className: 'btn', 'aria-hidden': 'true' }, 'Wybierz plik'), chosen),
      pass('Hasło do pliku', (v) => { inn = v; }), h('div', { className: 'field end' }, button('Wczytaj plik', () => void importFile()))), msg, preview);
}
