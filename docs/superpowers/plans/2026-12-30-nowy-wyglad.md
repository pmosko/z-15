# Nowy wygląd i klikany druk Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Pierwszy wniosek prowadzi krok po kroku bez pytania o dane na wejściu, kolejny to dziecko i dni, a na końcu widać prawdziwy druk, na którym każde pole da się kliknąć i zmienić.

**Architecture:** Reguły w `src/domain`, `src/validators`, `src/pdf` zostają. Nowy interfejs to router po `#`, jeden zapis sesji w `sessionStorage` i wspólne grupy pól, których używają kroki, okienka na druku i ekran Dane. Podgląd to obrazy SVG pięciu stron z przyciskami ustawionymi według `pola-z15.json`. Zadania 1–3 nie ruszają ekranów; od zadania 4 stare ekrany są wymieniane po kolei i po każdym zadaniu aplikacja działa w całości.

**Tech Stack:** TypeScript strict, Vite 8, pdf-lib, Vitest, Playwright, `@fontsource-variable/figtree` (OFL-1.1). Node 22. Bez frameworka.

**Spec:** `docs/superpowers/specs/2026-12-30-nowy-wyglad-design.md`. Reguły liczenia: `docs/superpowers/specs/2026-12-30-z15-generator-design.md` i `docs/scenariusze.md`. Szkice: <https://claude.ai/artifact/YUcqjBptSEbZo7ydkHmit7>.

## Global Constraints

- Dane osobowe nigdy nie trafiają do repozytorium ani poza przeglądarkę. W testach tylko zmyślone osoby. Adres po `#` nie zawiera danych.
- Ostrzeżenia nigdy nie blokują przejścia dalej ani utworzenia PDF.
- CSP w `index.html` zostaje bez zmian. Style ustawiane ze skryptu tylko przez CSSOM (`el.style.left = …`), nigdy przez atrybut `style`.
- Format zapisu zostaje `version: 1`. Istniejące zapisy i pliki `.z15` działają.
- Kolory: `#17213a`, `#1d3fae`, `#ffe27a` (tylko „brakuje / jesteś tutaj”). Kontrast tekstu ≥ 4,5:1 w obu motywach. Strona druku zawsze biała.
- Szerokość od 320 px bez przewijania w bok, poza powiększonym drukiem. Cele dotyku ≥ 44 px, poza pojedynczymi polami druku. Próg telefonu: 720 px.
- „Dzisiaj” zawsze jest parametrem, nigdy `new Date()` w `src/domain` ani `src/validators`.
- Interfejs po polsku. Druk wielkimi literami.
- Każdy scenariusz M z `docs/scenariusze.md` nadal ma test (`npm run guards`). Test przenoszony na nowy ekran zachowuje numer i to, co sprawdzał.
- Commit po każdym zadaniu, na gałęzi `2026-12-30-nowy-wyglad`.

## Review Focus

1. „Popraw”, odświeżenie karty, pobranie PDF: nadal jeden obowiązujący wniosek z dawnym pracodawcą. → Zadanie 5
2. Dane drugiego rodzica albo dziecka usunięte w trakcie wniosku (także w drugiej karcie): druk się otwiera, pole robi się żółte, nic nie wybucha. → Zadanie 8
3. Uszkodzony albo stary zapis sesji w `sessionStorage`: aplikacja zaczyna bez sesji, dane zostają. → Zadanie 5
4. Bardzo długa nazwa pracodawcy i znak spoza czcionki: podgląd pokazuje dokładnie to, co PDF. → Zadania 1 i 8
5. Wpis w okienku i Esc albo kliknięcie obok: wpisana wartość zostaje, tak jak wszędzie w aplikacji. → Zadanie 8

## File Structure

