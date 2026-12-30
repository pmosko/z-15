# Recenzja katalogu scenariuszy Z-15 (wersja 1)

Stan: 30.12.2026. Daty i limity przeliczono skryptem według wzorów z przepisy.md część 2.3.

## 1. Poprawki, od najważniejszej

| Nr | ID | Jest | Powinno być | Dlaczego |
|---|---|---|---|---|
| 1 | F-09, F-10, B-13, G-10 | nie wiadomo, które wpisy drugiego rodzica trafiają na druk; G-10 mówi tylko „limit sprawdza cały rok” | rozdzielić: limit = cały rok kalendarzowy; druk = wpisy z roku opieki do daty wniosku. Dać liczby, np. marzec a 40, potem luty a 25 → 65, 5 ponad limit | projekt liczy tylko wpisy przed pierwszym dniem opieki, przepisy.md 5.4 do daty wniosku, S-12 cały rok. Trzy różne testy |
| 2 | F-17 (część M) | dni babci można dopisać do licznika | dodatkowo ostrzeżenie: druk wymaga str. 4 pkt 1 lub str. 5 pkt 2, odesłanie do druku ZUS | inaczej aplikacja zna te dni, a oddaje niepełny wniosek (D-60, D-62, P-86) |
| 3 | F-05, F-07, W-16–W-18 | zakres L, brak testu komunikatu; w W-17, W-18, F-06 „–” | osobny scenariusz M: małżonek niebędący rodzicem → komunikat i odesłanie; pytanie o małżonka ma trzy odpowiedzi | legenda obiecuje komunikat w MVP, żaden test go nie sprawdza. Bez trzeciej odpowiedzi patchwork dostanie wzór F-01 |
| 4 | W-03, W-02 | brak odpowiedzi na pkt 2 | W-03: pkt 2 według danych dziecka (jak od 14 lat) i ostrzeżenie; to samo w W-02 | część dni w W-03 należy do b, gdzie gospodarstwo jest warunkiem. Dziś jeden tester wpisze NIE, drugi TAK |
| 5 | W-11, W-15, W-09, W-12 i przypomnienie 2 | załączniki zależą od powodu opieki; rodzaj „zmieniony ręcznie” | ustalić, gdzie jest przełącznik chore/zdrowe (przy wniosku, przed PDF); załączniki jako lista ogólna albo po wyborze powodu | druk nie pyta o powód, a projekt pozwala zmienić rodzaj dopiero w historii. Oczekiwań nie da się sprawdzić |
| 6 | W-12, W-13, W-10 | brak wiersza i licznika albo warunków wejścia | W-12, W-13: dopisać, do czego liczą się dni bez podstawy (propozycja: do żadnego wiersza). W-13: „bez orzeczenia”. W-10: „chore” i pkt 2 | W-13 z orzeczeniem to c, nie brak prawa. W-10 dla zdrowego nie daje b |
| 7 | G-08, G-09, F-10 | wspólny dzień liczony raz | określić: dzieci w różnych wierszach (np. 6 i 15 lat); liczba na druku przy nakładających się dniach drugiego rodzica | dzień może być raz w sumie i zarazem w a i b. F-10 „8” jest prawdą tylko dla rozłącznych dni; dopisać to |
| 8 | F-15 | ✔; tylko ostrzeżenie | ◐; „na to samo dziecko”; podać, czy licznik daje 1 czy 2 dni; osobny wiersz „?” dla różnych dzieci (S-17) | jedyne źródła są wtórne lub z 2018 r., a P-37 dotyczy jednego opiekuna |
| 9 | W-05 | ostrzeżenie dla 15 lat | dopisać „bez orzeczenia”; z orzeczeniem inny tekst, ◐ | P-27: opieka z wiersza c ma własną podstawę. W W-08 brakuje też odpowiedzi na pkt 2 |
| 10 | B-13, B-14 | ostrzeżenie o terminie, bez progu | podać próg (np. od 30 dni przed końcem) i granice: 08.01.2027 ostatni dzień, 09.01 po terminie. Dodać koniec opieki 31.08 | przy 05.01 zostają 3 dni, ale nie wiadomo, od kiedy ostrzegać. Odpowiedzi „za rok opieki” oznaczyć ◐ |
| 11 | H-03 | „dane jak poprzednio” | rozstrzygnąć: dziecko z wniosku, a adres, konto i płatnik z bieżących danych; dni drugiego rodzica przeliczone | po zmianie konta lub w nowym roku „jak poprzednio” da błędny druk; w styczniu przeczy C-01 |
| 12 | A-01, H-01 | WB: orzeczenie NIE; E-15: przy pierwszym wniosku puste | dopisać „użytkownik wybiera NIE” | dosłownie przeczy E-15 |
| 13 | E-14 | ◐ | dopisać liczby: historia a 4, pkt 3 a 4, nowy wniosek a 5 → 9 | bez liczb nie wiadomo, co jest dublowane |
| 14 | W-14 | „ostrzeżenie o granicy” | data: ur. 29.02.2012, 14 lat w 2026; ostrzeżenie dla 28.02 i 01.03 | 8. urodziny z 29 lutego zawsze wypadają w roku przestępnym; problem dotyczy 2, 14 i 18 lat |
| 15 | B-10, A-20 | B-10: samo ostrzeżenie; A-20: zmniejszenie tekstu | w B-10 ta sama reguła co w A-20 | nie wiadomo, co jest na PDF |
| 16 | B-01, B-03, E-11 | zapis jednego dnia i liczby 4 nieustalony | jeden zapis dnia także w B-03; „4” czy „04” w dwóch kratkach | praktyka.md proponuje `07.01.2027–07.01.2027`, B-01 pojedynczą datę |
| 17 | H-06 | trzy przypadki i dwa wyniki w wierszu | trzy wiersze | dziś nie wiadomo, który wynik dotyczy którego |

