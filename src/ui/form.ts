import { language, tr } from '../i18n';
import { careYear, childOf, resolve, spouseSection } from '../domain/answers';
import { AGE } from '../domain/care';
import { ageOn, eachDay } from '../domain/dates';
import { birthDateOf } from '../domain/identifiers';
import type { FieldKey, Warning, YesNo } from '../domain/types';
import { FIELDS, frameOf, type FormField } from '../pdf/fields';
import { isDays } from '../pdf/days';
import { isMultiline, type Placed } from '../pdf/place';
import page1 from '../assets/druk/1.svg?url';
import page2 from '../assets/druk/2.svg?url';
import page3 from '../assets/druk/3.svg?url';
import page4 from '../assets/druk/4.svg?url';
import page5 from '../assets/druk/5.svg?url';
import info6 from '../assets/druk/6.svg?url';
import info7 from '../assets/druk/7.svg?url';
import info8 from '../assets/druk/8.svg?url';
import info9 from '../assets/druk/9.svg?url';
import templateUrl from '../assets/z15.pdf?url';
import size from '../assets/druk/szablon.json';
import { isPhone, type App } from './app';
import { check, counter, warningItem, type Checked } from './check';
import { createPdf } from './create';
import { openGroup } from './dialog';
import { button, h, link, outside, tip, redraw } from './dom';
import { TIPS } from './tips';
import { VIEWS } from './fields/index';
import { newbornNote } from './fields/period';
import { GROUP, GROUPS, fieldName, groupOf, isMissing, missingFields, titleOf, type GroupId } from './groups';
import { preview } from './pdf';
import { magnifier } from './icons';
import { extraReceived } from '../domain/extra';
import { PRINT, hashOf } from './router';
import { prevStep } from './questions';
import { correctingNote } from './steps';

/** Pięć stron wniosku, a dalej informacja ZUS, której nie dołączamy do PDF. */
const PAGES = [page1, page2, page3, page4, page5, info6, info7, info8, info9], FORM = 5;
const pct = (n: number, of: number) => `${(n / of) * 100}%`;
/** Pytanie z kilkoma kratkami świeci się w całości. */
const question = (key: FieldKey) => key.replace(/\.(yes|no|unchanged)$/, '');

/** Pole druku jako przycisk, ustawiony tam, gdzie wpis stanie w PDF. */
function fieldButton(f: FormField, placed: Placed | undefined, checked: boolean, missing: boolean, wrong: boolean, kin: boolean): HTMLButtonElement {
  const [x0, y0, x1, y1] = frameOf(f), days = isDays(f), text = f.kind === 'check' ? (checked ? '✕' : '') : placed?.text ?? '';
  const say = f.kind === 'check' ? (checked ? tr('zaznaczone') : tr('niezaznaczone')) : text.replaceAll('\n', ' ') || tr('puste');
  const comb = f.maxLength !== null && !days;
  const b = h('button', { type: 'button', className: `f ${f.kind === 'check' ? 'box' : days ? 'mid' : comb ? 'comb' : isMultiline(f.key) ? 'multi' : 'line'}${missing ? ' missing' : ''}${wrong ? ' wrong' : ''}`, 'data-key': f.key, 'aria-label': tr`${fieldName(f.key, kin)}: ${say}${wrong ? tr(', do poprawy') : ''}, zmień` },
    ...(comb ? [...text].map((c) => h('span', {}, c)) : [text]));
  b.style.left = pct(x0, size.width); b.style.top = pct(size.height - y1, size.height); b.style.width = pct(x1 - x0, size.width); b.style.height = pct(y1 - y0, size.height);
  b.style.fontSize = `${((placed?.size ?? 10) / size.width) * 100}cqw`;
  // Tekst zaczyna się tam, gdzie w PDF: od pola formularza, a nie od ramki.
  if (f.kind === 'text' && !comb && !days) b.style.paddingLeft = `calc(.4cqw + ${(Math.max(0, f.rect[0]! - x0) / size.width) * 100}cqw)`;
  if (comb) for (const s of b.children) (s as HTMLElement).style.width = pct(1, f.maxLength!);
  return b;
}

