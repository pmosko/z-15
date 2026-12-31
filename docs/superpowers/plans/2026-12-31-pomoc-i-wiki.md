# Pomoc z wyszukiwaniem, FAQ i wiki: plan prac

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rodzic znajduje odpowiedź na stronie, przy ostrzeżeniu widzi, dlaczego się pojawiło, a wiki opisuje projekt osobom z zewnątrz.

**Architecture:** Baza pytań to dane w `src/help/`, po jednym pliku na język, doładowywane dopiero przy otwarciu pomocy. Czysta funkcja szukania nie zna DOM. Skrypt w Node czyta tę samą bazę i podmienia FAQ w trzech stronach poradnika. Wiki to Markdown w `docs/wiki/`, kopiowany przez Actions.

**Tech Stack:** jak dotąd (TypeScript strict, Vite, Vitest, Playwright). Bez nowych zależności.

**Spec:** `docs/superpowers/specs/2026-12-31-pomoc-i-wiki-design.md`

## Global Constraints

- Szukany tekst nie wychodzi z przeglądarki, nie trafia do adresu ani do pamięci. CSP bez zmian.
- Odpowiedź ma najwyżej 60 słów i zaczyna się od wniosku. Scenariusz z ◐ albo ? wymaga `sure: false`.
- Liczby limitów i wieku pochodzą z `LIMITS` i `AGE`, nigdy z tekstu.
- Ostrzeżenia nadal nic nie blokują. 320 px bez przewijania w bok, cele dotyku ≥ 44 px, kontrast ≥ 4,5:1.
- Testy bez prawdziwych danych. Commit po każdym zadaniu, gałąź `2026-12-31-pomoc-i-wiki`.

## Review Focus

1. Zapytanie bez polskich znaków i z odmianą („zamkniete przedszkola”) daje właściwą odpowiedź. → Zadanie 2
2. Zapytanie z samych krótkich słów („a do i”) albo znaków `<>&` pokazuje zwykły brak wyniku. → Zadanie 2
3. Stary lub błędny adres `#/pomoc/nie-ma-takiego` otwiera pomoc bez błędu. → Zadanie 3
4. „Dlaczego?” w okienku edycji: Esc zamyka tylko odpowiedź, a wpisane dane zostają. → Zadanie 4
5. Pierwsze otwarcie pomocy bez internetu działa, bo pliki bazy są w pamięci offline. → Zadanie 3

---

## Część A

### Task 1: Baza pytań

**Files:** Create `src/help/index.ts`, `src/help/{pl,en,uk}.ts`; Test `tests/help/base.test.ts`

**Produces:**
```ts
export type Topic = 'kto' | 'dni' | 'rodzina' | 'praca' | 'zwolnienie' | 'daty' | 'podpis' | 'strona';
export interface Entry { id: string; topic: Topic; scenarios: string[]; codes: string[]; source: string; checkedAt: IsoDate; sure: boolean; top?: boolean }
export interface Words { q: string; a: string; find: string }            // find: słowa kluczowe po spacji
export const ENTRIES: readonly Entry[];                                  // 32 pozycje
export const loadHelp: (l: Lang) => Promise<Record<string, Words>>;
export const fill: (text: string) => string;                             // {total} {healthy} {sick} {older} {disabled} → LIMITS, AGE
```

- [ ] Testy: 32 pozycje; `id` pasuje do `/^[a-z-]+$/` i się nie powtarza; ten sam zestaw `id` w trzech językach; `a` ≤ 60 słów; każdy numer z `scenarios` jest w `docs/scenariusze.md`; `sure: true` tylko wtedy, gdy żaden z tych scenariuszy nie ma ◐ ani ?; każdy kod z `codes` występuje w `src/validators`, a jeden kod wskazuje jedną pozycję; `top` ma dokładnie 10; po `fill` nie zostaje `{`; tekst nie zawiera wpisanych na stałe „60 dni”, „14 lat”, „8 lat”, „30 dni”, „14 dni”.
- [ ] `npx vitest run tests/help` → FAIL (brak modułu).
- [ ] Treść po polsku z tabeli w projekcie; źródła z `docs/badania/weryfikacja-tekstu.md` i `docs/badania/przepisy.md`. Potem angielski i ukraiński.
- [ ] Osobny recenzent sprawdza polską treść z tekstem ustawy i zgłasza tylko błędy merytoryczne. Poprawki.
- [ ] Testy → PASS. Commit.

### Task 2: Szukanie

**Files:** Create `src/help/search.ts`; Test `tests/help/search.test.ts`

**Consumes:** `Entry`, `Words`. **Produces:** `search(query: string, entries: readonly Entry[], words: Record<string, Words>): string[]` (same `id`, od najlepszego)