Obliczenia: liczby w B-01, B-02, B-03, B-05, C-02, C-04, W-03, G-01–G-07, G-09 zgadzają się. B-13 to 8 dni, termin 08.01.

Do zmiany także projekt: „wiek na pierwszy dzień opieki” (katalog: każdy dzień osobno) i „wpisy wcześniejsze niż pierwszy dzień” (G-10).

## 2. Znaczniki ✔ na wyrost

| ID | Powinno być | Powód |
|---|---|---|
| A-01 | ✔, a pkt 2 NIE: ◐ | sam katalog pyta o to kadry; D-32 i praktyka 3.6 nie rozstrzygają |
| F-03 | „nieznany” ✔, „nie mam małżonka” ◐ | P-83 to wniosek; F-02 ma tu ◐ |
| F-15 | ◐ | poprawka 8 |
| E-07 | zasada ✔, „za te dni” ◐ | P-23: skutek dla części dni to wniosek |
| C-01 | ✔ limit, ◐ odpowiedź o rodzicu | P-41 oznacza skutek dla pytań jako wniosek; praktyka S-67 jako potwierdzony |
| A-17 | państwo ✔, kod bez ostrzeżenia ◐ | skrypt R4 odrzuca taki kod, druk milczy |
| wiersze z podstawą „projekt” (B-07, F-12, G-11, E-15–E-18) | osobny znak, np. „U” | to decyzje projektowe, nie potwierdzenie w źródle, jak mówi legenda |

W-02 i W-03 zostają ◐, ale mają teraz źródło (część 5).

## 3. Niepokryte

Pominięto pozycje pokryte treścią, choć bez ID w kolumnie źródeł.

**Istotne**
- D-37, D-46 oraz D-38 i D-47 z wierszem c: wiersz c nigdy nie trafia na PDF.
- D-71: Uwagi z treścią. Brak ekranu w MVP, więc co najmniej test mapowania.
- V-13, S-44, P-25, część D-48: drugi rodzic znany, ale mieszka osobno, brak kontaktu lub części danych → ostrzeżenie, PDF powstaje.
- V-07: puste pkt 1, pkt 2, pkt 3 i odpowiedź o drugim rodzicu (jest tylko orzeczenie).
- V-31: pusty stopień pokrewieństwa.
- P-22: zdrowe dziecko do 2 lat, domownik TAK → ostrzeżenie. E-06 mówi tylko o chorym.
- S-08: opieka skrócona.
- D-27: domownik może przez cały okres → mocniejsze ostrzeżenie niż przy części dni.
- D-29, P-24, S-55: kto nie liczy się jako domownik. Wystarczy objaśnienie przy pkt 1 i test tekstu.
- S-38 od strony c: b 14, nowe c 17 → 16 dni. G-06 sprawdza tylko b.

**Mniejsze:** V-27 (weekend i wolny domownik), S-53/P-76 (zwolnienie zagraniczne: przypomnienie), P-70 (Z-3 lub Z-3a, gdy płaci ZUS), V-30 (orzeczenie TAK od 18 lat; częściowo W-10), S-60 (płatnik = wnioskodawca), P-15 (dziecko partnera bez ślubu).