/** Uwagi o konkretnym, źle wpisanym polu; pozostałe dotyczą całego wniosku. */
const WRONG = new Set(['checksum', 'zus-account', 'foreign-account', 'sex-mismatch', 'duplicate-pesel', 'age', 'postcode', 'days-range', 'days-limit', 'date-order', 'text-too-long', 'glyph-missing', 'cyrillic']);
const SAID: Record<YesNo, string> = { yes: tr('TAK'), no: tr('NIE') };
/** Oświadczenia, które aplikacja zaznaczyła za użytkownika. Podpisuje je on, więc musi je zobaczyć. */
function declarations({ s, d: draft }: Checked): [GroupId, string, string][] {
  const d = resolve(s, draft), child = childOf(s, d), kin = d.kind === 'relative', birth = child ? birthDateOf(child.identity) : null, young = !!birth && !d.periods.flatMap(eachDay).some((x) => ageOn(birth, x) >= AGE.sick), v = (x: YesNo | null) => (x ? SAID[x] : tr('brak odpowiedzi'));
  const all: [GroupId, string, string][] = [
    ['disability', tr('Dziecko ma orzeczenie'), v(d.disability)], ['household', kin ? tr('Domownik może się zająć tą osobą') : tr('Domownik może się zająć dzieckiem'), v(d.household)], ['shared', kin ? tr('Wspólne gospodarstwo z tą osobą') : tr('Wspólne gospodarstwo z dzieckiem powyżej 14 lat'), d.shared === null && child ? tr('czeka na PESEL dziecka') : !kin && young ? tr('nie dotyczy, na druku NIE') : v(d.shared)],
    ['payerChange', tr`Zmiana pracodawcy w ${careYear(d)}\u00a0r.`, d.payerChange === null ? tr('brak odpowiedzi') : { unchanged: tr('nie'), no: tr('tak, bez zasiłku u poprzedniego'), yes: tr('tak, z zasiłkiem u poprzedniego') }[d.payerChange]],
    ['parentCare', tr`Drugi rodzic brał zasiłek w ${careYear(d)}\u00a0r.`, child?.otherParentUnknown ? tr('nie dotyczy') : v(d.parentReceived)],
  ];
  if (!kin) return all;
  const married = child && ['known', 'cared', 'notParent'].includes(spouseSection(s, child));
  return [...all.filter(([id]) => id !== 'disability' && id !== 'parentCare'), ...(married ? [['spouse', tr`Małżonek brał zasiłek w ${careYear(d)}\u00a0r.`, v(spouseSection(s, child) === 'known' ? d.parentReceived : extraReceived(d))] as [GroupId, string, string]] : [])];
}

