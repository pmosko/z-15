import { LANG_KEY, tr } from '../../i18n';
import { samePayer } from '../../domain/ledger';
import type { State } from '../../domain/types';
import { MIN_PASSWORD, decryptState, encryptState, newPassword, type Decrypted } from '../../store/crypto';
import { decryptLink, encryptLink } from '../../store/link';
import { doubtful, isEmpty, merge, sameOwner } from '../../store/transfer';
import { isPhone, timeNow, today, type App } from '../app';
import { button, confirmButton, h, iconButton, textField } from '../dom';
import { copyIcon, dice } from '../icons';
import { download } from '../pdf';
import { setHints } from '../consent';
import { dropLink, linkFor, pendingLink } from '../linkIn';
import { MAX_QR, qrCode } from '../qr';
import { THEME_KEY, setTheme } from '../theme';

export const LAST_EXPORT = 'z15.lastExport';
export const wipeCard = (app: App) => h('section', { className: 'card' }, h('h2', {}, tr('Usuń dane')), h('p', { className: 'lead' }, tr('Usuwa z tej przeglądarki wszystkie dane, wnioski i dni opieki. Tego nie da się cofnąć.')),
  confirmButton(tr('Usuń wszystko'), tr('Tak, usuń wszystko'), () => {
    app.store.clear();
    try { localStorage.removeItem(LAST_EXPORT); localStorage.removeItem(THEME_KEY); localStorage.removeItem(LANG_KEY); } catch { /* pamięć zablokowana */ }
    setTheme('system'); setHints(true); dropLink(); app.forget(); app.refresh(); app.notify(tr('Dane usunięte.'));
  }));

