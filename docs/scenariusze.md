# Z-15 – katalog scenariuszy

Aktualny dla wersji 1.9.0 (01.01.2027). Sprawdzony w pełnym tekście ustawy (`badania/weryfikacja-tekstu.md`) i po niezależnej recenzji (`badania/recenzja.md`). Podstawa testów aplikacji. Wszystkie osoby i daty są zmyślone.
Źródła szczegółowe: `badania/druk.md` (D-…), `badania/przepisy.md` (P-…), `badania/praktyka.md` (S-…, V-…).

## Jak czytać

**Wzór bazowy (WB).** Rodzice są małżeństwem, chore dziecko 5 lat bez orzeczenia, wszyscy mają PESEL, płatnik ma NIP, w tym roku nikt nie brał zasiłku, użytkownik wybrał orzeczenie NIE. Na druku:
- str. 1: PESEL, imię, nazwisko, adres; data urodzenia, dokument i państwo puste
- str. 2: NIP i nazwa płatnika; REGON, PESEL i dokument płatnika puste; konto; okres; dane dziecka; orzeczenie NIE
- str. 3: pkt 1 NIE, pkt 2 NIE, pkt 3 „nie zmieniałem”; drugi rodzic z danymi i odpowiedzią NIE
- str. 4: cała pusta; str. 5: tylko data

Tabele podają **różnice** względem WB. Wiersze dni: **a** (do 8 lat / chore do 14), **b** (chore od 14 lat, inny członek rodziny), **c** (niepełnosprawne: zdrowe 8–18, chore 14–18).

**Test:** R reguła · V walidator · P zawartość PDF · E cała ścieżka w przeglądarce · Rę ręcznie
**Pewność:** ✔ potwierdzone w źródle · ● decyzja projektowa · ◐ przyjęta interpretacja, test ma to w opisie · ? nierozstrzygnięte: aplikacja najwyżej ostrzega, bez twardego testu wyniku
**Działa:** tak – strona to obsługuje i pilnuje tego test · nie – nie obsługujemy, a pomoc odsyła do pustego druku ZUS. `npm run guards` zgłasza „tak” bez testu i „nie”, które już ma test.

## Reguły wspólne dla wszystkich scenariuszy

1. **Limit** liczy cały rok kalendarzowy opieki, niezależnie od kolejności wpisywania.
2. **Dni na druku** (drugi rodzic, poprzedni płatnik) to dni z roku opieki przypadające do daty wniosku włącznie (◐).
3. **Ten sam dzień jednego opiekuna** liczy się raz w każdym wierszu i raz w sumie. Dzieci w różnych wierszach w tym samym dniu: 1 w a, 1 w b, 1 w sumie (◐).
4. **Dni bez podstawy** (np. zdrowe 9 lat bez orzeczenia) nie wchodzą do żadnego wiersza; aplikacja ostrzega.
5. **Pkt 2** wynika z danych dziecka, jeśli choć jeden dzień opieki przypada od 14. urodzin. Wcześniej NIE.
6. **Powód opieki** (chore albo zdrowe dziecko) wynika z pierwszego pytania kreatora, a przy kolejnym wniosku stoi pod dniami. Domyślnie „chore”. Dokładniejszego powodu aplikacja nie zapisuje: pyta o niego dopiero po pobraniu PDF, żeby wskazać załącznik.
7. **Zapis:** jeden dzień `07.01.2027`, okres `07.01.2027–13.01.2027`, kilka po średniku. Liczba dni bez zera z przodu, wyśrodkowana w ramce.
8. **Zbyt długi tekst:** ostrzeżenie, a na druku mniejsza czcionka, najmniej 6 pt. Jeśli nadal się nie mieści, zostaje tyle całych słów, ile wejdzie, a ostrzeżenie mówi, co wypadło.

## A. Dane osób i płatnika