| Plik | Odpowiedzialność |
|---|---|
| `src/pdf/place.ts` | dopasowanie odpowiedzi do pól; wspólne dla PDF i podglądu |
| `src/domain/extra.ts` | wpisy własne: małżonek spoza rodziców, inni krewni |
| `scripts/form-pages.mjs`, `src/assets/druk/{1..5}.svg`, `src/assets/druk/szablon.json` | obrazy stron i skrót szablonu |
| `public/motyw.js`, `src/ui/theme.ts` | motyw przed pierwszym rysowaniem i jego zmiana |
| `src/ui/router.ts` | adresy `#/…` |
| `src/ui/session.ts` | sesja wniosku, jej zapis, ścieżka kroków |
| `src/ui/groups.ts` | klucz druku → grupa edycji, nazwa, gdzie zapisuje się zmiana (bez DOM) |
| `src/ui/fields/*.ts` | kontrolki grup: osoba, adres, pracodawca, okres, odpowiedzi, wpisy własne |
| `src/ui/{shell,start,steps,form,dialog,sign,home,care,help}.ts`, `src/ui/data/*.ts` | ekrany |
| `src/ui/create.ts` | utworzenie PDF i zapis wniosku (dzisiejsze `submit` i `remembered`) |
| `src/styles/*.css` | motyw, szkielet, formularze, druk |

`src/ui/newApplication.ts`, `src/ui/history.ts` i `src/ui/data.ts` znikają, gdy ich treść przejdzie do nowych plików.

---

### Task 1: Wspólne dopasowanie tekstu do pól

**Files:** Create `src/pdf/place.ts`; Modify `src/pdf/fill.ts`; Test `tests/pdf/place.test.ts`

**Interfaces — Produces:**
```ts
export interface Placed { key: string; text: string; size: number }       // wiersze rozdziela \n
export function placeAnswers(font: PDFFont, a: FormAnswers): { placed: Placed[]; warnings: Warning[] }
```

- [ ] **Step 1: Testy** (czcionka jak w `tests/pdf/fill.test.ts`)
  - `'podgląd i PDF mają ten sam tekst'`: dla odpowiedzi z `payer.name` = `'BARDZO DŁUGA NAZWA '.repeat(12)`, `me.lastName` = `'NGUYỄN→'`, `me.pesel` = 13 cyfr: `placed` i `warnings` z `placeAnswers` odpowiadają tekstowi stron z `readPdf(fillForm(...).pdf)` i jego `warnings` (`toEqual`)
  - `'PESEL dłuższy niż pole'`: `placed` ma 11 znaków, ostrzeżenie `text-too-long`
  - `'nieznany klucz'`: rzuca `Nieznane pole druku: x`
- [ ] **Step 2:** `npx vitest run tests/pdf/place.test.ts` → FAIL, brak modułu
- [ ] **Step 3:** Przenieś z `fillForm` zamianę znaków, `maxLength` i `fit` do `placeAnswers`; `fillForm` wpisuje `placed`. Teksty ostrzeżeń bez zmian.
- [ ] **Step 4:** `npm test` → PASS, w tym niezmieniony `tests/pdf/fill.test.ts`
- [ ] **Step 5:** Commit `pdf: wspólne dopasowanie tekstu`

### Task 2: Wpisy własne i wniosek bez dziecka

**Files:** Create `src/domain/extra.ts`; Modify `src/domain/types.ts` (`Draft.extra?: Extra`), `src/domain/answers.ts`, `src/domain/records.ts`, `src/validators/identity.ts`, `src/validators/family.ts`; Test `tests/domain/extra.test.ts`, `tests/validators/validators.test.ts`, `tests/store/store.test.ts`

**Interfaces — Produces:**
```ts
export interface Extra { text: Record<FieldKey, string>; checks: FieldKey[] }           // types.ts
export type ExtraPart = 'spouse' | 'rel1' | 'rel2';
export const EXTRA_KEYS: readonly FieldKey[];                 // spouse.* bez spouse.none, rel1.*, rel2.*
export function setExtraText(d: Draft, key: FieldKey, value: string): Draft;   // '' usuwa; *.days.{a,b,c} ustawia też *.row.{a,b,c}
export function setExtraReceived(d: Draft, v: YesNo | null): Draft;            // 'no' i null czyszczą dni małżonka
export function clearExtra(d: Draft, part: ExtraPart): Draft;
export function firstMissing(d: Draft, part: ExtraPart): FieldKey | null;       // null = część kompletna
export function carriedExtra(s: State, childId: string): Extra | undefined;    // tylko tożsamość i pokrewieństwa
```

