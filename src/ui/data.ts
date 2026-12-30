import type { Child, Identity, Person, State } from '../domain/types';
import { MIN_PASSWORD, decryptState, encryptState } from '../store/crypto';
import { merge } from '../store/transfer';
import { newId, today, type App } from './app';
import { button, choice, confirmButton, h, selectField, textField } from './dom';
import { download } from './pdf';

export const LAST_EXPORT = 'z15.lastExport';
type Edit<T> = (o: Partial<T>) => void;
const blankIdentity = (): Identity => ({ pesel: '', birthDate: '', document: '' });

function identityFields(i: Identity, edit: (i: Identity) => void): HTMLElement[] {
  let now = i;
  const put = (o: Partial<Identity>) => { now = { ...now, ...o }; edit(now); };
  return [textField('PESEL', i.pesel, (v) => put({ pesel: v.replace(/\D/g, '') }), { inputMode: 'numeric' }),
    h('details', { className: 'more wide', open: !!(i.birthDate || i.document) }, h('summary', {}, 'Nie ma numeru PESEL'), h('div', { className: 'grid' },
      textField('Data urodzenia', i.birthDate, (v) => put({ birthDate: v }), { type: 'date' }), textField('Rodzaj, seria i numer dokumentu', i.document, (v) => put({ document: v }))))];
}
const personFields = (p: Person, edit: Edit<Person>) => [
  textField('Imię', p.firstName, (v) => edit({ firstName: v })), textField('Nazwisko', p.lastName, (v) => edit({ lastName: v })), ...identityFields(p.identity, (identity) => edit({ identity }))];