| ID | Sytuacja | Oczekiwane | Test | Pewn. | Działa | Źródła |
|---|---|---|---|---|---|---|
| A-01 | Wzór bazowy | dokładnie WB, 5 stron | P E | ✔, pkt 2 ◐ | tak | D-01, D-06, D-49 |
| A-02 | Imię, nazwisko i ulica z ĄĆĘŁŃÓŚŹŻ | litery widoczne i czytelne w tekście PDF | P Rę | ✔ | tak | projekt |
| A-03 | **Nazwisko i stopień pokrewieństwa** dziecka: KOWALSKA, CÓRKA | KOWALSKA przy napisie „Nazwisko”, CÓRKA przy „Stopień pokrewieństwa” (nazwy pól ZUS są zamienione) | P | ✔ | tak | druk.md 4.1 |
| A-04 | Wnioskodawca bez PESEL | data urodzenia i dokument, PESEL pusty | P V | ✔ | tak | D-02 |
| A-05 | Dziecko bez PESEL | jw. dla dziecka; wiek liczony z daty | P R | ✔ | tak | D-19, S-51 |
| A-06 | Drugi rodzic bez PESEL | jw. dla rodzica | P | ✔ | tak | D-42 |
| A-07 | Jest PESEL i zapisany stary dokument | na druku tylko PESEL | P | ✔ | tak | V-06 |
| A-08 | Brak PESEL i brak daty lub dokumentu | ostrzeżenie, PDF powstaje | V | ✔ | tak | V-05 |
| A-09 | Płatnik bez NIP, z REGON 9 albo 14 cyfr | REGON, NIP pusty | P V | ✔ | tak | D-07 |
| A-10 | Płatnik tylko z PESEL | PESEL płatnika | P | ✔ | tak | D-08 |
| A-11 | Płatnik tylko z dokumentem | dokument płatnika | P | ✔ | tak | D-09 |
| A-12 | Błędna suma PESEL, NIP, REGON lub konta | ostrzeżenie przy polu; wartość zostaje na druku | V | ✔ | tak | V-01, V-02 |
| A-13 | Konto z „PL” i spacjami | na druku 26 cyfr | R P | ✔ | tak | druk.md 4.8 |
| A-14 | Konto składkowe ZUS (`60000002` od 3. cyfry) | ostrzeżenie | V | ✔ | tak | V-02 |
| A-15 | Brak konta | pole puste; informacja o przekazie pocztowym | P V | ✔ | tak | D-11 |
| A-16 | Konto zagraniczne | ostrzeżenie: nie mieści się w polu | V | ✔ | tak | D-12 |
| A-17 | Adres za granicą | państwo wpisane; kod w innym formacie bez ostrzeżenia | P V | ✔ państwo, ◐ kod | tak | D-04 |
| A-18 | Adres polski, kod `43100` | ostrzeżenie o formacie | V | ✔ | tak | V-03 |
| A-27 | Telefon: 9 cyfr, `+48`, zagraniczny z `+`, za krótki, za długi | ostrzeżenie tylko przy złej długości | V | ✔ | tak | zgłoszenie z 01.01.2027 |
| A-19 | Bez numeru lokalu lub telefonu | pola puste, bez ostrzeżenia | P V | ✔ | tak | D-03, D-05 |
| A-20 | Tekst dłuższy niż pole (np. nazwa płatnika) | reguła 8 | V P | ● | tak | V-28 |
| A-21 | Z numerem lokalu i telefonem | oba wpisane | P | ✔ | tak | D-05 |
| A-22 | PESEL dziecka urodzonego po 1999 r. (miesiąc +20) | wiek policzony poprawnie | R | ✔ | tak | recenzja |
| A-23 | Pusty stopień pokrewieństwa | ostrzeżenie | V | ✔ | tak | V-31 |
| A-24 | Uwagi z treścią | tekst na str. 5 | P | ✔ | tak | D-71 |
| A-25 | **Każde z 90 pól** dostaje inną wartość | każda wartość leży przy właściwym napisie | P | ✔ | tak | recenzja |
| A-26 | Zmiana adresu, konta lub płatnika | nowy wniosek ma nowe dane, historia stare | R E | ● | tak | recenzja |

## B. Okres i data wniosku

| ID | Sytuacja | Oczekiwane | Test | Pewn. | Działa | Źródła |
|---|---|---|---|---|---|---|
| B-01 | Jeden dzień 07.01.2027 | `07.01.2027`; 1 dzień | R P | ✔ | tak | S-01 |
| B-02 | Okres 07–13.01.2027 | `07.01.2027–13.01.2027`; 7 dni | R P | ✔ | tak | D-13 |
| B-03 | Dwa okresy: 07.01 i 14–15.01 | oba w jednym polu, rozdzielone średnikiem; 3 dni | R P | ◐ zapis | tak | S-02 |
| B-04 | Z numerem zwolnienia / bez numeru | numer za okresem / sam okres, bez ostrzeżenia | P V | ✔ | tak | D-15, P-77 |
| B-05 | Piątek–poniedziałek 08–11.01.2027 | 4 dni | R | ✔ | tak | P-50 |
| B-06 | Osobno pt 08.01 i pn 11.01 | 2 dni | R | ◐ | tak | P-51 |
| B-07 | Koniec przed początkiem | ostrzeżenie; 0 dni | V | ● | tak | projekt |
| B-08 | Okres nachodzi na inny wniosek na to samo dziecko | ostrzeżenie; dni liczone raz | V R | ◐ | tak | V-22 |
| B-09 | Okres styka się z poprzednim na to samo dziecko | informacja: nowy wniosek może być zbędny | V | ✔ | tak | S-04 |
| B-10 | Więcej okresów, niż mieści pole | reguła 8 | V P | ● | tak | V-28 |
| B-11 | Podpis 08.01, opieka do 13.01 | data 08.01; bez ostrzeżenia | P V | ◐ | tak | S-07 |
| B-12 | Data wniosku przed początkiem opieki albo w przyszłości | ostrzeżenie | V | ◐ | tak | V-24 |
| B-13 | Opieka 01–08.07.2026, wniosek 05.01.2027 | odpowiedzi i licznik za 2026; ostrzeżenie, że zostało mniej niż 30 dni (termin 08.01.2027) | R V | ✔ termin, ◐ odpowiedzi | tak | S-12, P-72 |
| B-14 | Ta sama opieka, wniosek 08.01.2027 / 09.01.2027 | jeszcze w terminie / ostrzeżenie „po terminie” | V | ✔ art. 67 | tak | S-13 |
| B-15 | Poprawiony wniosek zastępuje wcześniejszy | dni liczone raz; stary oznaczony jako zastąpiony | R E | ◐ | tak | S-09 |
| B-16 | „Pobierz PDF” drugi raz po poprawce | jeden wpis w historii, dni raz | R E | ● | tak | recenzja |
| B-17 | Usunięcie wniosku z historii | licznik i odpowiedzi przeliczone | R E | ● | tak | recenzja |
| B-18 | Dziecko wyzdrowiało, okres skrócony z 5 do 3 dni | wpis poprawiony, licznik 3; przypomnienie o zgłoszeniu zmiany płatnikowi | R E | ✔ obowiązek, ◐ sposób | tak | S-08 |
| B-19 | Data domyślna o 00:30 czasu polskiego | dzień lokalny, nie UTC | R | ● | tak | recenzja |