- [ ] **Step 1: Testy `extra.test.ts`**
  - `'małżonek spoza rodziców trafia na druk'`: `marital: 'married', spouseId: null` i `spouse.lastName: 'Nowak'` → `buildAnswers(...).text['spouse.lastName'] === 'NOWAK'`
  - `'małżonek będący rodzicem: wpisy pomijane'`: `spouseId: 'ewa'` → brak kluczy `spouse.*`; to samo przy `marital: 'single'`, gdzie zostaje tylko `spouse.none`
  - `'krewni trafiają na druk niezależnie od małżonka'` dla `rel1.days = '3'` i `rel2.caregiverRelation`
  - `'obcy klucz w extra nie trafia na druk'`: `extra.text['me.lastName']` nie zmienia `me.lastName`
  - `'dni zaznaczają swój wiersz'`: `setExtraText(d, 'spouse.days.a', '2')` → `checks` zawiera `spouse.row.a`; `''` usuwa oba
  - `'NIE czyści dni'`: po `setExtraReceived(d, 'no')` brak `spouse.days.*` i `spouse.row.*`, jest `spouse.received.no`, nie ma `spouse.received.yes`
  - `'kompletność'`: `firstMissing` zwraca kolejno `spouse.firstName`, `spouse.lastName`, `spouse.pesel`, `spouse.received.yes`, przy TAK bez dni `spouse.days.a`, potem `null`; data i dokument zastępują PESEL; `rel2` wymaga też `rel2.caregiverRelation` i `rel2.caredRelation`
  - `'następny wniosek przejmuje tylko tożsamość'`: `newDraft` po wniosku z pełnym `extra` ma `spouse.firstName`, nie ma dni, wierszy ani `received`; wniosek zastąpiony się nie liczy; bez poprzednich wniosków nie ma klucza `extra`
  - `'wniosek bez dziecka'`: `newDraft(s, '', today)`, `buildAnswers`, `validate`, `limitCheck` nie rzucają; `child-missing` jest wśród ostrzeżeń; `usage` po zapisaniu takiego wniosku się nie zmienia
- [ ] **Step 2: Testy ostrzeżeń i zapisu**
  - `spouse-not-parent` znika przy kompletnym małżonku, wcześniej `field` = wynik `firstMissing`; tekst: `Małżonek nie jest rodzicem tego dziecka, więc druk wymaga jego danych na stronie 4.`
  - `other-relative` znika przy kompletnym `rel1` albo `rel2`; `field` to pierwszy brak w `rel1`, gdy wpis innego krewnego ma `childId` tego wniosku, inaczej w `rel2`; tekst: `Zasiłek brał też inny członek rodziny. Druk wymaga jego danych na stronie 4 lub 5.`
  - zły PESEL w `spouse.pesel`, `rel1.pesel`, `rel2.pesel` daje `checksum`
  - eksport i import zachowują `draft.extra`; zapis bez `extra` wczytuje się bez zmian
- [ ] **Step 3:** `npm test` → FAIL w nowych testach
- [ ] **Step 4:** Implementacja. `buildAnswers` dokłada `extra` na końcu, tekst przez `upper`, daty przez `boxDate`, PESEL przez `digits`.
- [ ] **Step 5:** `npm test && npx tsc --noEmit` → PASS. Commit `wpisy własne: małżonek i krewni`

### Task 3: Obrazy stron druku

**Files:** Create `scripts/form-pages.mjs`, `src/assets/druk/`; Modify `package.json` (skrypt `form-pages`), `docs/hosting.md` (co zrobić po zmianie druku), `vite.config.ts` (wzorce offline już obejmują `svg`; dodaj `woff2`); Test `tests/scripts/form-pages.test.ts`

