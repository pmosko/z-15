import { language, tr } from './i18n';
import { daysBetween, formatPl } from './domain/dates';
import { openStore } from './store/store';
import { ZUS_PAGE, today, type App } from './ui/app';
import { renderCare } from './ui/care';
import { LAST_EXPORT } from './ui/data/transfer';
import { SECTION_NAMES, renderData } from './ui/data/index';
import { ask, closeDialogs, dialogOpen } from './ui/dialog';
import { button, h, link, outside } from './ui/dom';
import { renderForm } from './ui/form';
import { renderHelp } from './ui/help';
import { renderHome } from './ui/home';
import { download } from './ui/pdf';
import { hashOf, parseRoute, type Route } from './ui/router';
import { STEPS, belongs, freshDate, loadSession, ready, saveSession, settle, sync, touch, unfinished, type Session } from './ui/session';
import { languageSelect } from './ui/language';
import { renderSettings } from './ui/settings';
import { renderSign } from './ui/sign';
import { VERSION, commitUrl } from './ui/version';
import { renderStart } from './ui/start';
import { ensureSession, renderStep } from './ui/steps';
import { gear, themeSwitch } from './ui/themeSwitch';

const reach = (get: () => Storage) => { try { return get(); } catch { return null; } };
const storage = reach(() => window.localStorage), tabStorage = reach(() => window.sessionStorage);
const store = openStore(storage), listeners = new Set<() => void>();
const toast = h('div', { className: 'toast', role: 'status' }), main = h('main', { id: 'tresc', tabIndex: -1 });
let route: Route = parseRoute(location.hash), toastTimer = 0;
/** Jedyne miejsce zapisu sesji: zawsze zgodna z bieżącymi danymi. */
const keep = (s: Session | null) => { app.session = s && belongs(store.get(), s) ? sync(store.get(), s) : null; saveSession(tabStorage, app.session); };
const emit = () => [...listeners].forEach((f) => f());

const MENU: [string, Route, Route['page'][]][] = [[tr('Start'), { page: 'home' }, ['home', 'step', 'sign']], [tr('Dni opieki'), { page: 'care' }, ['care']], [tr('Dane'), { page: 'data', section: 'ty' }, ['data']], [tr('Jak to działa'), { page: 'help' }, ['help']], [tr('Ustawienia'), { page: 'settings' }, ['settings']]];
const menu = MENU.map(([label, r]) => link(label, hashOf(r)));
// Na telefonie pięć napisów nie mieści się w jednej linii, więc ustawienia mają tam samą ikonę.
menu.at(-1)!.replaceChildren(h('span', {}, tr('Ustawienia')), gear()); menu.at(-1)!.setAttribute('aria-label', 'Ustawienia'); menu.at(-1)!.className = 'gear';
const theme = themeSwitch(() => { if (route.page === 'settings') app.refresh(); });

const LEAVE = [tr('Porzucić niedokończony wniosek?'), tr('Dni i odpowiedzi z niego znikną. Twoje dane i utworzone wnioski zostaną.')] as const;
const KEEP: [string, boolean][] = [[tr('Wróć do niedokończonego'), false], [tr('Porzuć i zacznij nowy'), true]];
const app: App = {
  store, session: loadSession(tabStorage),
  go(r) { const to = hashOf(r); if (location.hash === to) render(true); else location.hash = to; },
  refresh() { render(false); },
  notify(text) { toast.textContent = text; toast.classList.add('on'); clearTimeout(toastTimer); toastTimer = window.setTimeout(() => toast.classList.remove('on'), 7000); },
  save(fn) {
    const r = store.update(fn);
    if (r === 'conflict') { const foreign = !!app.session && !belongs(store.get(), app.session); app.refresh(); if (!foreign) app.notify(tr('Dane zmieniły się w innej karcie. Wczytałem je, powtórz ostatnią zmianę.')); return false; }
    if (r === 'memory-only') app.notify(tr('Przeglądarka nie pozwala zapisać danych. PDF utworzysz, ale po zamknięciu strony dane znikną. Zrób eksport.'));
    if (app.session) keep(app.session);
    emit();
    return true;
  },
  setDraft(o) { app.setSession(touch(app.session!, o)); },
  setSession(s) { keep(s); if (s) emit(); },
  settle() {
    if (!app.session) return false;
    const { session, split } = settle(store.get(), app.session, today());
    keep(session);
    if (split) app.notify(tr('To zupełnie inne dni niż w pobranym PDF, więc to nowy wniosek. Poprzedni zostaje bez zmian. Sprawdź odpowiedzi.'));
    return split;
  },
  async abandon() {
    return !unfinished(app.session) || ask(...LEAVE, KEEP);
  },
  restart() {
    const s = store.get(), wipe = app.session?.path === 'first' && !s.applications.length && !s.manual.length && (s.children.length > 0 || s.parents.length > 0 || s.applicant.firstName + s.applicant.lastName !== '');
    void (unfinished(app.session) ? ask<boolean | 'all'>(...LEAVE, wipe ? [...KEEP, [tr('Wyczyść też wpisane dane'), 'all']] : KEEP) : Promise.resolve(true)).then((r) => {
      if (!r) return;
      if (r === 'all') store.clear();
      app.setSession(null); app.go({ page: 'home' });
    });
  },
  begin(s, r) { void app.abandon().then((yes) => { if (yes) { listeners.clear(); app.setSession(s); app.go(r); } else if (yes === false) app.go({ page: 'step', step: app.session!.step }); }); },
  live(fn) { listeners.add(fn); return () => listeners.delete(fn); },
};