## C. Przełom roku

| ID | Sytuacja | Oczekiwane | Test | Pewn. | Działa | Źródła |
|---|---|---|---|---|---|---|
| C-01 | Drugi rodzic brał 5 dni w grudniu, wniosek na styczeń | drugi rodzic NIE; licznik 0 | R P E | ✔ licznik, ◐ odpowiedź | tak | S-67, P-41 |
| C-02 | Jeden wniosek 28.12.2026–03.01.2027 | ostrzeżenie; 4 dni do 2026, 3 do 2027; odpowiedzi za 2026 | R V | ✔ dni, ◐ odpowiedzi | tak | P-41, S-11 |
| C-03 | To samo podzielone na dwa wnioski | każdy z odpowiedziami swojego roku | R E | ◐ | tak | S-10 |
| C-04 | W 2026 wykorzystano 58 dni, opieka 28.12–03.01 | w 2026 2 dni w limicie i 2 ponad; w 2027 3 dni bez ostrzeżenia | R V | ◐ | tak | przepisy.md 3 |
| C-05 | Zmiana pracodawcy w 2026, wniosek w 2027 | pkt 3 „nie zmieniałem” | R P | ✔ | tak | S-59 |
| C-06 | Zmiana pracodawcy w marcu 2027, kolejne wnioski w maju i lipcu | pkt 3 pamięta zmianę do 31.12.2027 | R E | ◐ | tak | recenzja |
| C-07 | Nowy pracodawca od 01.01.2027 | aplikacja pyta zamiast zgadywać | V | ? | tak | recenzja |

## W. Wiek i rodzaj opieki

Wiek liczony osobno dla każdego dnia. Dzień urodzin należy już do starszej grupy (✔ art. 112 KC). Nie wiadomo tylko, jak ZUS technicznie dzieli jedno zwolnienie.