**Interfaces — Produces:** `src/assets/druk/N.svg` (N = 1–5, rozmiar strony 595.276 × 841.89 pt lub taki, jak podaje szablon), `src/assets/druk/szablon.json` = `{ "sha256": string, "width": number, "height": number }`

- [ ] **Step 1: Test** `'obrazy pochodzą z obecnego szablonu'`: skrót `src/assets/z15.pdf` równa się `szablon.json.sha256`; istnieje pięć plików, każdy z `viewBox` zgodnym z `width` i `height`; żaden nie zawiera `<script`, `href="http` ani `@import`
- [ ] **Step 2:** uruchom → FAIL
- [ ] **Step 3:** Skrypt woła `pdftocairo -svg -f N -l N`, zapisuje pliki i skrót. Bez `pdftocairo` kończy się komunikatem `Zainstaluj poppler-utils`. CI go nie uruchamia.
- [ ] **Step 4:** `npm run form-pages && npm test` → PASS; obejrzyj jedną stronę. Commit `druk: obrazy stron`

### Task 4: Szkielet, adresy i motyw

Stare ekrany działają dalej pod nowymi adresami: `#/wniosek/4` pokazuje dzisiejszy formularz, `#/dni` historię, `#/dane/*` dzisiejsze Dane, `#/` przekierowuje na `#/wniosek/4` albo `#/dane/ty`.

**Files:** Create `src/ui/router.ts`, `src/ui/theme.ts`, `src/ui/shell.ts`, `public/motyw.js`, `src/ui/help.ts`, `src/styles/{theme,base,forms}.css`, `src/assets/figtree/` (woff2 latin i latin-ext, `OFL.txt`); Modify `index.html`, `src/main.ts`, `src/ui/app.ts`, `vite.config.ts` (kolory manifestu); Test `tests/ui/router.test.ts`, `tests/ui/theme.test.ts`, `tests/e2e/shell.spec.ts`, `tests/e2e/helpers.ts`

**Interfaces — Produces:**
```ts
export type Section = 'ty' | 'dzieci' | 'pracodawca' | 'kopia' | 'wyglad';
export type Route = { page: 'home' | 'sign' | 'care' | 'help' } | { page: 'step'; step: 1 | 2 | 3 | 4 } | { page: 'data'; section: Section };
export function parseRoute(hash: string): Route;      // nieznany → { page: 'home' }
export function hashOf(r: Route): string;
export type Theme = 'system' | 'light' | 'dark';
export function readTheme(): Theme; export function setTheme(t: Theme): void;     // z15.theme, <html data-theme>, meta theme-color
// App.go(tab: Tab) → App.go(route: Route)
```

- [ ] **Step 1: Testy jednostkowe**: `parseRoute(hashOf(r))` równa się `r` dla każdego adresu z rozdziału 4 projektu; `''`, `#/x`, `#/wniosek/9`, `#/dane/zle` → home; kontrast par tekst/tło z `theme.css` ≥ 4,5 w obu motywach (test liczy go z wartości zmiennych)
- [ ] **Step 2: Testy ekranów `shell.spec.ts`**
  - `'Wstecz wraca do poprzedniego ekranu'`
  - `'motyw zapamiętany i ustawiony przed pierwszym rysowaniem'`: po wyborze ciemnego i przeładowaniu `data-theme` jest ustawione, zanim powstanie `#app > *` (sprawdza `MutationObserver` z `addInitScript`); przy zablokowanej pamięci strona działa
  - `'przycisk zmienia jasny i ciemny, Dane → Wygląd przywraca system'`
  - `'H-11'` nadal bez obcych zapytań; font wczytany (`document.fonts.check('16px Figtree')`)
  - `'320 px: nic nie wystaje'` dla każdego adresu
