import { daysBetween, formatPl } from './domain/dates';
import { openStore } from './store/store';
import { ZUS_PAGE, ready, today, type App, type Tab } from './ui/app';
import { LAST_EXPORT, renderData } from './ui/data';
import { button, h } from './ui/dom';
import { renderHistory } from './ui/history';
import { renderNew } from './ui/newApplication';
import { download } from './ui/pdf';

const storage = (() => { try { return window.localStorage; } catch { return null; } })();
const store = openStore(storage);
const toast = h('div', { className: 'toast', role: 'status' }), main = h('main');
let tab: Tab = ready(store.get()) ? 'new' : 'data', toastTimer = 0;
const TABS: [Tab, string][] = [['new', 'Nowy wniosek'], ['history', 'Historia'], ['data', 'Dane']];
const tabs = TABS.map(([t, label]) => h('button', { type: 'button', onclick: () => app.go(t) }, label));

const app: App = {
  store, session: null,
  go(t) {
    // Po powrocie z innego ekranu zaczynamy nowy wniosek, żeby nie nadpisać gotowego.
    if (tab === 'new' && t !== 'new' && app.session?.recordId) app.session = null;
    tab = t; app.refresh(); window.scrollTo(0, 0); },
  refresh() {
    tabs.forEach((b, i) => (TABS[i]![0] === tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
    main.replaceChildren();
    if (tab === 'new') renderNew(main, app); else if (tab === 'history') renderHistory(main, app); else renderData(main, app);
    backup(); trouble();
  },
  notify(text) { toast.textContent = text; toast.classList.add('on'); clearTimeout(toastTimer); toastTimer = window.setTimeout(() => toast.classList.remove('on'), 7000); },
  save(fn) {
    const r = store.update(fn);
    if (r === 'conflict') { app.refresh(); app.notify('Dane zmieniły się w innej karcie. Wczytałem je, powtórz ostatnią zmianę.'); return false; }
    if (r === 'memory-only') app.notify('Przeglądarka nie pozwala zapisać danych. PDF utworzysz, ale po zamknięciu strony dane znikną. Zrób eksport.');
    return true;
  },
};
const reminder = h('p', { className: 'note', hidden: true });
function backup() {
  let last: string | null = null;
  try { last = localStorage.getItem(LAST_EXPORT); } catch { /* pamięć zablokowana */ }
  const due = store.get().applications.length > 0 && (!last || daysBetween(last, today()) > 30);
  reminder.hidden = !due || tab === 'data';
  reminder.replaceChildren(last ? 'Ostatnia kopia danych ma ponad 30 dni. ' : 'Nie masz jeszcze kopii danych. ', button('Zrób kopię', () => app.go('data'), 'btn quiet'));
}

const alarm = h('p', { className: 'note', role: 'alert', hidden: true });
function trouble() {
  const p = store.problem();
  alarm.hidden = !p;
  if (p) alarm.replaceChildren(p.kind === 'newer' ? 'Dane w tej przeglądarce są z nowszej wersji aplikacji. Odśwież stronę. Do tego czasu nic nie zapisuję, żeby ich nie zepsuć. ' : 'Nie udało się odczytać zapisanych danych. Pobierz ich kopię, zanim wpiszesz nowe. ',
    button('Pobierz kopię', () => download(p.raw, 'z15-kopia-nieczytelnych-danych.txt', 'text/plain'), 'btn quiet'));
}

const form = h('span', {}, 'Druk Z-15');
document.getElementById('app')!.append(
  h('header', {}, h('div', {}, h('h1', {}, 'Z-15 w minutę'), h('p', {}, 'Wniosek o zasiłek opiekuńczy na dziecko')), h('nav', { 'aria-label': 'Główna' }, ...tabs)),
  alarm, main, reminder,
  h('footer', {}, h('p', {}, form, ' · ', h('a', { href: ZUS_PAGE, target: '_blank', rel: 'noopener noreferrer' }, 'strona druku w ZUS')),
    h('p', {}, 'Nieoficjalne narzędzie, niezwiązane z ZUS. Nic nie wysyła: dane zostają w Twojej przeglądarce. Ostrzeżenia pomagają, ale nie są poradą prawną.')),
  toast);
app.refresh();
addEventListener('storage', (e) => { if (e.key === 'z15.rev' || e.key === null) { store.reload(); app.refresh(); } });
fetch('./szablon.json').then((r) => r.json()).then((t: { form: string; lastCheckedAt: string }) => { form.textContent = `Druk Z-15 nr ${t.form}, sprawdzony ${formatPl(t.lastCheckedAt)}`; }).catch(() => { /* bez tej informacji strona działa */ });
if ('serviceWorker' in navigator && import.meta.env.PROD) navigator.serviceWorker.register('./sw.js').catch(() => { /* bez trybu offline */ });