| ID | Sytuacja | Oczekiwane | Test | Pewn. | Działa | Źródła |
|---|---|---|---|---|---|---|
| W-01 | Chore, dzień przed 14. urodzinami | wiersz a | R | ✔ | tak | P-01 |
| W-02 | Chore, dzień 14. urodzin | wiersz b; pkt 2 wg danych dziecka; ostrzeżenie | R V | ✔ | tak | P-08, rp.pl 2013 |
| W-03 | Urodzone 15.03.2013, opieka 12–18.03.2027 | 3 dni a i 4 dni b; pkt 2 wg danych; ostrzeżenie | R V | ✔ data, ◐ podział | tak | przepisy.md 3 |
| W-19 | Urodzone 22.07.1999, opieka 17.07–05.08.2013 | a: 5 dni; b: 15 dni, z tego 14 w limicie i 1 ponad | R | ◐ przykład z „Rzeczpospolitej” | tak | recenzja |
| W-04 | Chore 15 lat, wspólne gospodarstwo TAK | pkt 2 TAK; wiersz b, limit 14 | R P | ✔ | tak | S-23 |
| W-05 | Chore 15 lat bez orzeczenia, wspólne gospodarstwo NIE | pkt 2 NIE; ostrzeżenie o możliwym braku prawa | V P | ✔ | tak | D-31, V-16 |
| W-06 | Dziecko poniżej 14 lat, pkt 2 zmieniony na TAK | ostrzeżenie, wpis zostaje | V | ◐ | tak | V-17 |
| W-07 | Chore z orzeczeniem, 6 lat | orzeczenie TAK; wiersz a, limit 60 | R P | ✔ | tak | S-34 |
| W-08 | Chore z orzeczeniem, 15 lat | wiersz c, limit 30; pkt 2 wg danych | R P | ✔ | tak | P-09 |
| W-09 | Z orzeczeniem 10 lat, przełącznik „zdrowe” | wiersz c, limit 30 | R | ✔ | tak | P-10 |
| W-10 | Chore, z orzeczeniem, dzień 18. urodzin | wiersz b; pkt 2 wg danych; ostrzeżenie | R V | ✔ | tak | P-13 |
| W-11 | Zamknięte przedszkole, zdrowe 5 lat | wiersz a; okres bez numeru zwolnienia; przypomnienie o oświadczeniu | R P | ✔ | tak | S-26 |
| W-12 | Zdrowe 9 lat bez orzeczenia | ostrzeżenie o braku podstawy; reguła 4 | V R | ✔ | tak | P-07 |
| W-13 | Zdrowe bez orzeczenia, dzień 8. urodzin | ostrzeżenie; reguła 4 | V R | ✔ | tak | przepisy.md 3 |
| W-14 | Urodzone 29.02.2012, opieka 27.02–02.03.2026 | aplikacja działa i ostrzega o granicy wieku; podziału dni test nie sprawdza | V | ? | tak | recenzja |
| W-15 | Niania lub dzienny opiekun chory, szpital lub poród rodzica, izolacja | druk jak W-11, inne załączniki w przypomnieniu | R | ✔ | tak | S-29, S-31, S-32 |
| W-16 | Noworodek, matka w szpitalu (dodatkowe 56 dni) | dni poza limitem i poza liczbą dni na druku | R | ✔ | nie | P-45, P-48 |
| W-17 | Noworodek, dodatkowe 56 dni | kreator rozpoznaje go w pierwszym pytaniu i razem z pomocą odsyła do pustego druku ZUS | R E | ? | tak | S-40 |
| W-18 | Pełnoletnie dziecko, rodzic, teść, małżonek, wnuk | „Ktoś inny z rodziny”: wiersz b, limit 14, pkt 2 TAK; orzeczenie i drugi rodzic puste | R P E | ✔ prawo, ◐ puste części | tak | P-13, S-25, S-49 |
| W-20 | Opieka nad małżonkiem | strona 4: jego dane drugi raz, bez uwagi o powtórzonym numerze PESEL | P V E | ✔ | tak | druk, str. 4 |
| W-21 | Opieka nad rodzicem, a małżonek to drugi rodzic dziecka | strona 4: małżonek z Danych i jego dni z historii; strona 3 bez drugiego rodzica | R P E | ✔ | tak | druk, str. 3–4 |
| W-22 | Opieka nad rodzicem, a drugi rodzic dziecka bez ślubu brał zasiłek | ostrzeżenie, że trzeba go wpisać na stronie 4 lub 5; jego dni liczą się raz | R V | ◐ | tak | druk, str. 5 |
| W-23 | Niepełnoletnie dziecko wpisane jako „ktoś inny” | ostrzeżenie | V | ✔ | tak | P-01, P-09 |
| W-24 | Osoba pod opieką nie mieszka z wnioskodawcą | pkt 2 NIE i ostrzeżenie o braku prawa | V P | ✔ | tak | art. 32 ust. 2 |

## E. Oświadczenia (str. 3)