- [ ] **Step 3:** uruchom → FAIL
- [ ] **Step 4:** Implementacja. Menu: Start, Dni opieki, Dane, Jak to działa. Po zmianie adresu fokus idzie na `h1` ekranu, a tytuł karty to nazwa ekranu. „Usuń wszystko” kasuje też `z15.theme`. Treść „Jak to działa”: punkty z rozdziału 4 projektu, limity i zasady wyłącznie z `docs/badania/`.
- [ ] **Step 5:** Pomocnicze `tab()` w `tests/e2e/helpers.ts` używa nowych nazw i odnośników. `npm run build && npm run e2e` → PASS. Commit `szkielet: adresy, motyw, pomoc`

### Task 5: Sesja, która przeżywa odświeżenie

**Files:** Create `src/ui/session.ts`; Modify `src/ui/app.ts`, `src/main.ts`, `src/ui/history.ts`, `src/ui/data.ts`, `src/ui/newApplication.ts`; Test `tests/ui/session.test.ts`, `tests/e2e/session.spec.ts`

**Interfaces — Produces:**
```ts
export type Path = 'first' | 'child' | 'short';
export const STEPS: Record<Path, readonly (1 | 2 | 3 | 4)[]>;   // [1,2,3,4] · [1,2,4] · [1,4]
export interface Session { path: Path; draft: Draft; recordId: string | null; corrects: string | null; payer: Payer | null }
export function startSession(s: State, childId: string | null, today: IsoDate): Session;  // !ready → first; childId null → child; inaczej short
export function nextStep(path: Path, step: number): Route; export function prevStep(path: Path, step: number): Route | null;
export function loadSession(storage: Storage | null): Session | null; export function saveSession(storage: Storage | null, s: Session | null): void; // z15.session
export const unfinished = (s: Session | null): boolean => !!s && !s.recordId;
```

- [ ] **Step 1: Testy jednostkowe**: ścieżka nie zmienia się, gdy `ready` staje się prawdą w trakcie; `loadSession` zwraca `null` dla pustego, uszkodzonego JSON-u, tablicy i obiektu bez `draft.periods`; zapis przy pełnej pamięci nie rzuca
- [ ] **Step 2: Testy ekranów**
  - `'odświeżenie w trakcie wniosku zachowuje dni i odpowiedzi'`
  - `'Popraw, odświeżenie, PDF: jeden obowiązujący wniosek z dawnym pracodawcą'`
  - `'PDF, odświeżenie, PDF: jeden wpis'`
  - `'PDF, Start, nowy wniosek: drugi wpis'`
  - `'nowy wniosek przy niedokończonym pyta, czy go porzucić'`: odmowa zostawia stary, zgoda zaczyna nowy; dotyczy też „Popraw” i „Użyj ponownie”
  - `'Usuń wszystko i wczytanie pliku kasują sesję'`: brak `z15.session`
  - `'#/wniosek/2 i #/podpis bez sesji otwierają #/'`
- [ ] **Step 3:** uruchom → FAIL
- [ ] **Step 4:** Implementacja. Zapis po każdej zmianie szkicu. Pytanie to `<dialog>` w stronie z przyciskami `Porzuć i zacznij nowy` i `Wróć do niedokończonego`, nigdy `confirm()`.
- [ ] **Step 5:** `npm test && npm run build && npm run e2e` → PASS. Commit `sesja wniosku przeżywa odświeżenie`

### Task 6: Grupy pól i podzielone Dane

**Files:** Create `src/ui/groups.ts`, `src/ui/fields/{person,address,payer,period,answers,extra}.ts`, `src/ui/data/{index,me,children,payer,transfer,look}.ts`; Delete `src/ui/data.ts`; Test `tests/ui/groups.test.ts`, `tests/e2e/data.spec.ts`