export function renderForm(root: HTMLElement, app: App) {
  const ses = app.session!, paper = h('div', { className: 'paper' }), child = childOf(app.store.get(), ses.draft);
  let placed: Map<FieldKey, Placed> | null = null, fitted: Warning[] = [], run = 0, now = check(app), page = missingFields(now.warnings, now.answers)[0]?.group.page ?? 1;
  const aside = h('div', { className: 'stack' }), list = h('ul', { className: 'warnings' }), days = h('div', { className: 'counter' }), said = h('ul', { className: 'said' });
  const title = h('h2', { 'aria-live': 'polite' }), todo = h('ul', { className: 'todo' }), status = h('p', { role: 'status', className: 'status' });
  const image = h('img', { alt: '' }), layer = h('div', { className: 'layer' }), sheet = h('div', { className: 'sheet', lang: 'pl' }, image, layer), frame = h('div', { className: 'frame' }, sheet);
  const count = h('span', { className: 'muted count' }), where = h('span', { className: 'muted' });
  // Z dołu strony druku na początek następnej, bez przewijania w górę.
  const turn = (n: number) => { show(n); pages.scrollIntoView({ block: 'start' }); const tab = tabs[n - 1]!; (tab.offsetParent ? tab : after).focus({ preventScroll: true }); };
  const before = button('', () => turn(page - 1)), after = button('', () => { if (page > FORM) turn(page < PAGES.length ? page + 1 : 1); else turn(page + 1); });
  const tabs = PAGES.map((_, i) => h('button', { type: 'button', onclick: () => show(i + 1) }, String(i + 1)));
  const about = h('p', { className: 'note', hidden: true }, tr('To informacja ZUS do wniosku. Nie trafia do Twojego PDF. '), outside(tr('Otwórz pusty druk ZUS (PDF)'), templateUrl));
  sheet.style.aspectRatio = `${size.width} / ${size.height}`;

  const kin = () => app.session?.draft.kind === 'relative';
  const edit = (id: GroupId, key: FieldKey | null) => {
    const from = document.activeElement as HTMLElement | null;
    openGroup(app, id, key, GROUP.get(id)!.page === page ? sheet : null, () => {
      const target = key ? layer.querySelector<HTMLElement>(`[data-key="${key}"]`) : null;
      (target ?? (from?.isConnected ? from : root.querySelector<HTMLElement>('h1')))?.focus({ preventScroll: true });
    });
  };
  const goTo = (key: FieldKey) => { const g = groupOf(key); if (page !== g.page) show(g.page); layer.querySelector<HTMLElement>(`[data-key="${key}"]`)?.scrollIntoView({ block: 'center', inline: 'center' }); edit(g.id, key); };

  function drawPage() {
    const empty = new Set(now.warnings.filter((w) => isMissing(w, now.answers)).map((w) => question(w.field ?? 'child.firstName')));
    const held = layer.contains(document.activeElement) ? (document.activeElement as HTMLElement).dataset.key : null;
    const bad = new Set([...now.warnings, ...fitted].filter((w) => WRONG.has(w.code)).map((w) => w.field));
    const all = GROUPS.filter((g) => g.page === page).flatMap((g) => g.keys).map((k) => FIELDS.find((f) => f.key === k)!).map((f) => {
      const raw = now.answers.text[f.key], text = raw === undefined ? undefined : placed?.get(f.key) ?? { key: f.key, text: raw, size: isMultiline(f.key) ? 9 : 10 };
      return { f, text, on: now.answers.checks.includes(f.key), missing: empty.has(question(f.key)), wrong: bad.has(f.key) };
    });
    redraw(layer, all, () => all.map(({ f, text, on, missing, wrong }) => {
      const b = fieldButton(f, text, on, missing, wrong, kin());
      b.addEventListener('click', () => edit(groupOf(f.key).id, f.key));
      return b;
    }));
    if (held) layer.querySelector<HTMLElement>(`[data-key="${held}"]`)?.focus({ preventScroll: true });
  }
  function drawAside() {
    const missing = missingFields(now.warnings, now.answers), other = [...now.warnings, ...fitted].filter((w) => !isMissing(w, now.answers)), n = missing.length + other.filter((w) => w.level === 'warning').length;
    title.textContent = missing.length ? tr`Do uzupełnienia: ${missing.length}` : tr('Wszystko wypełnione');
    redraw(todo, missing.map((m) => [m.key, m.days]), () => missing.map((m) => h('li', {}, h('button', { type: 'button', className: 'mark', 'data-group': m.group.id, onclick: () => goTo(m.key) }, h('span', {}, m.days ? tr`${titleOf(m.group, kin())}: podaj dni` : titleOf(m.group, kin())), h('small', {}, tr`str. ${m.group.page}`)))));
    redraw(list, other, () => other.map((w) => warningItem(w, w.field ? h('button', { type: 'button', className: 'btn show', 'aria-label': tr`Pokaż na druku: ${fieldName(w.field, kin())}`, onclick: () => goTo(w.field!) }, tr('Pokaż')) : null)));
    const answers = declarations(now);
    redraw(said, answers, () => answers.map(([id, q, a]) => h('li', {}, h('button', { type: 'button', 'data-group': id, onclick: () => goTo(GROUP.get(id)!.keys[0]!) }, h('span', {}, q), h('strong', {}, a)))));
    days.replaceChildren(...counter(now));
    save.textContent = n ? tr`Pobierz mimo ostrzeżeń: ${n}` : tr('Pobierz PDF'); look.textContent = tr`Do sprawdzenia: ${n}`; look.hidden = !n;
  }
  function update() {
    now = check(app); drawAside(); drawPage();
    const mine = ++run;
    preview(now.answers).then((r) => {
      if (mine !== run || !root.isConnected) return;
      placed = new Map(r.placed.map((p) => [p.key, p])); fitted = r.warnings; drawAside(); drawPage();
    }, () => { /* bez czcionki podgląd pokazuje surowy tekst, a PDF zgłosi błąd sam */ });
  }
  function show(n: number) {
    page = n; image.src = PAGES[n - 1]!;
    tabs.forEach((t, i) => { t.setAttribute('aria-label', tr`Strona ${i + 1}`); if (i + 1 === n) t.setAttribute('aria-current', 'page'); else t.removeAttribute('aria-current'); });
    const extra = n > FORM; count.textContent = where.textContent = extra ? tr`Informacja, strona ${n}` : tr`Strona ${n} z 5`; about.hidden = !extra; image.alt = extra ? tr`Strona ${n} druku: informacja ZUS. Tekst do odczytania jest w pliku PDF.` : '';
    before.hidden = n === 1; more.hidden = extra; after.hidden = n === FORM; after.textContent = n === PAGES.length ? tr('Wróć do wniosku') : tr`Strona ${n + 1} →`; before.textContent = tr`← Strona ${n - 1}`; drawPage();
  }
  const save = h('button', { type: 'button', className: 'btn primary big save', onclick: () => void submit() });
  // Na telefonie druk i lista uwag są jedno pod drugim, więc pobieranie jest zawsze pod ręką.
  const look = button('', () => { title.tabIndex = -1; title.scrollIntoView({ block: 'start' }); title.focus({ preventScroll: true }); }), get = button(tr('Pobierz PDF'), () => void submit(true), 'btn primary');
  async function submit(below = false) {
    // Zmiana w trakcie nie trafiłaby już do tego PDF.
    save.disabled = get.disabled = paper.inert = aside.inert = said.inert = date.inert = true; status.textContent = tr('Tworzenie PDF…');
    try {
      const r = await createPdf(app, fitted);
      status.textContent = r === 'check' ? tr('Nie wszystko zmieściło się na druku. Sprawdź ostrzeżenie i kliknij jeszcze raz.') : '';
      if (r === 'check') { update(); if (below) status.scrollIntoView({ block: 'center' }); }
      if (r === 'done' && root.isConnected) app.go({ page: 'sign' });
    } catch (e) {
      console.error(e); status.textContent = tr('Nie udało się utworzyć PDF. Odśwież stronę i spróbuj ponownie. Tego wniosku nie ma jeszcze w „Dniach opieki”.'); if (below) status.scrollIntoView({ block: 'center' });
    } finally { save.disabled = get.disabled = paper.inert = aside.inert = said.inert = date.inert = false; }
  }
  // Na telefonie pola są za małe dla palca: dotknięcie obok otwiera najbliższą część druku.
  sheet.addEventListener('click', (e) => {
    if (e.target !== layer && e.target !== image && e.target !== sheet || !isPhone()) return;
    const near = [...layer.querySelectorAll<HTMLElement>('.f')].map((b) => { const r = b.getBoundingClientRect(), dx = Math.max(r.left - e.clientX, 0, e.clientX - r.right), dy = Math.max(r.top - e.clientY, 0, e.clientY - r.bottom); return { b, d: Math.hypot(dx / 4, dy) }; }).sort((a, b) => a.d - b.d)[0];
    if (near && near.d < 40) edit(groupOf(near.b.dataset.key!).id, near.b.dataset.key!);
  });
  // Na wąskim ekranie zostaje jeden rząd: strony wniosku i lupa. Informacja ZUS jest pod drukiem.
  const zoom = h('button', { type: 'button', className: 'btn phone zoomer', onclick: () => zoomed(frame.classList.toggle('zoom')) });
  const zoomed = (on: boolean) => { zoom.setAttribute('aria-label', on ? tr('Pomniejsz') : tr('Powiększ')); zoom.replaceChildren(magnifier(on)); };
  zoomed(false);

  const back = prevStep(app.store.get(), ses, PRINT), date = h('div', { className: 'stack' }, ...VIEWS.date({ app, live: (fn) => { fn(); app.live(() => { if (app.session) fn(); }); } }));
  root.append(h('div', { className: 'form' },
    h('div', { className: 'side' }, h('p', { className: 'progress' }, h('strong', {}, ses.path === 'short' ? tr`Krok ${2} z ${2}` : tr('Ostatni krok')), h('span', {}, tr('Sprawdzenie i pobranie'))), h('h1', {}, child?.firstName ? tr`Wniosek: ${child.firstName}` : tr('Wniosek Z-15')),
      correctingNote(ses),
      ses.special ? h('div', { className: 'note' }, ...newbornNote()) : null,
      h('p', { className: 'lead' }, tr('Żółte pola są puste, czerwone wymagają poprawy. Każde pole na druku możesz kliknąć i zmienić.')),
      language() === 'pl' ? null : h('p', { className: 'note' }, tr('Druk jest po polsku, bo czyta go polski urząd. Pokrewieństwo i uwagi wpisuj po polsku, a imiona tak jak w dokumencie.')),
      aside,
      h('details', { className: 'more', open: true }, h('summary', {}, tr('Sprawdź odpowiedzi')), h('p', {}, tr('Podpowiadamy je na podstawie Twoich danych i poprzedniego wniosku. Podpisujesz je jako swoje oświadczenie.')), said),
      days, date, save, status,
      h('div', { className: 'actions between' }, back ? link(tr('Wstecz'), hashOf(back), 'btn quiet') : h('span'), tip(button(tr('Zacznij od nowa'), () => app.restart(), 'btn quiet'), TIPS.restart))),
    paper), h('div', { className: 'phone get-bar' }, look, get));
  const pages = h('div', { className: 'pages', role: 'group', 'aria-label': tr('Strony druku') }, ...tabs.slice(0, FORM), h('span', { className: 'info' }, tr('Informacja ZUS'), ...tabs.slice(FORM)), count, zoom);
  const more = button(tr('Informacja ZUS (4 strony)'), () => turn(FORM + 1), 'btn quiet phone');
  paper.append(pages, about, frame, h('div', { className: 'turn' }, h('span', {}, before), where, h('span', {}, after)),
      more,
      h('div', { className: 'phone parts' }, h('h2', {}, tr('Części druku')), ...GROUPS.map((g) => h('button', { type: 'button', className: 'btn', 'data-group': g.id, onclick: () => goTo(g.keys[0]!) }, h('span', {}, titleOf(g, kin())), h('small', {}, tr`str. ${g.page}`)))));
  aside.append(title, todo, list);
  app.live(() => { if (app.session) update(); });
  show(page); update();
}