const fullName = (p: { firstName: string; lastName: string }) => `${p.firstName} ${p.lastName}`.trim() || tr('osoba bez imienia');
/** Co się stanie po dołączeniu: to samo liczymy, zanim cokolwiek zapiszemy. */
function whatHappens(mine: State, file: State): string[] {
  const next = merge(mine, file), records = (s: State) => s.applications.length + (s.profiles ?? []).reduce((n, p) => n + p.applications.length, 0), out: string[] = [];
  if (isEmpty(mine)) return [tr('Ta przeglądarka jest pusta, więc wczytamy wszystko.')];
  if (!sameOwner(mine, file)) out.push(tr`To dane innej osoby. Dołączymy je jako profil: ${fullName(file.applicant)}. Twoje zostają bez zmian.`);
  else out.push(tr('To Twoje dane. Obecne imię, adres i konto zostają, a z pliku dodamy to, czego tu nie ma.'));
  const more = records(next) - records(mine), kids = next.children.length - mine.children.length, days = next.manual.length - mine.manual.length;
  out.push(tr`Nowe wnioski: ${more}. Nowe osoby pod opieką: ${kids}. Nowe wpisy dni: ${days}.`);
  if (doubtful(next).length > doubtful(mine).length) out.push(tr('Część dni jest wpisana samą liczbą, a te osoby mają też wnioski z tego roku. Sprawdź w Dniach opieki, czy nie liczą się podwójnie.'));
  const lost = file.payer.name.trim();
  if (sameOwner(mine, file) && lost && ![next.payer, ...(next.otherPayers ?? [])].some((p) => samePayer(p, file.payer))) out.push(tr`Pracodawcy z pliku (${lost}) nie dołączymy, bo masz tu innego. Jeśli nadal tam pracujesz, dodaj go w dziale Pracodawca.`);
  return out;
}
const passwordField = (label: string, commit: (v: string) => void, hint?: string, tools?: HTMLElement[]) => textField(label, '', commit, { type: 'password', autocomplete: 'new-password', hint, tools });
/** Wspólne dla pliku i linku: odszyfrowanie, zapowiedź zmian i dopiero potem zapis. */
function incoming(app: App, read: (password: string) => Promise<Decrypted>, wrong: Record<'password' | 'corrupt', string>, loaded: () => void) {
  const msg = h('p', { role: 'status', className: 'status' }), preview = h('div', { className: 'stack' });
  const clear = () => { preview.replaceChildren(); msg.textContent = ''; };
  const load = async (password: string) => {
    preview.replaceChildren(); msg.textContent = tr('Odszyfrowywanie…');
    const r = await read(password);
    if (!r.ok) { msg.textContent = r.reason === 'newer' ? tr('Wczytywane dane są z nowszej wersji strony. Odśwież ją i spróbuj ponownie. Twoje obecne dane są bez zmian.') : wrong[r.reason]; return; }
    const st = r.state, apply = (fn: (x: State) => State, fresh: boolean) => {
      if (!app.save(fn)) return;
      // Dołączenie niczego nie zabiera, więc zaczęty wniosek może czekać dalej.
      if (fresh) app.forget();
      loaded(); app.refresh(); app.notify(tr('Dane wczytane.'));
    };
    msg.textContent = '';
    const names = [st.applicant, ...(st.profiles ?? []).map((p) => st.parents.find((x) => x.id === p.id)).filter((p) => p !== undefined)].map(fullName).join(', ');
    preview.replaceChildren(h('div', { className: 'note stack' }, h('p', {}, h('strong', {}, tr`Osoby: ${names}`), tr`, pod opieką: ${st.children.length}, wnioski: ${st.applications.length}, inne wpisy: ${st.manual.length}.`), h('ul', {}, ...whatHappens(app.store.get(), st).map((t) => h('li', {}, t))),
      h('div', { className: 'actions' }, button(tr('Dołącz do obecnych'), () => apply((x) => merge(x, st), isEmpty(app.store.get())), 'btn primary'), confirmButton(tr('Zastąp obecne'), tr('Na pewno zastąpić?'), () => apply(() => st, true)))));
  };
  return { msg, preview, clear, load };
}
/** Karta z danymi, które przyszły w adresie strony. */
export function linkCard(app: App): HTMLElement | null {
  const code = pendingLink();
  if (!code) return null;
  let pass = '';
  const into = incoming(app, (p) => decryptLink(code, p), { password: tr('Złe hasło albo niepełny link. Twoje dane są bez zmian.'), corrupt: tr('Ten link jest niepełny albo zmieniony. Twoje dane są bez zmian.') }, dropLink);
  return h('section', { className: 'card', 'aria-label': tr('Dane z linku') }, h('h2', {}, tr('Dane z linku')), h('p', { className: 'lead' }, tr('W linku są zaszyfrowane dane do wniosków. Wpisz hasło ustawione przy tworzeniu linku. Zanim cokolwiek się zmieni, zobaczysz, co zostanie dodane.')),
    passwordField(tr('Hasło do linku'), (v) => { pass = v; }), h('div', { className: 'actions' }, button(tr('Wczytaj dane'), () => void into.load(pass), 'btn primary'), button(tr('Odrzuć'), () => { dropLink(); app.refresh(); }, 'btn quiet')), into.msg, into.preview);
}
export function transferCard(app: App): HTMLElement {
  let out = '', inn = '', file: File | null = null;
  const chosen = h('small', {}, tr('nie wybrano')), picker = h('input', { id: 'import', className: 'sr', type: 'file', accept: '.z15,application/json', onchange: () => take(picker.files?.[0] ?? null) });
  const into = incoming(app, async (p) => decryptState(await file!.text(), p), { password: tr('Złe hasło albo zmieniony plik. Twoje dane są bez zmian.'), corrupt: tr('To nie jest poprawny plik z kopią. Twoje dane są bez zmian.') }, () => { /* plik zostaje u użytkownika */ });
  const take = (f: File | null) => { file = f; chosen.textContent = f?.name ?? tr('nie wybrano'); into.clear(); };
  const importFile = () => { into.clear(); if (file) void into.load(inn); else into.msg.textContent = tr('Wybierz plik z kopią.'); };

  const msg = h('p', { role: 'status', className: 'status' }), shown = h('div', { className: 'stack' });
  // Kod powstał ze starym hasłem, więc po zmianie hasła znika.
  const copy = iconButton(tr('Kopiuj hasło'), copyIcon(), () => copyPassword()); copy.disabled = true;
  const secret = passwordField(tr`Hasło do nowego pliku lub linku (co najmniej ${MIN_PASSWORD} znaków)`, (v) => { out = v; copy.disabled = !v; shown.replaceChildren(); }, tr('Przekaż hasło drugiej osobie inną drogą niż plik lub link, np. przez telefon.'), [iconButton(tr('Wygeneruj hasło'), dice(), () => generate()), copy]);
  const copied = async (text: string, ok: string, field: HTMLInputElement) => {
    try { await navigator.clipboard.writeText(text); msg.textContent = ok; } catch { field.focus(); field.select(); msg.textContent = tr('Przeglądarka nie pozwala kopiować. Tekst jest zaznaczony, skopiuj go samodzielnie.'); }
  };
  const input = secret.querySelector('input')!, show = () => { if (input.type === 'password') secret.querySelector<HTMLButtonElement>('.show-pass')!.click(); };
  const generate = () => { input.value = newPassword(); input.dispatchEvent(new Event('input', { bubbles: true })); show(); msg.textContent = tr('Hasło gotowe. Skopiuj je lub zapisz, bo nie da się go odzyskać.'); };
  const copyPassword = () => { show(); void copied(out, tr('Hasło skopiowane.'), input); };
  const long = () => { if (out.length >= MIN_PASSWORD) return true; msg.textContent = tr`Hasło musi mieć co najmniej ${MIN_PASSWORD} znaków.`; return false; };
  /** Gotowy, zaszyfrowany plik albo null, gdy hasło jest za krótkie. */
  const make = async (): Promise<File | null> => {
    if (!long()) return null;
    msg.textContent = tr('Szyfrowanie…');
    return new File([await encryptState(app.store.get(), out)], `z15-dane-${today()}-${timeNow()}.z15`, { type: 'application/json' });
  };
  const done = (text: string) => { try { localStorage.setItem(LAST_EXPORT, today()); } catch { /* pamięć zablokowana */ } msg.textContent = text; };
  const save = async () => { const f = await make(); if (f) { download(f, f.name, f.type); done(tr('Plik zapisany.')); } };
  // Telefon przekaże plik od razu do komunikatora czy na dysk. Rozszerzenie .z15 nie wszędzie przechodzi, stąd kopia w .json.
  const share = async () => { const f = await make(); if (!f) return; try { await navigator.share({ files: [new File([f], f.name.replace(/z15$/, 'json'), { type: f.type })] }); done(tr('Plik wysłany.')); } catch { msg.textContent = tr('Nie wysłano. Możesz zapisać plik i wysłać go samodzielnie.'); } };
  const makeLink = async () => {
    if (!long()) return;
    msg.textContent = tr('Szyfrowanie…');
    const pass = out, url = linkFor(await encryptLink(app.store.get(), pass)), code = url.length > MAX_QR ? null : await qrCode(url, tr('Kod QR z zaszyfrowanymi danymi'));
    if (pass !== out) return;
    const field = textField(tr('Link do danych'), url, () => { /* tylko do odczytu */ }), text = field.querySelector('input')!; text.readOnly = true; field.querySelector('.clear')?.remove();
    const send = () => { void navigator.share({ url }).then(() => { msg.textContent = tr('Link wysłany.'); }, () => { msg.textContent = tr('Nie wysłano. Możesz skopiować link i wysłać go samodzielnie.'); }); };
    msg.textContent = '';
    shown.replaceChildren(h('div', { className: 'note stack', role: 'group', 'aria-label': tr('Link i kod QR') },
      code ? h('p', {}, tr('Zeskanuj kod aparatem telefonu i na telefonie wpisz hasło. Hasła nie ma ani w kodzie, ani w linku.')) : h('p', {}, tr('Danych jest za dużo na kod QR. Wyślij link albo plik. W linku nie ma hasła.')), code, field,
      h('div', { className: 'actions' }, button(tr('Kopiuj link'), () => void copied(url, tr('Link skopiowany.'), text)), isPhone() && !!navigator.share && button(tr('Wyślij link'), send)),
      h('small', {}, tr('Link zawiera dane z chwili utworzenia. Późniejszych zmian w nim nie będzie.'))));
  };
  const canShare = isPhone() && !!navigator.canShare?.({ files: [new File(['{}'], 'z15.json', { type: 'application/json' })] });
  const card = h('section', { className: 'card drop', 'aria-label': tr('Przenoszenie danych') }, h('h2', {}, tr('Zaszyfrowana kopia')),
    h('p', { className: 'lead' }, tr('Zaszyfrowany plik, link albo kod QR przeniesie dane na telefon, drugi komputer albo do drugiego rodzica. Przeglądarka może kiedyś wyczyścić dane, więc warto mieć też kopię w pliku. Zapomnianego hasła nie da się odzyskać.')),
    h('h3', {}, tr('Zapisz')), secret,
    h('div', { className: 'actions' }, button(tr('Zapisz plik'), () => void save(), 'btn primary'), canShare && button(tr('Wyślij plik'), () => void share()), button(tr('Pokaż link i kod QR'), () => void makeLink())), msg, shown,
    h('h3', {}, tr('Wczytaj')), h('div', { className: 'field file' }, h('label', { htmlFor: 'import' }, tr('Plik z kopią')), picker, h('label', { htmlFor: 'import', className: 'btn', 'aria-hidden': 'true' }, tr('Wybierz plik')), chosen),
    passwordField(tr('Hasło do pliku'), (v) => { inn = v; }), h('div', { className: 'actions' }, button(tr('Wczytaj plik'), importFile)), into.msg, into.preview, h('small', {}, tr('Masz link albo kod QR? Wystarczy go otworzyć w tej przeglądarce.')));
  // Upuszczenie pliku poza kartą otworzyłoby go zamiast strony.
  card.addEventListener('dragover', (e) => { e.preventDefault(); card.classList.add('over'); });
  card.addEventListener('dragleave', (e) => { if (!card.contains(e.relatedTarget as Node | null)) card.classList.remove('over'); });
  card.addEventListener('drop', (e) => { e.preventDefault(); card.classList.remove('over'); const f = e.dataTransfer?.files[0]; if (f) take(f); });
  return card;
}