**Interfaces — Produces:**
```ts
export type GroupId = 'me' | 'address' | 'account' | 'payer' | 'period' | 'child' | 'disability' | 'household' | 'shared' | 'payerChange'
  | 'parent' | 'parentCare' | 'spouse' | 'rel1' | 'rel2' | 'notes' | 'date';
export interface Group { id: GroupId; page: number; title: string; keys: FieldKey[]; saves: 'data' | 'draft' | 'mixed' }
export const GROUPS: readonly Group[];                          // w kolejności druku
export function groupOf(key: FieldKey): Group;
export function savesTo(g: Group, correcting: boolean): string; // 'Zmieni się też w Twoich danych' | 'Tylko w tym wniosku'
export interface FieldContext { app: App; draft: Draft; payer: Payer | null; set(o: Partial<Draft>): void; setPayer(p: Payer): void }
export type FieldView = (c: FieldContext) => HTMLElement[];
export const VIEWS: Record<GroupId, FieldView>;                 // src/ui/fields/index.ts
```

- [ ] **Step 1: Testy jednostkowe**: każdy z 90 kluczy należy do dokładnie jednej grupy; `savesTo` zgadza się z tabelą w rozdziale 5 projektu dla każdego klucza; pracodawca przy poprawianiu daje `Tylko w tym wniosku`; `spouse` ma `mixed` i tekst `Zmieni też Twój stan w Danych`
- [ ] **Step 2: Testy `data.spec.ts`**: przenieś F-02, F-03, H-05, H-06, H-08, H-09, H-12, I12 i C6 na nowe adresy; dodaj:
  - `'jeden dział naraz'`: `#/dane/dzieci` nie pokazuje pól pracodawcy
  - `'pracodawca objaśniony'`: tekst `Na druku pracodawca nazywa się „płatnik składek”.`
  - `'zmiana z PESEL na dokument czyści PESEL'` i odwrotnie; tak samo NIP / REGON / PESEL / dokument pracodawcy
- [ ] **Step 3:** uruchom → FAIL
- [ ] **Step 4:** Implementacja. Wybór rodzaju identyfikatora na początku grupy. Drugi rodzic edytowany w dziale Dzieci, małżonek w dziale Ty.
- [ ] **Step 5:** wszystkie testy → PASS. Commit `Dane podzielone na działy`

### Task 7: Start i kroki 1–3

**Files:** Create `src/ui/start.ts`, `src/ui/steps.ts`; Modify `src/ui/shell.ts`; Test `tests/e2e/steps.spec.ts`

**Interfaces — Consumes:** `VIEWS`, `Session`, `nextStep`, `prevStep`. **Produces:** `renderStart(root, app)`, `renderStep(root, app, step: 1 | 2 | 3)`

- [ ] **Step 1: Testy**
  - `'na starcie nie ma pytania o dane osobowe'`: pod `#/` w pustej aplikacji brak pól Imię, Nazwisko, PESEL, NIP; są `Pierwszy dzień`, `Ostatni dzień`, powód i `Dalej`; widać `Nic nie wysyłamy`
  - `'H-01 H-13 od pustej przeglądarki do PDF'`: kroki 1 → 2 → 3 → 4, PDF jak w dzisiejszym teście
  - `'Dalej działa z brakami'`: przejście pustych kroków dochodzi do druku; po `Wstecz` puste wymagane pola mają opis `Uzupełnij albo zostaw do sprawdzenia na druku`, a przed pierwszym `Dalej` go nie mają
  - `'dziecko powstaje przy pierwszym wpisie'`: samo wejście w krok 2 nie dodaje dziecka
  - `'nowe dziecko: 1 → 2 → druk'` i `'krótka ścieżka: 1 → druk'`
  - `'zasiłek drugiego rodzica jest w kroku 2'`; pytanie o wspólne gospodarstwo widać tylko przy dziecku od 14 lat
  - `'bez daty urodzenia licznik pokazuje liczbę dni'`: `Wybrane dni: 2`
  - `'ostatni dzień idzie za pierwszym'`, drugi okres, zmiana dziecka bez numeru zwolnienia (I10)
- [ ] **Step 2:** uruchom → FAIL
- [ ] **Step 3:** Implementacja według szkicu „B. Krok po kroku”. Nagłówek kroku: `Krok 2 z 4` i co dalej. Teksty startu dosłownie ze szkicu.
- [ ] **Step 4:** wszystkie testy → PASS. Commit `start i kroki`