| ID | Sytuacja | Oczekiwane | Test | Pewn. | Działa | Źródła |
|---|---|---|---|---|---|---|
| E-01 | Domownik nie może | pkt 1 NIE, pole dni puste | P | ✔ | tak | D-25 |
| E-02 | Domownik może 09.01 | TAK i data | P | ✔ | tak | S-54 |
| E-03 | TAK bez dat | ostrzeżenie | V | ✔ | tak | V-08 |
| E-04 | TAK, daty poza okresem opieki | ostrzeżenie | V | ◐ | tak | V-08 |
| E-05 | TAK, potem zmiana na NIE | daty znikają z druku | P E | ✔ | tak | R10 druku |
| E-06 | TAK, **chore** dziecko do 2 lat | informacja, że to nie odbiera prawa | V | ✔ | tak | P-21 |
| E-07 | TAK, dziecko od 2 lat | ostrzeżenie o ryzyku odmowy za te dni | V | ✔ warunek, ◐ „za te dni” | tak | P-20, P-23 |
| E-08 | 2. urodziny w trakcie opieki, domownik TAK | ostrzeżenie o części okresu | V | ◐ | tak | S-19 |
| E-09 | Nie zmieniałem płatnika | tylko to pole | P | ✔ | tak | D-33 |
| E-10 | Zmiana, bez zasiłku u poprzedniego | NIE; objaśnienie różnicy na ekranie | P E | ✔ | tak | S-58 |
| E-11 | Zmiana, 4 dni w wierszu a | TAK, wiersz a, 4 | P | ✔ | tak | S-57 |
| E-12 | Zmiana, dni w kilku wierszach (a 4, b 2) | oba wiersze z liczbami | P | ✔ | tak | D-38 |
| E-13 | Zmiana TAK bez dni | ostrzeżenie | V | ✔ | tak | V-09 |
| E-14 | Historia: u poprzedniego płatnika a 4; pkt 3 a 4; nowy wniosek a 5 | licznik 9, nie 13 | R | ◐ | tak | przepisy.md 5.9 |
| E-15 | Orzeczenie: pierwszy wniosek na dziecko | pole puste na ekranie i ostrzeżenie do czasu wyboru | V E | ● | tak | projekt [U] |
| E-16 | Orzeczenie: kolejny wniosek | podpowiedziana ostatnia odpowiedź | R E | ● | tak | projekt [U] |
| E-17 | Orzeczenie zmienione względem poprzedniego | ostrzeżenie; nowa odpowiedź zapamiętana | V R | ● | tak | projekt [U] |
| E-18 | Orzeczenie nadal puste przy tworzeniu PDF | PDF powstaje, oba pola puste | V P | ● | tak | projekt [U] |
| E-19 | Dwóch pracodawców jednocześnie | dwa wnioski różniące się płatnikiem; dni liczone raz | R E | ◐ | tak | S-56 |
| E-20 | TAK, **zdrowe** dziecko do 2 lat | ostrzeżenie jak w E-07 | V | ◐ | tak | P-22 |
| E-21 | Domownik może przez cały okres | TAK i daty; ostrzeżenie | V P | ✔ | tak | D-27 |
| E-22 | Kto nie liczy się jako domownik (chory, po nocnej zmianie, prowadzi firmę…) | objaśnienie przy pytaniu | E | ✔ | tak | D-29 |
| E-23 | Puste pkt 1, 2, 3 lub odpowiedź o drugim rodzicu | ostrzeżenie o każdym; PDF powstaje | V | ✔ | tak | V-07 |
| E-24 | Zmiana, dni w wierszu c (3) oraz a+b+c | właściwe wiersze i liczby | P | ✔ | tak | D-37, D-38 |

## F. Drugi rodzic i małżonek

| ID | Sytuacja | Oczekiwane | Test | Pewn. | Działa | Źródła |
|---|---|---|---|---|---|---|
| F-01 | Małżonek jest drugim rodzicem | str. 3 dane; sekcja małżonka cała pusta | P | ✔ | tak | D-49 |
| F-02 | Rodzice bez ślubu, wnioskodawca bez małżonka | str. 3 dane; str. 4 „nie mam małżonka” | P E | ✔ pole, ◐ kiedy | tak | D-50 |
| F-03 | Drugi rodzic nieznany, brak małżonka | str. 3 tylko „nieznany”; str. 4 „nie mam małżonka” | P E | ✔, małżonek ◐ | tak | D-40 |
| F-04 | „Nieznany” zaznaczony, a dane rodzica zapisane | dane i dni nie trafiają na druk | P | ✔ | tak | V-12 |
| F-05 | Małżonek nie jest rodzicem dziecka | obie sekcje z danymi | P | ✔ | tak | D-51, S-47 |
| F-06 | Wnioskuje ojczym lub macocha | pokrewieństwo „pasierb”; objaśnienie, kogo wpisać jako drugiego rodzica | E | ? | tak | P-84 |
| F-07 | Drugi rodzic nie żyje | aplikacja nie zaznacza sama „nieznany”; radzi zapytać płatnika | V | ? | tak | P-87 |
| F-08 | Drugi rodzic nie brał | NIE, wiersze puste | P | ✔ | tak | D-43 |
| F-09 | Brał 3 dni na to samo dziecko | TAK, a 3 | R P | ✔ | tak | S-63 |
| F-10 | Brał 3 dni na to i 5 innych dni na inne dziecko do 14 lat | TAK, a 8 | R P | ✔ rozp. zał. 7 pkt 6b | tak | S-64 |
| F-11 | Brał w wierszach a i b | oba wiersze z liczbami | R P | ✔ | tak | S-65 |
| F-12 | Odpowiedź zmieniona ręcznie wbrew wpisom | ostrzeżenie; na druku odpowiedź użytkownika | V P | ● | tak | projekt |
| F-13 | TAK bez wiersza lub liczby | ostrzeżenie | V | ✔ | tak | V-11 |
| F-14 | Brał tylko dodatkowy zasiłek na noworodka | nie wliczać; odpowiedź wybiera użytkownik | R | ✔ dni, ? odpowiedź | nie | S-66 |
| F-15 | Ten sam dzień na to samo dziecko u obojga rodziców | ostrzeżenie; licznik 2, bo nie wiadomo, który wpis jest błędny | V R | ◐ | tak | P-38 |
| F-16 | Drugi rodzic złożył wniosek, ale jeszcze nie dostał pieniędzy | wpis widoczny, użytkownik decyduje | V | ? | tak | S-72 |
| F-17 | Babcia brała na to dziecko / inny członek rodziny na inną osobę | sekcje „inny członek rodziny” | P | ✔ | tak | D-60, D-62 |
| F-18 | Małżonek nie jest rodzicem dziecka, a jego danych brak | ostrzeżenie prowadzi do pól na str. 4 i znika po ich wpisaniu | V E | ✔ | tak | D-51 |
| F-19 | Dni innego członka rodziny dopisane do licznika | liczą się do limitu; ostrzeżenie prowadzi do str. 4 lub 5 i znika po uzupełnieniu | R V | ✔ | tak | P-36, P-86 |
| F-20 | Drugi rodzic znany, brak części danych lub kontaktu | znane dane na druku; ostrzeżenie o brakach; „nieznany” nie zaznacza się samo | V P | ◐ | tak | S-44, V-13 |
| F-21 | Drugi rodzic brał w wierszu c (2) oraz a+c | właściwe wiersze i liczby | P | ✔ | tak | D-46, D-47 |
| F-22 | Rodzice opiekują się różnymi dziećmi w te same dni | informacja, bez rozstrzygania | V | ? | tak | S-17 |
| F-23 | Drugi rodzic wypełnia własny wniosek w tej samej aplikacji | osobny profil na stronie (H-35) | E | ● | tak | recenzja |