export function renderData(root: HTMLElement, app: App) {
  const s = app.store.get(), a = s.applicant;
  const own = (id: string) => s.manual.filter((m) => m.who === 'parent' && m.personId === id).length;
  const editMe: Edit<State['applicant']> = (o) => app.save((x) => ({ ...x, applicant: { ...x.applicant, ...o } }));
  const editAddress: Edit<State['applicant']['address']> = (o) => app.save((x) => ({ ...x, applicant: { ...x.applicant, address: { ...x.applicant.address, ...o } } }));
  const editPayer: Edit<State['payer']> = (o) => app.save((x) => ({ ...x, payer: { ...x.payer, ...o } }));
  const editChild = (id: string): Edit<Child> => (o) => app.save((x) => ({ ...x, children: x.children.map((c) => (c.id === id ? { ...c, ...o } : c)) }));
  const editParent = (id: string): Edit<Person> => (o) => app.save((x) => ({ ...x, parents: x.parents.map((p) => (p.id === id ? { ...p, ...o } : p)) }));

  root.append(
    h('p', { className: 'note' }, 'Dane zapisują się same, tylko w tej przeglądarce, i nie są w niej szyfrowane. Na wspólnym komputerze użyj osobnego profilu albo usuń dane po pracy.'),
    h('section', { className: 'card', 'aria-label': 'Ty' }, h('h2', {}, 'Ty'), h('div', { className: 'grid' }, ...personFields(a, editMe),
      textField('Ulica', a.address.street, (v) => editAddress({ street: v })), textField('Numer domu', a.address.house, (v) => editAddress({ house: v })), textField('Numer lokalu', a.address.flat, (v) => editAddress({ flat: v })),
      textField('Kod pocztowy', a.address.postcode, (v) => editAddress({ postcode: v })), textField('Miejscowość', a.address.city, (v) => editAddress({ city: v })), textField('Państwo', a.address.country, (v) => editAddress({ country: v }), { hint: 'Tylko gdy inne niż Polska' }),
      textField('Telefon', a.phone, (v) => editMe({ phone: v }), { hint: 'Dobrowolny' }), textField('Numer konta', a.account, (v) => editMe({ account: v }), { inputMode: 'numeric', hint: 'Bez konta zasiłek z ZUS przychodzi przekazem', wide: true }))),
    h('section', { className: 'card', 'aria-label': 'Płatnik składek' }, h('h2', {}, 'Płatnik składek'), h('p', { className: 'lead' }, 'Zwykle Twój pracodawca.'), h('div', { className: 'grid' },
      textField('Nazwa płatnika', s.payer.name, (v) => editPayer({ name: v }), { wide: true }), textField('NIP', s.payer.nip, (v) => editPayer({ nip: v.replace(/\D/g, '') }), { inputMode: 'numeric' }),
      h('details', { className: 'more wide', open: !s.payer.nip && !!(s.payer.regon || s.payer.pesel || s.payer.document) }, h('summary', {}, 'Płatnik nie ma NIP-u'), h('div', { className: 'grid' },
        textField('REGON', s.payer.regon, (v) => editPayer({ regon: v.replace(/\D/g, '') }), { inputMode: 'numeric' }), textField('PESEL płatnika', s.payer.pesel, (v) => editPayer({ pesel: v.replace(/\D/g, '') }), { inputMode: 'numeric' }), textField('Dokument płatnika', s.payer.document, (v) => editPayer({ document: v }))))) ),
    h('section', { className: 'card', 'aria-label': 'Drugi rodzic' }, h('h2', {}, 'Drugi rodzic'), h('p', { className: 'lead' }, 'Druk pyta o drugiego rodzica dziecka, także gdy nie mieszkacie razem.'),
      ...s.parents.map((p) => h('div', { className: 'person' }, h('div', { className: 'grid' }, ...personFields(p, editParent(p.id))),
        confirmButton('Usuń osobę', own(p.id) ? `Usunąć razem z wpisami dni: ${own(p.id)}?` : 'Na pewno usunąć?', () => { app.save((x) => ({ ...x, manual: x.manual.filter((m) => m.who !== 'parent' || m.personId !== p.id), parents: x.parents.filter((q) => q.id !== p.id), children: x.children.map((c) => (c.otherParentId === p.id ? { ...c, otherParentId: null } : c)), applicant: x.applicant.spouseId === p.id ? { ...x.applicant, marital: null, spouseId: null } : x.applicant })); app.refresh(); }))),
      button(s.parents.length ? '+ Inny drugi rodzic' : '+ Dodaj drugiego rodzica', () => {
        const id = newId();
        app.save((x) => ({ ...x, parents: [...x.parents, { id, firstName: '', lastName: '', identity: blankIdentity() }], children: x.children.map((c) => (c.otherParentId === null && !c.otherParentUnknown ? { ...c, otherParentId: id } : c)) }));
        app.refresh();
      })),
    maritalCard(app),
    h('section', { className: 'card', 'aria-label': 'Dzieci' }, h('h2', {}, 'Dzieci'), ...s.children.map((c) => {
      const edit = editChild(c.id);
      const parent = c.otherParentUnknown ? 'unknown' : (c.otherParentId ?? '');
      return h('div', { className: 'person', 'data-child': c.id }, h('div', { className: 'grid' }, ...personFields(c, edit),
        textField('Stopień pokrewieństwa', c.relationship, (v) => edit({ relationship: v }), { list: ['syn', 'córka', 'pasierb', 'pasierbica'], hint: 'Np. syn, córka' }),
        selectField('Drugi rodzic dziecka', parent, [['', 'nie wybrano'], ...s.parents.map((p) => [p.id, p.firstName || 'osoba bez imienia'] as [string, string]), ['unknown', 'nieznany']], (v) => edit({ otherParentUnknown: v === 'unknown', otherParentId: v === 'unknown' || v === '' ? null : v })),
        h('label', { className: 'option wide' }, h('input', { type: 'checkbox', checked: c.sharedHousehold, onchange: (e: Event) => edit({ sharedHousehold: (e.target as HTMLInputElement).checked }) }), h('span', {}, 'Mieszka ze mną we wspólnym gospodarstwie'))),
        confirmButton('Usuń dziecko', 'Na pewno usunąć?', () => { app.save((x) => ({ ...x, children: x.children.filter((q) => q.id !== c.id) })); app.refresh(); }));
    }), button('+ Dodaj dziecko', () => {
      app.save((x) => ({ ...x, children: [...x.children, { id: newId(), firstName: '', lastName: x.applicant.lastName, identity: blankIdentity(), relationship: '', sharedHousehold: true, otherParentId: x.parents.length === 1 ? x.parents[0]!.id : null, otherParentUnknown: false, lastDisabilityAnswer: null }] }));
      app.refresh();
    })),
    transferCard(app),
    h('section', { className: 'card' }, h('h2', {}, 'Usuń dane'), h('p', { className: 'lead' }, 'Usuwa z tej przeglądarki wszystkie dane i historię. Tego nie da się cofnąć.'),
      confirmButton('Usuń wszystko', 'Tak, usuń wszystko', () => { app.store.clear(); try { localStorage.removeItem(LAST_EXPORT); } catch { /* pamięć zablokowana */ } app.session = null; app.refresh(); app.notify('Dane usunięte.'); })));
}

