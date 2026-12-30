# Nowy wygląd i klikany druk – projekt

Etap 1 z trzech po MVP. **Zatwierdzony przez użytkownika 30.12.2026.** Oznaczenia: **[U]** decyzja użytkownika, **[P]** propozycja autora do sprawdzenia.
Szkice: <https://claude.ai/artifact/YUcqjBptSEbZo7ydkHmit7> (prywatne). Stan wyjściowy: `2026-12-30-z15-generator-design.md`; jego reguły liczenia dni i ostrzeżeń obowiązują bez zmian.

## 1. Po co

Pierwszy użytkownik czuł się w aplikacji zagubiony **[U]**:

| Uwaga | Odpowiedź w tym projekcie |
|---|---|
| Aplikacja na dzień dobry chce moich danych | Zaczyna od wyjaśnienia i pytania o dni. O dane prosi w kroku, w którym trafiają na druk. |
| Dane płatnika są nieintuicyjne | Osobny ekran „Pracodawca”, z wyjaśnieniem, że na druku to „płatnik składek” |
| Nie ma informacji ani instrukcji | Opis na starcie, ekran „Jak to działa”, instrukcja podpisu po utworzeniu PDF |
| Nie ma zmiany motywu | Jasny, ciemny albo jak w systemie |
| Wszystko w jednym miejscu | Osobne ekrany z własnymi adresami, dane podzielone na działy |

Do tego „wyklikanie” PDF **[U]**: druk widać na ekranie, a każde pole można kliknąć i zmienić.

## 2. Cele i granice

**Cele:** pierwszy wniosek bez czytania instrukcji; kolejny to dziecko, dni i sprawdzenie druku; każde z 90 pól druku da się zmienić z podglądu.

**Poza tym etapem:** profile, kilku pracodawców, szukanie firm i adresów (etap 2, rozdział 9), README (etap 3), SEO (na samym końcu) **[U]**.

**Czego nie wolno zepsuć:** dane nie wychodzą z przeglądarki; ostrzeżenia nigdy nie blokują; istniejące zapisy i pliki `.z15` działają dalej; strona działa offline.

## 3. Podejścia

| | Układ | Zaleta | Wada |
|---|---|---|---|
| A | Druk na ekranie | widać, co się podpisuje | mały na telefonie, przytłacza za pierwszym razem |
| B | Krok po kroku | nie można się zgubić | wolny przy kolejnych wnioskach |
| C | Pulpit | szybki, gdy dane już są | pusty przy pierwszym wejściu |

**Wybrane [U]: połączenie.** B prowadzi pierwszy raz, C wita przy kolejnych, A kończy obie ścieżki.

Podgląd druku **[P]**: pięć stron szablonu jako gotowe obrazy SVG, a na nich pola HTML ustawione według współrzędnych z `pola-z15.json`. Odrzucone: rysowanie PDF w przeglądarce (pdf.js dokłada duży kod i nie daje wygodnych pól na telefonie) i przepisanie druku na HTML (rozjechałby się z oryginałem).

## 4. Ścieżki i ekrany

```
pierwszy raz:   Start → 1 Dni → 2 Dziecko → 3 Ty i pracodawca → 4 Druk → Podpis
kolejny raz:    Pulpit → [Ola] → 1 Dni ───────────────────────→ 4 Druk → Podpis
nowe dziecko:   Pulpit → [Dodaj dziecko] → 1 Dni → 2 Dziecko → 4 Druk → Podpis
```

Adresy po `#`, żeby działał przycisk Wstecz: `#/`, `#/wniosek/1`…`#/wniosek/4`, `#/podpis`, `#/dni`, `#/dane/ty|dzieci|pracodawca|kopia|wyglad`, `#/pomoc`. Nieznany adres otwiera `#/`. Adres nie zawiera danych.
Menu: Start, Dni opieki, Dane, Jak to działa, obok przycisk motywu.