## G. Limity i licznik

| ID | Wykorzystane w roku | Nowy wniosek | Oczekiwane | Test | Pewn. | Działa | Źródła |
|---|---|---|---|---|---|---|---|
| G-01 | a 55 | a 5 | 60, bez ostrzeżenia | R V | ✔ | tak | S-69 |
| G-02 | a 56 | a 5 | ostrzeżenie: 4 w limicie, 1 ponad | R V | ✔ limit, ◐ podział | tak | S-69 |
| G-03 | ja a 40, drugi rodzic a 20 | a 1 | ostrzeżenie: 0 zostało | R V | ✔ | tak | P-36 |
| G-04 | b 14 | b 1 | ostrzeżenie, choć suma to 15 | R V | ✔ | tak | P-32 |
| G-05 | a 50 | b 12 | 10 w limicie, bo suma 60 | R V | ✔ | tak | P-33 |
| G-06 | c 20 | b 12 | 10 w limicie, bo sufit 30 bez opieki z wiersza a | R V | ✔ art. 33 ust. 2 | tak | P-34, P-35 |
| G-07 | c 30 | a 5 | mieści się, sufit 60 | R | ✔ | tak | przepisy.md 3 |
| G-08 | dwoje dzieci (5 i 7 lat), ten sam opiekun, te same 5 dni | – | 5 dni, nie 10 | R | ◐ | tak | P-37 |
| G-09 | dwoje dzieci: 07–10 i 09–12 | – | 6 dni | R | ◐ | tak | S-16 |
| G-10 | najpierw wpisany marzec a 40, potem luty a 25 | – | 65: ostrzeżenie, 5 ponad limit | R V | ✔ | tak | S-12 |
| G-11 | wpis ręczny: 6 dni sprzed używania aplikacji | – | dolicza się do właściwej osoby i wiersza | R E | ● | tak | projekt |
| G-12 | więcej niż 99 dni albo wartość ujemna | – | ostrzeżenie; PDF powstaje, pole puste | V P | ✔ | tak | V-29 |
| G-13 | przekroczony limit | – | na druku pełny okres i prawdziwe liczby | P | ◐ | tak | S-68 |
| G-14 | b 14 | c 17 | 16 w limicie, sufit 30 | R V | ✔ | tak | S-38 |
| G-15 | dzieci 6 i 15 lat, te same 5 dni | – | a 5, b 5, suma 5 | R | ◐ | tak | recenzja |
| G-16 | b 8 (08–15.01), suma 8 | mama, 09–30.01 | 7 dni się powtarza, 6 w limicie, 9 ponad; ostrzeżenie podaje limit 14, a nie wspólny | R E | ✔ | tak | zgłoszenie z 01.01.2027 |
| G-17 | – | nastolatek 16 lat bez orzeczenia | start pokazuje limit 14, tak jak wniosek; z orzeczeniem albo bez odpowiedzi 30 | R E | ✔ | tak | recenzja |

## H. Aplikacja