function maritalCard(app: App): HTMLElement {
  const s = app.store.get(), a = s.applicant;
  const value = a.marital === null ? null : a.marital === 'single' ? 'single' : a.spouseId ?? 'else';
  return h('section', { className: 'card', 'aria-label': 'Małżonek' }, h('h2', {}, 'Małżonek'),
    choice('Czy masz małżonka?', [['single', 'Nie mam małżonka'], ...s.parents.map((p) => [p.id, `Tak: ${p.firstName || 'drugi rodzic'}`] as [string, string]), ['else', 'Tak, ktoś inny niż rodzic dziecka']], value,
      (v) => app.save((x) => ({ ...x, applicant: { ...x.applicant, marital: v === 'single' ? 'single' : 'married', spouseId: v === 'single' || v === 'else' ? null : v } }))).el);
}

function transferCard(app: App): HTMLElement {
  let out = '', inn = '';
  const picker = h('input', { id: 'import', type: 'file', accept: '.z15,application/json' });
  const msg = h('p', { role: 'status', className: 'status' }), preview = h('div');
  const pass = (label: string, commit: (v: string) => void) => textField(label, '', commit, { type: 'password', autocomplete: 'new-password' });
  const importFile = async () => {
    preview.replaceChildren();
    const file = picker.files?.[0];
    if (!file) { msg.textContent = 'Wybierz plik eksportu.'; return; }
    msg.textContent = 'Odszyfrowuję…';
    const r = await decryptState(await file.text(), inn);
    if (!r.ok) { msg.textContent = { password: 'Złe hasło albo zmieniony plik. Twoje dane są bez zmian.', corrupt: 'To nie jest poprawny plik eksportu. Twoje dane są bez zmian.', newer: 'Plik pochodzi z nowszej wersji aplikacji. Odśwież stronę i spróbuj ponownie. Twoje dane są bez zmian.' }[r.reason]; return; }
    const st = r.state, apply = (fn: (x: State) => State) => { if (app.save(fn)) { app.session = null; app.refresh(); app.notify('Dane wczytane.'); } };
    msg.textContent = '';
    preview.replaceChildren(h('p', {}, `W pliku: ${st.applicant.firstName} ${st.applicant.lastName}, dzieci: ${st.children.length}, wnioski: ${st.applications.length}, inne wpisy: ${st.manual.length}.`),
      button('Dołącz do obecnych', () => apply((x) => merge(x, st))), confirmButton('Zastąp obecne', 'Na pewno zastąpić?', () => apply(() => st)));
  };
  return h('section', { className: 'card', 'aria-label': 'Przenoszenie danych' }, h('h2', {}, 'Kopia i przenoszenie'),
    h('p', { className: 'lead' }, 'Zaszyfrowany plik przeniesie dane na telefon lub drugi komputer. Przeglądarka może kiedyś wyczyścić dane, więc warto mieć kopię. Zapomnianego hasła nie da się odzyskać.'),
    h('div', { className: 'grid' }, pass(`Hasło do nowego pliku (co najmniej ${MIN_PASSWORD} znaków)`, (v) => { out = v; }),
      h('div', { className: 'field end' }, button('Eksportuj', () => void (async () => {
        if (out.length < MIN_PASSWORD) { msg.textContent = `Hasło musi mieć co najmniej ${MIN_PASSWORD} znaków.`; return; }
        msg.textContent = 'Szyfruję…';
        download(await encryptState(app.store.get(), out), `z15-dane-${today()}.z15`, 'application/json');
        try { localStorage.setItem(LAST_EXPORT, today()); } catch { /* pamięć zablokowana */ }
        msg.textContent = 'Plik zapisany.';
      })()))),
    h('div', { className: 'grid' }, h('div', { className: 'field' }, h('label', { htmlFor: 'import' }, 'Plik eksportu'), picker),
      pass('Hasło do pliku', (v) => { inn = v; }), h('div', { className: 'field end' }, button('Wczytaj plik', () => void importFile()))), msg, preview);
}