**Pierwszy raz** znaczy: dane nie są kompletne na tyle, by złożyć wniosek (dzisiejsza funkcja `ready`: jest dziecko i nazwisko wnioskodawcy). Ta sama funkcja wybiera start albo pulpit pod `#/`. Ścieżkę ustala się raz, przy rozpoczęciu wniosku, i zapamiętuje, żeby kroki nie znikały w trakcie wpisywania danych **[P]**.

**Bez dziecka [P]:** wniosek może zacząć się z pustym `childId`. Dziecko powstaje przy pierwszym wpisie w kroku 2. Bez niego druk i „Pobierz PDF” też działają, z ostrzeżeniem.

**Start.** Nagłówek, dwa zdania, „Nic nie wysyłamy”, od razu krok 1, link „Mam już dane, wczytaj plik”, cztery kroki „Jak to działa”.

**Krok 1, Dni.** Dziecko (gdy jest zapisane), okres, „+ kolejny okres”, seria i numer zwolnienia (nieobowiązkowe), chore albo zdrowe. Pod spodem licznik dni i ostrzeżenia o dniach. Dopóki nie ma daty urodzenia dziecka, licznik pokazuje tylko liczbę wybranych dni.

**Krok 2, Dziecko.** Imię, nazwisko, PESEL lub data i dokument, pokrewieństwo, wspólne gospodarstwo, orzeczenie, drugi rodzic (dane albo „nieznany”), domownik, który może się zająć dzieckiem, zasiłek drugiego rodzica w tym roku i jego dni. Pytanie o wspólne gospodarstwo z dzieckiem powyżej 14 lat (`decl.shared`) tylko wtedy, gdy dziecko ma tyle lat.

**Krok 3, Ty i pracodawca.** Dane wnioskodawcy, adres, konto, małżonek; pracodawca; czy zmieniał się w tym roku.

W krokach „Dalej” działa zawsze. Braki widać przy polach dopiero po próbie przejścia, a druk pokaże je na żółto. Dane zapisują się od razu, tak jak dziś.

**Krok 4, Druk.** Rozdział 5.

**Podpis.** Po pobraniu PDF: co dopisać ręcznie (miejscowość), załączniki, potem dwie drogi:
- *na papierze*: wydrukuj, podpisz na stronie 5, zeskanuj wszystkie strony;
- *elektronicznie w mObywatelu*: kroki i link do `podpis.mObywatel.gov.pl`. Potrzebne: pełnoletność, e-dowód, telefon z NFC. Limit 5 plików miesięcznie. Aplikacja nie wysyła pliku, użytkownik wybiera go sam.

Nic pośredniego między papierem a podpisem elektronicznym nie proponujemy **[U]**.

**Pulpit.** Kafelki dzieci z ostatnim okresem, „Dodaj dziecko”, pasek dni w roku z podziałem na osoby, trzy ostatnie wnioski (Popraw, PDF), niedokończony wniosek z przyciskiem „Wróć do niego”.

**Dni opieki.** Dzisiejsza „Historia”: podsumowanie lat, wszystkie wnioski ze wszystkimi obecnymi akcjami, dni spoza aplikacji.

**Dane.** Menu działów i jeden dział naraz: Ty (z małżonkiem), Dzieci (z drugim rodzicem), Pracodawca, Kopia i przenoszenie (z usuwaniem danych), Wygląd.

**Jak to działa.** Do czego służy druk i kto go składa, cztery kroki, gdzie są dane, skąd limity, jak podpisać, czego aplikacja nie robi (nie jest z ZUS, nie wysyła wniosku).

**Niedokończony wniosek [P]**
- Cała sesja (szkic, ścieżka, numer zapisanego wniosku, co poprawia, pracodawca) trzyma się w `sessionStorage` w jednym miejscu. Odświeżenie jej nie kasuje, także w trakcie „Popraw”, więc dni nie policzą się dwa razy.
- Po utworzeniu PDF sesja zostaje, żeby ponowne pobranie nie zrobiło drugiego wniosku, ale pulpit nie pokazuje jej jako niedokończonej. Znika po przejściu na Start, Dni opieki lub Dane i po rozpoczęciu nowego wniosku.
- Nowy wniosek, „Popraw” albo „Użyj ponownie” przy niedokończonym pytają najpierw, czy go porzucić. Tak samo „Zacznij od nowa”.
- „Usuń wszystko” i wczytanie pliku usuwają sesję. Wejście na `#/wniosek/2`–`4` lub `#/podpis` bez sesji otwiera `#/`.
- „Popraw” otwiera od razu krok 4 i zachowuje się jak dziś.