function title(r: Route): string {
  if (r.page === 'data') return SECTION_NAMES[r.section];
  if (r.page === 'step') return r.step === 4 ? tr('Druk') : tr`Krok ${r.step}`;
  return { home: '', sign: tr('Podpis'), care: tr('Dni opieki'), help: tr('Jak to działa'), settings: tr('Ustawienia') }[r.page];
}
/** W innej karcie mogła zostać wybrana inna osoba, a sesja przeżywa odświeżenie strony. */
function dropForeign(): boolean {
  if (!app.session || belongs(store.get(), app.session)) return false;
  keep(null); app.notify(tr('W innej karcie wybrano inną osobę, więc zaczęty tu wniosek został zamknięty.'));
  return true;
}
function render(moved: boolean) {
  dropForeign();
  listeners.clear(); closeDialogs();
  const lost = (route.page === 'step' && route.step > 1 && !app.session) || (route.page === 'sign' && !app.session?.recordId);
  if (lost) { route = { page: 'home' }; history.replaceState(null, '', hashOf(route)); }
  // Po utworzeniu PDF sesja żyje tylko do wyjścia z wniosku, żeby kolejny nie nadpisał gotowego.
  if (app.session?.recordId && !app.session.touched && ['home', 'care', 'data'].includes(route.page)) app.setSession(null);
  menu.forEach((a, i) => { if (MENU[i]![2].includes(route.page)) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  main.replaceChildren(); main.className = route.page === 'step' && route.step === 4 ? 'wide' : '';
  const box = h('div', { className: `page ${route.page}` }); main.append(box);
  if (route.page === 'step') {
    ensureSession(app);
    if (!STEPS[app.session!.path].includes(route.step)) { route = { page: 'step', step: 1 }; history.replaceState(null, '', hashOf(route)); }
    keep(freshDate({ ...app.session!, step: route.step }, today()));
    if (route.step !== 1) app.settle();
    if (route.step === 4) renderForm(box, app); else renderStep(box, app, route.step);
  } else if (route.page === 'home') { if (ready(store.get())) renderHome(box, app); else renderStart(box, app); }
  else if (route.page === 'sign') renderSign(box, app);
  else if (route.page === 'care') renderCare(box, app);
  else if (route.page === 'data') renderData(box, app, route.section);
  else if (route.page === 'settings') renderSettings(box);
  else renderHelp(box);
  document.title = [title(route) || tr('Wniosek Z-15 online: zasiłek opiekuńczy na dziecko'), tr('Z-15 w minutę')].filter(Boolean).join(' · ');
  backup(); trouble();
  if (moved) { scrollTo(0, 0); const top = main.querySelector('h1'); if (top) { top.tabIndex = -1; top.focus({ preventScroll: true }); } }
}
const reminder = h('p', { className: 'note', hidden: true });
function backup() {
  let last: string | null = null;
  try { last = localStorage.getItem(LAST_EXPORT); } catch { /* pamięć zablokowana */ }
  const due = store.get().applications.length > 0 && (!last || daysBetween(last, today()) > 30);
  reminder.hidden = !due || route.page !== 'home';
  reminder.replaceChildren(last ? tr('Ostatnia kopia danych ma ponad 30 dni. ') : tr('Nie masz jeszcze kopii danych. '), link(tr('Zrób kopię'), '#/dane/kopia'));
}
const alarm = h('p', { className: 'note', role: 'alert', hidden: true });
function trouble() {
  const p = store.problem();
  alarm.hidden = !p;
  if (p) alarm.replaceChildren(p.kind === 'newer' ? tr('Dane w tej przeglądarce są z nowszej wersji aplikacji. Odśwież stronę. Do tego czasu nic nie zapisuję, żeby ich nie zepsuć. ') : tr('Nie udało się odczytać zapisanych danych. Pobierz ich kopię, zanim wpiszesz nowe. '),
    button(tr('Pobierz kopię'), () => download(p.raw, 'z15-kopia-nieczytelnych-danych.txt', 'text/plain'), 'btn quiet'));
}

/** Strona działa z pamięci przeglądarki, więc bez tej informacji nikt nie wiedziałby, że jest nowsza. */
const update = h('p', { className: 'note', role: 'status', hidden: true });
let used = false;
for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => { used = true; }, { once: true, capture: true });
async function watchUpdates() {
  const sw = navigator.serviceWorker, had = !!sw.controller, reg = await sw.register('./sw.js');
  const load = () => { sw.addEventListener('controllerchange', () => location.reload(), { once: true }); reg.waiting?.postMessage({ type: 'SKIP_WAITING' }); };
  const offer = () => {
    if (!reg.waiting || !sw.controller) return;
    // Zanim ktoś czegokolwiek dotknie, nowa wersja może wejść sama. Potem tylko pytamy.
    if (!used) { load(); return; }
    update.replaceChildren(tr('Jest nowa wersja strony. Wpisane dane i zaczęty wniosek zostaną. '), button(tr('Wczytaj'), load));
    update.hidden = false;
  };
  offer();
  if (had) reg.addEventListener('updatefound', () => reg.installing?.addEventListener('statechange', offer));
  // Karta otwarta od wielu dni sama nie sprawdza, czy jest coś nowego.
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => { /* bez sieci */ }); });
}
const GUIDE = { pl: './poradnik/', en: './en/', uk: './uk/' }[language()];
const form = h('span', {}, tr('Druk Z-15'));
document.getElementById('app')!.append(
  h('header', {}, h('div', { className: 'bar-in' }, link(tr('Z-15 w minutę'), '#/', 'brand'), h('nav', { className: 'menu', 'aria-label': tr('Główna') }, ...menu), h('div', { className: 'tools' }, languageSelect(), theme))),
  update, alarm, main, reminder,
  h('footer', {}, h('p', {}, form, ' · ', outside(tr('strona druku w ZUS'), ZUS_PAGE), tr(' · Wersja '), VERSION.date, ' ', outside(VERSION.hash, commitUrl), ' · ', link(tr('Poradnik i częste pytania'), GUIDE)),
    h('p', {}, tr('Nieoficjalne narzędzie, niezwiązane z ZUS. Dane zostają w Twojej przeglądarce. Wyjątek: szukanie firmy i podpowiedzi adresów, jeśli ich użyjesz. Ostrzeżenia pomagają, ale nie są poradą prawną.'))),
  toast);
try { render(false); } catch (e) {
  // Sesji, z którą strona nie umie się otworzyć, nie ma co ratować. Dane i historia są osobno.
  console.error(e); keep(null); render(false);
}
addEventListener('hashchange', () => { route = parseRoute(location.hash); render(true); });
addEventListener('storage', (e) => { if (e.key === 'z15.rev' || e.key === null) { 
  store.reload();
  // Po „Usuń wszystko” w innej karcie nie może tu zostać nic z wniosku.
  if (reach(() => window.localStorage)?.getItem('z15.state') == null) { keep(null); app.refresh(); return; }
  if (app.session && !belongs(store.get(), app.session)) { app.refresh(); return; }
  if (app.session) keep(app.session);
  if (dialogOpen()) emit(); else app.refresh();
} });
fetch('./szablon.json').then((r) => r.json()).then((t: { form: string; lastCheckedAt: string }) => { form.textContent = tr`Druk Z-15 nr ${t.form}, sprawdzony ${formatPl(t.lastCheckedAt)}`; }).catch(() => { /* bez tej informacji strona działa */ });
if ('serviceWorker' in navigator && import.meta.env.PROD) watchUpdates().catch(() => { /* bez trybu offline */ });