**Słusznie pominięte lub na później:** D-52–D-58, D-61, D-63–D-68 (str. 4–5, dopisać przy L), D-79; P-11, P-12 (decyzja użytkownika), P-28, P-46, P-47, P-49, P-52–P-60, P-65–P-69, P-73–P-75, P-85; S-05, S-06, S-24, S-27, S-30, S-33, S-41, S-50, S-61, S-62, S-71; V-14, V-15 (przy sekcji małżonka).

**Pola PDF (90)**
- Nigdzie jawnie wypełnione (7): str. 1 `Numerlokalu`, `Numertelefonu` (A-19 sprawdza tylko puste; WB ich nie wymienia); str. 3 `ZaznaczX4c`, `Liczbadni3c`, `ZaznaczX2c`, `Liczbadni2c`; str. 5 `Tekst1`.
- Tylko ogólnie i w zakresie L (32): str. 4 małżonek poza „nie mam małżonka” (13), inny członek rodziny pkt 1 (6), str. 5 pkt 2 (13).
- Propozycja: jeden test mapowania, który wpisuje inną wartość do każdego z 90 pól i sprawdza jej położenie przy etykiecie. A-03 robi to dla dwóch pól, a mylące nazwy są też na str. 3–5.

## 4. Brakujące sytuacje z życia

1. Zmiana pracodawcy, a potem drugi i trzeci wniosek w tym samym roku: pkt 3 nie może wrócić do „nie zmieniałem”; 1 stycznia wraca. H-02 („tylko daty”) tego nie obejmuje.
2. Pracodawca zmieniony dokładnie 1 stycznia 2027: „nie zmieniałem” z C-05 może być błędne; ostrzeżenie, „?”.
3. „Utwórz PDF” kliknięte drugi raz po poprawce literówki: jeden wpis w historii, dni liczone raz. B-15 zakłada świadome zastąpienie.
4. Usunięcie wniosku z historii: licznik i odpowiedź o drugim rodzicu zmieniają się od razu.
5. Dziecko zdrowieje wcześniej: poprawiony, krótszy okres; licznik spada (S-08).
6. Drugi rodzic wypełnia własny wniosek w tej samej aplikacji: role i dni zamieniają się miejscami. Jeśli poza MVP, zapisać to.
7. Wiek z PESEL dziecka urodzonego po 1999 r. (miesiąc +20). Dotyczy każdego dziecka w aplikacji, a A-05 sprawdza tylko datę wpisaną ręcznie.
8. Zmiana adresu, konta lub płatnika między wnioskami: nowy wniosek ma nowe dane, historia stare.
9. Nazwa pliku dla imienia z polskimi znakami (np. ŁUCJA → LUCJA): wymaga tego projekt, brak scenariusza.
10. Data domyślna tuż po północy: dzień lokalny, nie UTC.

## 5. Sprawdzenie w sieci (8 wywołań)

**Dzień 14. urodzin: potwierdzone w źródle wtórnym, nie urzędowym.**
- Rzeczpospolita, 2.09.2013: https://pro.rp.pl/zus/art12883981-zasilek-opiekunczy-gdy-choruja-dziecko-lub-matka-beda-pieniadze-ale-limitowane. Przykład: syn ur. 22.07.1999, opieka 17.07–5.08.2013. Limit 60 stosuje się do 21.07 (5 dni), limit 14 od 22.07 (do 4.08), a 5.08 jest już bez zasiłku. Potwierdza to dzień urodzin w starszej grupie i podział jednej opieki na dni. Dobry gotowy przypadek do testu.
- Rzeczpospolita, 17.11.2011: https://pro.rp.pl/prawo-w-firmie/art6395451-do-14-urodzin-dziecka-ojciec-lub-matka-maja-wolne-dwa-dni. To samo dla dwóch dni wolnych z Kodeksu pracy, nie dla zasiłku.
- Odczyt przez streszczenie narzędzia, artykuły stare. Zostawić ◐, dopisać źródło.

**Dwoje dzieci w te same dni: nie potwierdzono.**
- Infor na podstawie komentarza ZUS z sierpnia 2023: https://kadry.infor.pl/wiadomosci/6307638,zasilek-opiekunczy-terminy-dokumentowanie-wyjasnienia-zus.html (przeczytano 100 000 z 108 340 znaków). Mówi, że limit nie zależy od liczby dzieci; w odczytanej części brak przykładu z tymi samymi dniami.
- Dwa artykuły Rzeczpospolitej (2013 i 2018) też tego nie rozstrzygają. G-08 i G-09 zostają ◐, pytanie do ZUS zostaje.