## 5. Klikany druk

```
┌ Wniosek na Olę ─────┐ ┌ [1][2*][3][4][5] ─────────────┐
│ Zostały 2 pola      │ │  obraz strony ZUS             │
│  Okres opieki  s.2  │ │  [FIRMA TESTOWA SP. Z O.O.]   │
│  Orzeczenie    s.2  │ │  [■■■ żółte = puste ■■■]      │
│ Ostrzeżenia (1)     │ │   ↳ okienko z edycją          │
│ Dni: 5 z 60         │ │                               │
│ Data [08.01.2027]   │ │                               │
│ [ Pobierz PDF ]     │ │                               │
└─────────────────────┘ └───────────────────────────────┘
```

- **Podgląd pokazuje to, co trafi do PDF**: wynik `buildAnswers` po dopasowaniu do pól (skracanie, zamiana znaków, wielkość pisma). Dopasowanie wydziela się z `fillForm` do wspólnej funkcji bez zmiany wyników.
- **Żółte** są pola, których brak zgłasza dzisiejszy walidator. Lista braków prowadzi do pola. Pozostałe pola są przezroczyste, a po najechaniu i przy fokusie dostają obwódkę.
- **„Sprawdź odpowiedzi”**: krótka lista oświadczeń wypełnionych za użytkownika (orzeczenie, domownik, wspólne gospodarstwo, zmiana pracodawcy, zasiłek drugiego rodzica), każde z odpowiedzią i przejściem do pola. Podpisuje je jako swoje, więc musi je zobaczyć, także na krótkiej ścieżce. Nie jest żółta i nie blokuje.
- **Kliknięcie** otwiera okienko edycji całej grupy (np. okres; adres; dni drugiego rodzica), z tymi samymi kontrolkami co w krokach. Zmiana widać na druku od razu. Zamykają je „Gotowe”, Esc i kliknięcie obok; fokus wraca na pole.
- **Klawiatura i czytnik ekranu:** każde pole to przycisk z nazwą i wartością, np. „Nazwisko dziecka: Kowalska, zmień”. Kolejność jak na druku.
- **Telefon (poniżej 720 px):** na górze lista braków i „Pobierz PDF”, pod nią strona na szerokość ekranu z przyciskiem „Powiększ” (dwa razy, przewijana w ramce). Okienko edycji wysuwa się od dołu. Pola na druku są za małe dla palca, więc dotyka się całych grup (adres, dziecko, drugi rodzic), a pod stroną jest lista wszystkich części druku z dużymi przyciskami.
- **Pola zależne:** okienko zaczyna się od wyboru, który nimi steruje (NIP / REGON / PESEL / dokument; ma PESEL / nie ma; TAK / NIE). Zmiana wyboru czyści odrzuconą odpowiedź. Krzyżyki przy wierszach dni wynikają z liczb. Gdy drugi rodzic nie jest wpisany, okienko tworzy go w Danych i przypisuje dziecku.

### Gdzie zapisuje się zmiana

| Pola | Zmiana trafia do | Podpis w okienku |
|---|---|---|
| `me.*`, `account`, `child.*` oprócz orzeczenia, osoba `parent.*`, `parent.unknown`, `spouse.none` | Danych | „Zmieni się też w Twoich danych” |
| `payer.*` | Danych; przy poprawianiu wniosku: tylko tego wniosku | j.w. albo „Tylko w tym wniosku” |
| `period`, `child.disability`, `decl.*`, `parent.received`, `parent.days`, `parent.row`, `notes`, `date` | wniosku | „Tylko w tym wniosku” |
| `spouse.*` oprócz `spouse.none`, `rel1.*`, `rel2.*` | wniosku, jako wpis własny | „Tylko w tym wniosku” |