- [ ] Testy: 40 zapytań rodzica z oczekiwanym `id`: 30 na pierwszym miejscu, 10 w pierwszej trójce. Do tego: „zamkniete przedszkola” = „zamknięte przedszkole”; „przeczkole” trafia mimo literówki; `''`, `'a do i'`, `'<>&'`, `'rower'` → `[]`; ten sam wynik przy każdym uruchomieniu.
- [ ] FAIL → implementacja. Normalizacja: małe litery, `ł`→`l`, NFD bez znaków łączących, słowa ≥ 3 znaków oraz liczby. Trafienie słowa: równe 4, wspólny początek (krótsze słowo minus 2 znaki, co najmniej 4) 3, jedna literówka przy długości ≥ 6 daje 1. Wagi: pytanie ×3, `find` ×2, odpowiedź ×1. Wynik wymaga trafienia co najmniej połowy słów. Remis rozstrzyga kolejność w bazie.
- [ ] PASS. Commit.

### Task 3: Ekran pomocy

**Files:** Create `src/ui/helpSearch.ts`; Modify `src/ui/help.ts`, `src/ui/router.ts`, `src/i18n/*`, `src/styles/base.css`; Test `tests/ui/router.test.ts`, `tests/e2e/help.spec.ts`

**Produces:** `Route` dla `help` z polem `entry?: string`; `helpEntry(id: string): Promise<HTMLElement>` (odpowiedź, podstawa, data, a przy `sure: false` zdanie o kadrach)

- [ ] Test routera: `#/pomoc/zamkniete-przedszkole` ↔ `{ page: 'help', entry: 'zamkniete-przedszkole' }`; niedozwolone znaki → `{ page: 'help' }`.
- [ ] Scenariusz **H-43** w katalogu i e2e: wpisanie „przedszkole” pokazuje właściwą odpowiedź na górze; żadne zapytanie nie wychodzi, a adres się nie zmienia; „rower” pokazuje brak odpowiedzi z linkiem do ZUS; adres pytania otwiera je rozwinięte; nieznany adres otwiera pomoc; działa po `setOffline(true)`; 320 px; klawiatura; liczba wyników ogłaszana w `role=status`.
- [ ] FAIL → implementacja. Pytania to `<details>`. Z `help.ts` znikają „Ile dni przysługuje?” i „Skąd ostrzeżenia?”.
- [ ] PASS, `npm test`, zrzuty pl/en/uk na komputerze i telefonie obejrzane. Commit.

## Część B

### Task 4: „Dlaczego?” przy ostrzeżeniu

**Files:** Modify `src/ui/check.ts` (`warningItem`), `src/ui/dialog.ts`, `src/help/index.ts`; Test `tests/e2e/help.spec.ts`

**Consumes:** `helpEntry`. **Produces:** `entryFor(code: string): string | null`; `explain(id: string): void`

- [ ] Scenariusz **H-44** i e2e: ostrzeżenie o przekroczonym limicie ma „Dlaczego?”, otwiera odpowiedź o limicie, Esc wraca fokusem na przycisk, a wniosek jest bez zmian; to samo wewnątrz okienka edycji zamyka tylko odpowiedź; ostrzeżenie `date-order` nie ma przycisku.
- [ ] FAIL → implementacja → PASS. Commit.

### Task 5: Poradnik z tej samej bazy

**Files:** Create `scripts/guides.mjs`; Modify `poradnik/index.html`, `en/index.html`, `uk/index.html` (znaczniki `<!-- faq -->` … `<!-- /faq -->` i blok JSON-LD), `package.json`; Test `tests/scripts/guides.test.ts`

**Produces:** `npm run guides` (zapisuje), `renderFaq(entries, words): { html: string; jsonLd: object }`

- [ ] Testy: 10 pytań `top` w każdym języku; `<` i `&` w treści są zamieniane na encje; pliki w repozytorium są identyczne z wynikiem skryptu.
- [ ] FAIL → implementacja → `npm run guides` → PASS, `guide.spec.ts` PASS. Commit.

## Część C

### Task 6: Wiki

**Files:** Create `docs/wiki/{Home,Jak-liczymy-dni,Skąd-ostrzeżenia,Dane-i-prywatność,Nowy-wzór-druku,Jak-pomóc,English,_Sidebar}.md`, `scripts/wiki.mjs`; Modify `.github/workflows/pages.yml`, `README.md`, `docs/plany.md`; Test `tests/scripts/wiki.test.ts`

- [ ] Testy: każdy link między stronami prowadzi do istniejącej; każdy kod ostrzeżenia z `src/validators` jest na stronie „Skąd ostrzeżenia”; liczby limitów zgodne z `LIMITS`; każda strona mówi, że źródłem jest `docs/wiki/`.
- [ ] FAIL → treść → PASS.
- [ ] Zadanie `wiki` w `pages.yml`: tylko `main`, po `deploy`, `permissions: { contents: write }` tylko w tym zadaniu; klonuje `z-15.wiki.git` tokenem Actions, kopiuje pliki i wysyła, gdy coś się zmieniło. Gdy wiki jeszcze nie istnieje, kończy się powodzeniem z komunikatem, co kliknąć.
- [ ] Commit.

### Task 7: Zamknięcie

- [ ] `docs/plany.md`: zrobione pozycje usunięte. README: link do wiki.
- [ ] Niezależna recenzja całej gałęzi na najmocniejszym modelu; poprawki z testem.
- [ ] Pełne CI w trzech silnikach. Pytanie do użytkownika o publikację.
- [ ] Po zgodzie: sprawdzenie na żywej stronie i w wiki.