### Task 8: Klikany druk

**Files:** Create `src/ui/form.ts`, `src/ui/dialog.ts`, `src/ui/create.ts`, `src/styles/form.css`; Modify `src/ui/pdf.ts`; Delete `src/ui/newApplication.ts`; Test `tests/ui/missing.test.ts`, `tests/e2e/form.spec.ts`, `tests/e2e/review.spec.ts`

**Interfaces — Produces:**
```ts
export async function preview(a: FormAnswers): Promise<{ placed: Placed[]; warnings: Warning[] }>;  // pdf.ts, ta sama czcionka co PDF
export const MISSING: ReadonlySet<string>;   // groups.ts: child-missing, field-missing, identity-missing, relationship-missing, answer-missing, period-missing,
                                             // spouse-unanswered, spouse-not-parent, other-relative, parent-incomplete, parent-days, previous-payer-days, household-days
export function missingFields(w: Warning[]): { key: FieldKey; group: Group; label: string }[];  // jedno na grupę; date-invalid liczy się, gdy pole jest puste
export function openGroup(id: GroupId, ctx: FieldContext, back: HTMLElement): void;              // dialog.ts
export async function createPdf(app: App, session: Session): Promise<'done' | 'check' | 'conflict'>; // create.ts
```

- [ ] **Step 1: Testy braków**: każdy kod z `MISSING` prowadzi do istniejącej grupy, także gdy `field` jest `null` (→ `child`); `no-account` i `checksum` nie są brakami
- [ ] **Step 2: Testy `form.spec.ts`**
  - `'każde z 90 pól da się zmienić'`: pętla po `FIELDS`; ustawia wybór, od którego pole zależy, otwiera pole, wpisuje wartość z tabeli w teście i sprawdza, że podgląd tego klucza się zmienił. `spouse.*` na stanie z małżonkiem spoza rodziców
  - `'podgląd równa się PDF'`: teksty przycisków podglądu równają się `answers` w pobranym PDF; także dla nazwy z `'BARDZO DŁUGA NAZWA '.repeat(12)`
  - `'żółte znikają po uzupełnieniu'`; lista braków otwiera okienko; kliknięcie numeru strony ją pokazuje
  - `'zmiana trafia tam, gdzie mówi okienko'`: nazwisko dziecka zmienia Dane; dni tylko wniosek; przy „Popraw” pracodawca zmienia się we wniosku, a `state.payer` nie (C4)
  - `'małżonek będący rodzicem: część pusta z wyjaśnieniem'`; wpisanie małżonka ustawia `marital: 'married', spouseId: null`, a „nie mam małżonka” czyści wpisy
  - `'brak drugiego rodzica: okienko go tworzy i przypisuje dziecku'`
  - `'Sprawdź odpowiedzi pokazuje pięć oświadczeń'`, każde otwiera swoje pole
  - `'Esc i kliknięcie obok zostawiają wpis, fokus wraca na pole'`; fokus nie wychodzi z okienka
  - `'dziecko usunięte w drugiej karcie: druk działa, dziecko na żółto'`
  - `'nazwa przycisku pola'`: `Nazwisko dziecka: KOWALSKA, zmień`
- [ ] **Step 3:** Przenieś pozostałe testy z `app.spec.ts` (H-02, H-04, E-05, E-10, E-15–E-18, E-22, C-01, C-03, C-06, W-11, W-15, F-18, B-15–B-18, H-03, G-11 i „po recenzji”) do `form.spec.ts` i `review.spec.ts`. `F-18` sprawdza przejście do pola zamiast linku. Uruchom → FAIL
- [ ] **Step 4:** Implementacja. Położenie pola w procentach strony: `left = x0/width`, `top = 1 − y1/height`. Pola z `maxLength` rozkładają znaki po równo na szerokości. Krzyżyk w polu wyboru. Obraz strony ma pusty `alt`, bo treść niosą przyciski. Przycisk: `Pobierz PDF`, przy ostrzeżeniach `Pobierz mimo ostrzeżeń: N`; po ucięciu tekstu w ostatniej chwili pyta raz jeszcze (I6).
- [ ] **Step 5:** wszystkie testy → PASS; obejrzyj pięć stron z danymi w obu motywach obok PDF. Commit `klikany druk`