- Orzeczenie dziecka dalej zapamiętuje się z ostatniego utworzonego wniosku, bez pytania **[U]**.
- **Wpisy własne [P]:** aplikacja nie zna małżonka spoza rodziców ani innych krewnych, więc te części druku wypełnia się wprost. Szkic wniosku dostaje nieobowiązkowe `extra: { text, checks }`, a `buildAnswers` dokłada je na końcu, wyłącznie dla kluczy z ostatniego wiersza tabeli. Dni wpisane tutaj nie wchodzą do licznika, okienko mówi o tym i odsyła do „Dni spoza aplikacji”.
- **Małżonek [P]:** „nie mam małżonka” i dane małżonka wykluczają się. Wpisanie danych ustawia w Danych „małżonek inny niż rodzic dziecka”, a zaznaczenie „nie mam” czyści wpisy. Okienko mówi, że zmienia się stan w Danych. Gdy małżonek jest drugim rodzicem dziecka, druk każe zostawić tę część pustą: okienko to wyjaśnia i nie pozwala jej wypełnić, a `buildAnswers` pomija takie wpisy.
- **Następny wniosek na to samo dziecko** przejmuje z ostatniego tylko tożsamość osób z wpisów własnych (imię, nazwisko, PESEL albo data i dokument, pokrewieństwo). Nigdy dni ani TAK/NIE. „Popraw” zachowuje wszystko.
- Ostrzeżenie `spouse-not-parent` znika, gdy są imię, nazwisko, PESEL (albo data i dokument), TAK lub NIE, a przy TAK także dni. `other-relative` znika, gdy to samo i dni ma `rel1` albo `rel2`; `rel2` wymaga też obu pokrewieństw. Wcześniej prowadzą do pierwszego pustego pola: `rel1`, gdy krewny opiekował się tym dzieckiem, inaczej `rel2`.
- Format zapisu zostaje w wersji 1, bo `extra` jest nieobowiązkowe.
- Wnioski już utworzone zachowują treść, która poszła na druk.

**Pobierz PDF** robi to, co dzisiejsze „Utwórz PDF”: zapisuje wniosek w historii, a przy ostrzeżeniach mówi „Pobierz mimo ostrzeżeń: N”. Ponowne pobranie tego samego wniosku go nie dubluje.

## 6. Wygląd

- Kolory: granat `#17213a`, niebieski `#1d3fae` dla głównych akcji, żółty `#ffe27a` wyłącznie jako „tu brakuje / tu jesteś”. Kontrast tekstu co najmniej 4,5:1 w obu motywach.
- Font Figtree z polskimi znakami, dołączony do strony razem z licencją OFL. Nic nie ładuje się z obcych serwerów.
- Strona druku jest biała także w ciemnym motywie, bo pokazuje papier.
- Motyw: przycisk w nagłówku zmienia jasny/ciemny, a „Jak w systemie” wybiera się w Dane → Wygląd. Zapis w `localStorage` pod `z15.theme`, poza plikiem eksportu. Motyw ustawia się przed pierwszym narysowaniem strony, bez mignięcia.
- Szerokość od 320 px bez przewijania w bok (poza powiększonym drukiem). Cele dotyku co najmniej 44 px, poza pojedynczymi polami na druku.

## 7. Technika

- Dalej TypeScript, Vite i własne funkcje DOM, bez frameworka. Reguły w `src/domain`, `src/validators` i `src/pdf` zostają; zmieniają się tylko: `extra`, dwa ostrzeżenia, pusty `childId` i wydzielone dopasowanie tekstu.
- `newApplication.ts` i `data.ts` dzielą się na małe części: router, kroki, podgląd, okienka edycji, działy danych. Kroki, okienka i Dane używają tych samych grup pól.
- Obrazy stron tworzy skrypt z `src/assets/z15.pdf` (`pdftocairo -svg`; razem ok. 330 KB po kompresji) i trafiają do repozytorium. Obok zapisuje się skrót szablonu. Test nie przechodzi, gdy szablon się zmienił, a obrazy nie.
- Obrazy i font wchodzą do pamięci offline.
- Polityka bezpieczeństwa strony zostaje bez wyjątków. Pozycje pól ustawia skrypt przez CSSOM, bo style w atrybutach są zablokowane.