| ID | Sytuacja | Oczekiwane | Test | Działa |
|---|---|---|---|---|
| H-01 | Pusta przeglądarka → dane → wniosek → PDF | działa też bez podpowiedzi z zewnątrz | E | tak |
| H-02 | Drugi wniosek na to samo dziecko | tylko daty do wpisania, bez kreatora | E | tak |
| H-03 | „Użyj ponownie” | dziecko i odpowiedzi jak poprzednio; dane osobowe, konto i płatnik bieżące; dni drugiego rodzica przeliczone; okres pusty | E | tak |
| H-04 | Kilka ostrzeżeń → „Pobierz mimo ostrzeżeń” | PDF powstaje, bez śladu ostrzeżeń | E | tak |
| H-05 | Kopia do pliku → pusta przeglądarka → wczytanie pliku | dane identyczne | E | tak |
| H-06 | Wczytanie pliku: złe hasło | komunikat, dane bez zmian | R E | tak |
| H-16 | Wczytanie pliku: uszkodzony plik | komunikat, dane bez zmian | R E | tak |
| H-17 | Wczytanie pliku: starsza wersja formatu | wczytana po konwersji | R | tak |
| H-18 | Nazwa pliku dla „Łucja Żółć” | `20270107_Z-15_LUCJA.pdf` | R | tak |
| H-07 | Wczytanie pliku z dołączeniem danych, przy tych samych wnioskach | bez duplikatów | R E | tak |
| H-08 | Przeglądarka blokuje pamięć lub pamięć pełna | komunikat; PDF nadal można utworzyć | E | tak |
| H-09 | Dwie karty jednocześnie | nic nie ginie po cichu | E | tak |
| H-10 | Bez internetu po pierwszym otwarciu | pełne działanie | E | tak |
| H-11 | Cała ścieżka z podglądem sieci, bez szukania firmy i z wyłączonymi podpowiedziami adresów | żadnego zapytania poza własny adres | E | tak |
| H-12 | „Usuń wszystko” | pamięć pusta | E | tak |
| H-13 | Telefon | ta sama ścieżka co H-01 | E Rę | tak |
| H-14 | PDF w Adobe Readerze, wydruk, podpis elektroniczny | czytelny, 5 stron, podpis się udaje | Rę | tak |
| H-15 | ZUS zmienił druk | automat zgłasza różnicę pól | R | tak |
| H-19 | Pierwsza wizyta | bez pytania o dane osobowe, od razu dni | E | tak |
| H-20 | Każde pole druku kliknięte na ekranie | otwiera się okienko i zmienia właśnie to pole | E | tak |
| H-21 | Podgląd a PDF | ten sam tekst, także ucięty lub ze znakiem zapytania | E | tak |
| H-22 | Odświeżenie w trakcie wniosku albo poprawki | nic nie ginie, dni liczą się raz | E | tak |
| H-23 | Nowy wniosek przy niedokończonym | pytanie, czy go porzucić | E | tak |
| H-24 | Motyw jasny, ciemny, jak w systemie | zapamiętany, bez mignięcia | E | tak |
| H-25 | Sama klawiatura | od pulpitu do PDF | E | tak |
| H-26 | Telefon: podgląd druku | lista części, powiększenie, nic nie wystaje | E | tak |
| H-27 | Szukanie firmy po nazwie albo NIP | wpisuje nazwę i NIP, dopiero po „Szukaj” | E | tak |
| H-28 | Podpowiedzi adresów | domyślnie włączone; miasto od 2 liter z listy na stronie, także bez polskich znaków; ulica od 3 liter i kod pocztowy z rejestru | E | tak |
| H-29 | Rejestr nie odpowiada | komunikat, wpisane dane zostają | E | tak |
| H-30 | Ten sam PESEL u dwóch osób, dorosły jako dziecko, dziecko jako rodzic lub małżonek, płeć niezgodna z pokrewieństwem | uwaga przy polu, także w Danych; PDF powstaje | V E | tak |
| H-31 | „Drugi rodzic nieznany” i małżonek jako ten rodzic | ostatnia odpowiedź wygrywa, druga się poprawia i jest o tym komunikat | R E | tak |
| H-32 | Czyszczenie: krzyżyk w każdym polu, „Wyczyść odpowiedź”, „Przywróć podpowiedź”, „Wyczyść tę część” | pole lub odpowiedź znika z druku | E | tak |
| H-33 | Miejscowość przy podpisie | z adresu, można zmienić lub wyczyścić; na linii podpisu w PDF | P E | tak |
| H-34 | Strony 6–9 druku (informacja ZUS) | widoczne przy druku, nie trafiają do PDF | E | tak |
| H-35 | Profile dwojga rodziców | role się zamieniają, dzieci i dni wspólne, wniosek jednego liczy się u drugiego | R E | tak |
| H-36 | Dwóch obecnych pracodawców | dwa wnioski na te same dni, dni liczone raz, bez „zmiany pracodawcy” | R E | tak |
| H-37 | Plik od drugiego rodzica | rozpoznany po PESEL, dołącza się jako profil, bez podwójnego dziecka | R E | tak |
| H-38 | Języki pl, en, uk | cały interfejs przetłumaczony, PDF po polsku | R E | tak |
| H-39 | Zmiana albo dodanie profilu w trakcie wniosku | bez pytania; zaczęty wniosek czeka przy swojej osobie i wraca razem z nią | E | tak |
| H-40 | Podpowiedzi adresów: wyłączenie | tylko w Ustawieniach; po wyłączeniu i dla adresu za granicą nic nie wychodzi | E | tak |
| H-41 | Dane linkiem albo kodem QR | zaszyfrowane, po znaku #, bez hasła; przed zapisem widać, co dojdzie; za dużo danych na kod zostawia link i plik | E | tak |
| H-42 | Hasło z przycisku | 16 czytelnych znaków, kopiowanie, zmiana hasła chowa stary kod | E | tak |
| H-43 | Szukanie odpowiedzi w pomocy | wynik mimo literówki i braku polskich znaków, tekst nie wychodzi i nie trafia do adresu; brak odpowiedzi mówi to wprost; działa offline | R E | tak |
| H-44 | „Dlaczego?” przy ostrzeżeniu | odpowiedź w okienku na miejscu; Esc zamyka tylko ją, a wniosek jest bez zmian; oczywiste ostrzeżenia bez przycisku | E | tak |
| H-45 | PDF pobrany mimo braków | ekran podpisu mówi na górze, które części są puste, i prowadzi z powrotem do druku | E | tak |
| H-46 | „Dalej” bez dni | pierwsze kliknięcie przypomina o dacie i zmienia przycisk na „Kontynuuj bez dni”, drugie przechodzi dalej | E | tak |
| H-47 | Domownik bez gotowej odpowiedzi | pierwszy wniosek ma puste pole, kolejny podpowiada ostatnią odpowiedź | R E | tak |
| H-48 | „Zgłoś błąd” | link w stopce; do zgłoszenia idzie tylko wersja, ekran i język; PESEL i konto są zasłaniane | R E | tak |
| H-49 | Zmiana w ustawie | automat zgłasza ją raz, a drugi raz 30 dni przed wejściem w życie; niczego sam nie zmienia | R | tak |
| H-50 | Karta otwarta na druku sprzed zmiany kroków | dawne numery `#/wniosek/1`–`5` otwierają właściwe pytanie albo druk, wpisane dane zostają | E | tak |
| H-51 | Zmiana dopisanych dni | formularz z danymi wpisu; zapis go podmienia, anulowanie zostawia; dni liczą się raz | E | tak |
| H-52 | Druk na telefonie | jeden rząd stron i lupa, także przy 320 px; informacja ZUS pod drukiem; pobieranie i liczba uwag zawsze na dole ekranu | E | tak |
| H-53 | Dni ponad limit na pulpicie | suma, kreska limitu, skutek i „Dlaczego?”; osobne limity tylko, gdy ktoś z nich korzystał | E | tak |
| H-54 | Licznik przy wniosku | pasek i liczba pokazują limit osoby, której dotyczy wniosek, także bez dat; suma rodziny osobno, gdy użyto kilku limitów | E | tak |
| H-56 | Kreator: pierwszy wniosek albo nowa osoba | jeden temat na ekran, pytanie w jednej ramce z odpowiedziami; pytania zależą od odpowiedzi; puste można pominąć i zostaje żółte na druku; „Nie” przy innych krewnych czyści ich dane; z druku wraca się do ostatniego pytania | R E | tak |
| H-57 | Hasło do kopii | ikony w polu: wygeneruj, kopiuj, pokaż; kopiowanie nieaktywne przy pustym polu | E | tak |
| H-55 | Zgłoszenie z formularza | zadanie i e-mail z linkami: na GitHub (bez kontaktu) i do odpowiedzi; dłuższa treść nie ucina linków | R | tak |