### Task 9: Podpis, pulpit i dni opieki

**Files:** Create `src/ui/sign.ts`, `src/ui/home.ts`, `src/ui/care.ts`; Delete `src/ui/history.ts`; Test `tests/e2e/home.spec.ts`

- [ ] **Step 1: Testy**
  - `'po PDF otwiera się podpis'`: miejscowość, załączniki (W-11), papier i mObywatel; link `https://podpis.mobywatel.gov.pl` z `rel="noopener noreferrer"`; po poprawce `daj mu znać o zmianie`; `Pobierz PDF jeszcze raz` nie dodaje wpisu
  - `'pulpit: dziecko, dni, druk, PDF'` (H-02) i `Dodaj dziecko`
  - `'pasek dni'`: `zostało 55 z 60`, podział na osoby zgodny z `usage`; przy limicie 30 pokazuje 30
  - `'trzy ostatnie wnioski'`, bez zastąpionych; Popraw otwiera krok 4
  - `'niedokończony wniosek: Wróć do niego'`; po utworzeniu PDF znika
  - `'Dni opieki'`: wszystkie dzisiejsze akcje historii, G-11, B-17
- [ ] **Step 2:** uruchom → FAIL
- [ ] **Step 3:** Implementacja według szkicu „C. Pulpit”, z menu u góry jak na pozostałych ekranach. Fakty o mObywatelu z rozdziału 4 projektu.
- [ ] **Step 4:** wszystkie testy → PASS. Commit `pulpit, podpis, dni opieki`

### Task 10: Telefon, klawiatura, offline i dokumenty

**Files:** Modify `src/styles/form.css`, `src/ui/form.ts`, `docs/testy-reczne.md`, `docs/scenariusze.md`, `README.md` (tylko zrzuty i nazwy ekranów; pełna zmiana w etapie 3); Test `tests/e2e/phone.spec.ts`, `tests/e2e/keyboard.spec.ts`, `tests/e2e/privacy.spec.ts`

- [ ] **Step 1: Testy**
  - `'telefon: dotyka się grup'`: poniżej 720 px pod stroną jest lista wszystkich grup, każdy przycisk ≥ 44 px; dotknięcie adresu na druku otwiera adres; okienko przylega do dołu
  - `'Powiększ'`: strona dwa razy szersza, przewija się w ramce, a dokument nie
  - `'sama klawiatura'`: od pustej aplikacji do PDF bez myszy; na druku kolejność pól jak w `GROUPS`
  - `H-10` offline: pamięć zawiera pięć stron druku i `woff2`; bez internetu powstaje PDF
  - `H-11`: na wszystkich adresach zero obcych zapytań
- [ ] **Step 2:** uruchom → FAIL, potem implementacja, potem PASS
- [ ] **Step 3:** W `docs/scenariusze.md` dopisz grupę scenariuszy ekranu z numerami `W-…` lub `H-…` wolnymi w katalogu i użyj ich w nazwach testów z zadań 4–10. W `docs/testy-reczne.md` dodaj: iPhone i Android (okienko z klawiaturą ekranową), czytnik ekranu na druku, podpis w mObywatelu.
- [ ] **Step 4:** `npm run check` → wszystko PASS. Obejrzyj każdy ekran w 1280 i 390 px, jasny i ciemny. Commit `telefon, klawiatura, dokumenty`

## Po zadaniach

- Jedna niezależna recenzja całej gałęzi względem projektu, z naciskiem na Review Focus.
- Wypchnięcie gałęzi, CI na trzech silnikach. Scalenie do `main` i publikacja dopiero po zgodzie użytkownika.