## 8. Testy i kiedy gotowe

Reguły: test najpierw. Przeglądarki i ekrany jak dotąd (Chromium, Firefox, WebKit; komputer i telefon).

1. Pusta aplikacja: na starcie nie ma pytania o dane osobowe, a cała ścieżka kończy się poprawnym PDF.
2. Zapisane dane: pulpit → dziecko → dni → druk → PDF.
3. Każdy z 90 kluczy ma pole na podglądzie i okienko, które go zmienia (po ustawieniu wyboru, od którego zależy); test wylicza klucze z `pola-z15.json`.
4. To, co widać na podglądzie, jest w pobranym PDF.
5. Zmiana w okienku trafia tam, gdzie mówi tabela z rozdziału 5; przy „Popraw” dane pracodawcy zostają nietknięte.
6. `extra`: trafia do PDF, wyklucza się z `spouse.none`, przeżywa eksport i import, stare zapisy bez niego działają.
7. Wstecz, odświeżenie w środku kroku, „Zacznij od nowa”, zmiana dziecka w trakcie.
8. Motyw: trzy ustawienia, zapamiętanie, brak mignięcia, kontrast.
9. Sama klawiatura przechodzi całą ścieżkę. Na 320 px nic nie wystaje.
10. Test prywatności: nadal żadnych zapytań poza własną stronę.
11. Dotychczasowe testy jednostkowe przechodzą, a testy ścieżek są przepisane na nowe ekrany z zachowaniem tego, co sprawdzały.

Gotowe, gdy to przechodzi, a użytkownik przeszedł obie ścieżki na własnym komputerze i telefonie.

## 9. Etap 2: ustalenia na później

Osobny projekt. Zapisane, żeby etap 1 go nie utrudnił.

- **Profile:** Adam i Ewa w jednej aplikacji, wspólne dzieci i dni; przełączenie profilu zamienia wnioskodawcę z drugim rodzicem.
- **Kilku pracodawców:** lista z domyślnym, wybór przy wniosku. Dwa etaty to dwa wnioski, a dni liczą się raz.
- **Szukanie pracodawcy po nazwie albo NIP [U]**, jedno pole. Sprawdzone z przeglądarki 30.12.2026:

| Źródło | Szuka po | Obejmuje | Uwagi |
|---|---|---|---|
| GLEIF | nazwie | ok. 44 tys. polskich firm i instytucji z numerem LEI | bez klucza; pasują całe słowa, nie początek słowa |
| KRS (`api-krs.ms.gov.pl`) | numerze KRS | spółki, fundacje | bez klucza; daje NIP firmie znalezionej w GLEIF |
| Wykaz podatników VAT | NIP | także małe firmy | bez klucza; 100 wyszukiwań na dobę |
| CEIDG (Biznes.gov.pl) | nazwie i NIP | jednoosobowe działalności | wymaga tokena i nie wpuszcza zapytań ze stron (brak CORS, sprawdzone); najwyżej opcja dla chętnych przez własnego pośrednika |

  Nazwa: GLEIF, potem KRS po NIP. Brak wyniku: podpowiedź „wpisz NIP z paska wypłaty”. Zawsze można wpisać ręcznie. Zapytanie idzie dopiero po „Szukaj” i zawiera tylko wpisany tekst.
- **Adresy:** GUGiK (`services.gugik.gov.pl/uug/`), bez klucza. Wysyłany jest wpisany adres, więc funkcja jest dobrowolna i opisana.

## 10. Zostawione wykonawcy

Nazwy plików, dokładne odstępy, ikony, drobne teksty, animacje (z poszanowaniem ustawienia ograniczonego ruchu), podział pól na grupy edycji.