## Przypomnienia po utworzeniu PDF

1. Podpisz na str. 5, na linii za miejscowością.
2. Załączniki do tego wniosku. Przy zdrowym dziecku zależą od powodu, o który strona pyta na tym ekranie.

## Do ustalenia poza aplikacją

Żadne z tych pytań nie blokuje prac. Do czasu odpowiedzi aplikacja stosuje wariant ◐ albo tylko ostrzega.

| Pytanie | Kogo zapytać | Przyjęto |
|---|---|---|
| Czy można podpisać wniosek przed końcem opieki? | kadry | tak |
| Jeden czy kilka wniosków przy kilku okresach? | kadry | jeden |
| Pkt 2 dla dziecka poniżej 14 lat: NIE czy puste? | kadry / ZUS | NIE |
| Dwoje dzieci w te same dni: czy dzień liczy się raz? | ZUS | raz |
| Podział jednego zwolnienia w dniu 14. urodzin | ZUS | podział na dni |
| Czy podawać nazwę i adres płatnika drugiego rodzica (wymaga ich rozporządzenie, a druk nie ma na nie pola) | kadry | nie; w razie prośby kadr wpisać w Uwagach |
| Dni zgłoszone, jeszcze niewypłacone | kadry | użytkownik decyduje |
| Zmarły drugi rodzic, drugi biologiczny rodzic pasierba | ZUS | odsyłamy do kadr albo ZUS |
