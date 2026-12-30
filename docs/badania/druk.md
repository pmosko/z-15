# Druk ZUS Z-15 (2931/26): pola, reguły, ścieżki

Źródła: tekst druku, lista pól, szablon XFA, obejrzane obrazy stron 2–5 pustego PDF, projekt aplikacji w wersji 4. Strony liczone jak w pliku PDF: 1–5 formularz, 6–9 Informacja (własna numeracja 1–4, osobny numer druku 2933/26).

Oznaczenia: cytaty „…” i nazwy pól pochodzą z druku lub pliku PDF. **[W]** to mój wniosek. **[?]** to rzecz niesprawdzona lub nieokreślona w druku.

## 1. Pola (90)

W PDF jest 90 pól: 63 tekstowe i 27 pól wyboru. Wszystkie nazwy mają końcówkę `[0]`, a pełna ścieżka to `topmostSubform[0].PageN[0].Nazwa[0]`. Wiersze:

- **a** – „opieki nad dziećmi do lat 8, w tym dziećmi niepełnosprawnymi, chorymi dziećmi do lat 14, w tym dziećmi niepełnosprawnymi”
- **b** – „opieki nad chorymi dziećmi w wieku powyżej 14 lat lub chorym członkiem rodziny”
- **c** – „opieki nad dziećmi niepełnosprawnymi w wieku od 8 do 18 lat z powodu choroby, porodu, pobytu w szpitalu rodzica dziecka stale się nim opiekującego, opieki nad chorymi dziećmi niepełnosprawnymi w wieku od 14 do 18 lat”

Pojemność w znakach to mój szacunek dla wersalików w Liberation Sans, bo Myriad Pro nie był dostępny. R1–R14 opisuje część 2.

| Nr | Str. | Pole PDF | Etykieta na druku | Kiedy wypełnić | Format i długość | Zależności |
|---|---|---|---|---|---|---|
| 1 | 1 | `PESEL` | Twoje dane: PESEL | zawsze, gdy nadany | 11 cyfr, grzebień | R1: poprawny ukrywa datę urodzenia i dokument |
| 2 | 1 | `Dataurodzenia` | Twoje dane: Data urodzenia | gdy osoba nie ma numeru PESEL | 8 cyfr DDMMRRRR, grzebień | ukrywane przez PESEL; R3 |
| 3 | 1 | `Rodzajseriainumerdokumentu` | Twoje dane: Rodzaj, seria i numer dokumentu | gdy osoba nie ma numeru PESEL | tekst 1 linia, bez MaxLen, ok. 49 znaków | ukrywane przez PESEL |
| 4 | 1 | `Imie` | Twoje dane: Imię | zawsze | tekst 1 linia, bez MaxLen, ok. 49 znaków | – |
| 5 | 1 | `Nazwisko` | Twoje dane: Nazwisko | zawsze | tekst 1 linia, bez MaxLen, ok. 49 znaków | – |
| 6 | 1 | `Ulica` | Twoje dane: Ulica | adres; brak wskazówki, co przy braku ulicy | tekst 1 linia, bez MaxLen, ok. 49 znaków | – |
| 7 | 1 | `Numerdomu` | Twoje dane: Numer domu | adres | tekst 1 linia, bez MaxLen, ok. 11 znaków | – |
| 8 | 1 | `Numerlokalu` | Twoje dane: Numer lokalu | adres; brak wskazówki, co przy braku lokalu | tekst 1 linia, bez MaxLen, ok. 11 znaków | – |
| 9 | 1 | `Kodpocztowy` | Twoje dane: Kod pocztowy | adres | tekst 1 linia, bez MaxLen, ok. 11 znaków; skrypt: XX-XXX | R4 |
| 10 | 1 | `Miejscowosc` | Twoje dane: Miejscowość | adres | tekst 1 linia, bez MaxLen, ok. 49 znaków | – |
| 11 | 1 | `Nazwapanstwa` | Twoje dane: Nazwa państwa | tylko adres inny niż polski | tekst 1 linia, bez MaxLen, ok. 49 znaków | – |
| 12 | 1 | `Numertelefonu` | Twoje dane: Numer telefonu | dobrowolne | tekst 1 linia, bez MaxLen, ok. 49 znaków, bez kontroli formatu | – |
| 13 | 2 | `NIP` | Dane płatnika składek: NIP | zawsze, gdy nadany | 10 cyfr, grzebień | R5: ukrywa REGON, PESEL_1, dokument_1 |
| 14 | 2 | `REGON` | Dane płatnika składek: REGON | gdy brak NIP | do 14 cyfr, grzebień (9 lub 14) | R6: ukrywa PESEL_1, dokument_1 |
| 15 | 2 | `PESEL_1` | Dane płatnika składek: PESEL | gdy brak NIP i REGON | 11 cyfr, grzebień | R7: ukrywa dokument_1 |
| 16 | 2 | `Rodzajseriainumerdokumentu_1` | Dane płatnika składek: Rodzaj, seria i numer dokumentu | gdy brak NIP, REGON i PESEL | tekst 1 linia, bez MaxLen, ok. 49 znaków | ukrywane przez NIP/REGON/PESEL_1 |
| 17 | 2 | `Nazwaplatnika` | Dane płatnika składek: Nazwa albo imię i nazwisko | zawsze | tekst 1 linia, bez MaxLen, ok. 49 znaków | – |
| 18 | 2 | `Numerrachunku` | Rachunek bankowy | dobrowolne; puste = przekaz pocztowy | 26 cyfr, grzebień, bez „PL” i spacji | R8 |
| 19 | 2 | `Tekst1a` | Okres, za który ubiegasz się o zasiłek opiekuńczy | zawsze: data lub daty od–do; seria i nr zwolnienia, jeśli jest i pamiętasz | tekst wieloliniowy 9 pt, pole 507×30 pt, ok. 2 linie po ok. 89 znaków | – |
| 20 | 2 | `PESEL` | Dane osoby, nad którą sprawujesz opiekę: PESEL | zawsze, gdy nadany | 11 cyfr, grzebień | R1 |
| 21 | 2 | `Rodzajseriainumerdokumentu` | Dane osoby, nad którą sprawujesz opiekę: Rodzaj, seria i numer dokumentu | gdy osoba nie ma numeru PESEL | tekst 1 linia, bez MaxLen, ok. 49 znaków | ukrywane przez PESEL |
| 22 | 2 | `Imie` | Dane osoby, nad którą sprawujesz opiekę: Imię | zawsze | tekst 1 linia, bez MaxLen, ok. 49 znaków | – |
| 23 | 2 | `pokrewienstwo` | Dane osoby, nad którą sprawujesz opiekę: **Nazwisko** (nazwa pola myli!) | zawsze | tekst 1 linia, bez MaxLen, ok. 49 znaków | y=206; podpowiedź: „Wpisz nazwisko osoby…” |
| 24 | 2 | `Dataurodzenia` | Dane osoby, nad którą sprawujesz opiekę: Data urodzenia | gdy osoba nie ma numeru PESEL | 8 cyfr DDMMRRRR, grzebień | ukrywane przez PESEL; R3; błędnie odsłaniane przez R5–R7 |
| 25 | 2 | `Nazwisko` | Dane osoby, nad którą sprawujesz opiekę: **Stopień pokrewieństwa** (nazwa pola myli!) | zawsze | tekst 1 linia, bez MaxLen, ok. 49 znaków | y=135; podpowiedź: „Wpisz stopień pokrewieństwa…” |
| 26 | 2 | `OrzeczenieTAK` | Orzeczenie: TAK | tylko opieka nad dzieckiem | pole wyboru, wartość `1` | R9: gasi OrzeczenieNIE |
| 27 | 2 | `OrzeczenieNIE` | Orzeczenie: NIE | tylko opieka nad dzieckiem | pole wyboru, wartość `1` | R9: gasi OrzeczenieTAK |
| 28 | 3 | `Oswiadczenie1TAK` | Oświadczam, że, pkt 1: TAK | domownik może zapewnić opiekę | pole wyboru, wartość `1` | R10: odsłania Tekst1, gasi NIE |
| 29 | 3 | `Oswiadczenie1NIE` | Oświadczam, że, pkt 1: NIE | nie ma takiego domownika | pole wyboru, wartość `1` | R10: gasi TAK, czyści i ukrywa Tekst1 |
| 30 | 3 | `Tekst1` | Oświadczam, że, pkt 1: „podaj w jakich dniach inny domownik może sprawować opiekę” | przy pkt 1 = TAK | tekst wieloliniowy 9 pt, 489×28 pt, ok. 2 linie po ok. 86 znaków; podpowiedź: daty dd mm rrrr | R10 |
| 31 | 3 | `Oswiadczenie2TAK` | Oświadczam, że, pkt 2: TAK | wspólne gospodarstwo z dzieckiem powyżej 14 lat lub chorym członkiem rodziny | pole wyboru, wartość `1` | R9 |
| 32 | 3 | `Oswiadczenie2NIE` | Oświadczam, że, pkt 2: NIE | brak wspólnego gospodarstwa; dla młodszego dziecka druk milczy (D-32) | pole wyboru, wartość `1` | R9 |
| 33 | 3 | `Oswiadczenie3TAK` | Oświadczam, że, pkt 3: TAK | zmiana płatnika w roku i zasiłek od poprzedniego | pole wyboru, wartość `1` | R11 |
| 34 | 3 | `Oswiadczenie3NIE` | Oświadczam, że, pkt 3: NIE | zmiana płatnika, ale bez zasiłku od poprzedniego | pole wyboru, wartość `1` | R11 |
| 35 | 3 | `Oswiadczenie3NIEZMIENILEM` | Oświadczam, że, pkt 3: Nie zmieniałem płatnika | brak zmiany płatnika w roku | pole wyboru, wartość `1` | R11 |
| 36 | 3 | `ZaznaczX4a` | Oświadczam, że, pkt 3: wiersz a – zaznaczenie | pkt 3 = TAK; można kilka | pole wyboru, wartość `1` | R11, R12 |
| 37 | 3 | `ZaznaczX4b` | Oświadczam, że, pkt 3: wiersz b – zaznaczenie | pkt 3 = TAK; można kilka | pole wyboru, wartość `1` | R11, R12 |
| 38 | 3 | `ZaznaczX4c` | Oświadczam, że, pkt 3: wiersz c – zaznaczenie | pkt 3 = TAK; można kilka | pole wyboru, wartość `1` | R11, R12 |
| 39 | 3 | `Liczbadni3a` | Oświadczam, że, pkt 3: wiersz a – liczba dni | gdy zaznaczony ZaznaczX4a | 2 cyfry, grzebień, **ReadOnly** | R12: otwierane przez ZaznaczX4a |
| 40 | 3 | `Liczbadni3b` | Oświadczam, że, pkt 3: wiersz b – liczba dni | gdy zaznaczony ZaznaczX4b | 2 cyfry, grzebień, **ReadOnly** | R12: otwierane przez ZaznaczX4b |
| 41 | 3 | `Liczbadni3c` | Oświadczam, że, pkt 3: wiersz c – liczba dni | gdy zaznaczony ZaznaczX4c | 2 cyfry, grzebień, **ReadOnly** | R12: otwierane przez ZaznaczX4c |
| 42 | 3 | `Niemammalzonka` | Dane drugiego rodzica: **„drugi rodzic dziecka nieznany”** (nazwa pola myli!) | drugi rodzic nieznany | pole wyboru, wartość `1` | R13: czyści i blokuje całą sekcję |
| 43 | 3 | `PESEL` | Dane drugiego rodzica: PESEL | opieka nad dzieckiem i rodzic znany, gdy nadany | 11 cyfr, grzebień | R1, R13 |
| 44 | 3 | `Rodzajseriainumerdokumentu` | Dane drugiego rodzica: Rodzaj, seria i numer dokumentu | opieka nad dzieckiem i rodzic znany, brak PESEL | tekst 1 linia, bez MaxLen, ok. 49 znaków | R1, R13 |
| 45 | 3 | `Dataurodzenia` | Dane drugiego rodzica: Data urodzenia | opieka nad dzieckiem i rodzic znany, brak PESEL | 8 cyfr DDMMRRRR, grzebień | R1, R3, R13 |
| 46 | 3 | `Imie` | Dane drugiego rodzica: Imię | opieka nad dzieckiem i rodzic znany | tekst 1 linia, bez MaxLen, ok. 49 znaków | R13 |
| 47 | 3 | `Nazwisko` | Dane drugiego rodzica: Nazwisko | opieka nad dzieckiem i rodzic znany | tekst 1 linia, bez MaxLen, ok. 49 znaków | R13 |
| 48 | 3 | `Dane2TAK` | Dane drugiego rodzica: otrzymał zasiłek w danym roku: TAK | opieka nad dzieckiem i rodzic znany | pole wyboru, wartość `1` | R13, R14 |
| 49 | 3 | `Dane2NIE` | Dane drugiego rodzica: otrzymał zasiłek w danym roku: NIE | opieka nad dzieckiem i rodzic znany | pole wyboru, wartość `1` | R13, R14 |
| 50 | 3 | `ZaznaczX2a` | Dane drugiego rodzica: wiersz a – zaznaczenie | Dane2TAK; można kilka | pole wyboru, wartość `1` | R12, R13, R14 |
| 51 | 3 | `ZaznaczX2b` | Dane drugiego rodzica: wiersz b – zaznaczenie | Dane2TAK; można kilka | pole wyboru, wartość `1` | R12, R13, R14 |
| 52 | 3 | `ZaznaczX2c` | Dane drugiego rodzica: wiersz c – zaznaczenie | Dane2TAK; można kilka | pole wyboru, wartość `1` | R12, R13, R14 |
| 53 | 3 | `Liczbadni2a` | Dane drugiego rodzica: wiersz a – liczba dni | gdy zaznaczony ZaznaczX2a | 2 cyfry, grzebień, **ReadOnly** | R12: otwierane przez ZaznaczX2a i niezaznaczone Niemammalzonka |
| 54 | 3 | `Liczbadni2b` | Dane drugiego rodzica: wiersz b – liczba dni | gdy zaznaczony ZaznaczX2b | 2 cyfry, grzebień, **ReadOnly** | R12: otwierane przez ZaznaczX2b i niezaznaczone Niemammalzonka |
| 55 | 3 | `Liczbadni2c` | Dane drugiego rodzica: wiersz c – liczba dni | gdy zaznaczony ZaznaczX2c | 2 cyfry, grzebień, **ReadOnly** | R12: otwierane przez ZaznaczX2c i niezaznaczone Niemammalzonka |
| 56 | 4 | `Niemammalzonka` | Dane Twojego małżonka: „nie mam małżonka” | brak małżonka | pole wyboru, wartość `1` | R13 |
| 57 | 4 | `PESEL2` | Dane Twojego małżonka: PESEL | jest małżonek i nie jest rodzicem dziecka z wniosku, gdy nadany | 11 cyfr, grzebień | R1, R13 |
| 58 | 4 | `Rodzajseriainumerdokumentu2` | Dane Twojego małżonka: Rodzaj, seria i numer dokumentu | jest małżonek i nie jest rodzicem dziecka z wniosku, brak PESEL | tekst 1 linia, bez MaxLen, ok. 49 znaków | R1, R13 |
| 59 | 4 | `Dataurodzenia` | Dane Twojego małżonka: Data urodzenia (bez sufiksu 2) | jest małżonek i nie jest rodzicem dziecka z wniosku, brak PESEL | 8 cyfr DDMMRRRR, grzebień | R1, R3, R13 |
| 60 | 4 | `Imie2` | Dane Twojego małżonka: Imię | jest małżonek i nie jest rodzicem dziecka z wniosku | tekst 1 linia, bez MaxLen, ok. 49 znaków | R13 |
| 61 | 4 | `Nazwisko2` | Dane Twojego małżonka: Nazwisko | jest małżonek i nie jest rodzicem dziecka z wniosku | tekst 1 linia, bez MaxLen, ok. 49 znaków | R13 |
| 62 | 4 | `Dane2TAK` | Dane Twojego małżonka: otrzymał zasiłek w danym roku: TAK | jest małżonek i nie jest rodzicem dziecka z wniosku | pole wyboru, wartość `1` | R13, R14 |
| 63 | 4 | `Dane2NIE` | Dane Twojego małżonka: otrzymał zasiłek w danym roku: NIE | jest małżonek i nie jest rodzicem dziecka z wniosku | pole wyboru, wartość `1` | R13, R14 |
| 64 | 4 | `ZaznaczX2a` | Dane Twojego małżonka: wiersz a – zaznaczenie | Dane2TAK; można kilka | pole wyboru, wartość `1` | R12, R13, R14 |
| 65 | 4 | `ZaznaczX2b` | Dane Twojego małżonka: wiersz b – zaznaczenie | Dane2TAK; można kilka | pole wyboru, wartość `1` | R12, R13, R14 |
| 66 | 4 | `ZaznaczX2c` | Dane Twojego małżonka: wiersz c – zaznaczenie | Dane2TAK; można kilka | pole wyboru, wartość `1` | R12, R13, R14 |
| 67 | 4 | `Liczbadni2a` | Dane Twojego małżonka: wiersz a – liczba dni | gdy zaznaczony ZaznaczX2a | 2 cyfry, grzebień, **ReadOnly** | R12: otwierane przez ZaznaczX2a i niezaznaczone Niemammalzonka |
| 68 | 4 | `Liczbadni2b` | Dane Twojego małżonka: wiersz b – liczba dni | gdy zaznaczony ZaznaczX2b | 2 cyfry, grzebień, **ReadOnly** | R12: otwierane przez ZaznaczX2b i niezaznaczone Niemammalzonka |
| 69 | 4 | `Liczbadni2c` | Dane Twojego małżonka: wiersz c – liczba dni | gdy zaznaczony ZaznaczX2c | 2 cyfry, grzebień, **ReadOnly** | R12: otwierane przez ZaznaczX2c i niezaznaczone Niemammalzonka |
| 70 | 4 | `PESEL1` | Dane innego członka rodziny, pkt 1: PESEL | inny członek rodziny brał zasiłek na tę samą osobę, gdy nadany | 11 cyfr, grzebień | R1, R2 |
| 71 | 4 | `Rodzajseriainumerdokumentu1` | Dane innego członka rodziny, pkt 1: Rodzaj, seria i numer dokumentu | inny członek rodziny brał zasiłek na tę samą osobę, brak PESEL | tekst 1 linia, bez MaxLen, ok. 49 znaków | R1 |
| 72 | 4 | `Dataurodzenia2` | Dane innego członka rodziny, pkt 1: Data urodzenia (sufiks 2 przy polach z 1) | inny członek rodziny brał zasiłek na tę samą osobę, brak PESEL | 8 cyfr DDMMRRRR, grzebień | R1, R3 |
| 73 | 4 | `Imie1` | Dane innego członka rodziny, pkt 1: Imię | inny członek rodziny brał zasiłek na tę samą osobę | tekst 1 linia, bez MaxLen, ok. 49 znaków | – |
| 74 | 4 | `Nazwisko1` | Dane innego członka rodziny, pkt 1: Nazwisko | inny członek rodziny brał zasiłek na tę samą osobę | tekst 1 linia, bez MaxLen, ok. 49 znaków | – |
| 75 | 4 | `Liczbadni1` | Dane innego członka rodziny, pkt 1: „otrzymał zasiłek opiekuńczy za … dni” | inny członek rodziny brał zasiłek na tę samą osobę | 2 cyfry, grzebień, nie ReadOnly | – (jedyna liczba dni bez pola wyboru) |
| 76 | 5 | `PESEL2` | Dane innego członka rodziny, pkt 2: PESEL | inny członek rodziny brał zasiłek na inną osobę, gdy nadany | 11 cyfr, grzebień | R1, R2 |
| 77 | 5 | `Rodzajseriainumerdokumentu2` | Dane innego członka rodziny, pkt 2: Rodzaj, seria i numer dokumentu | inny członek rodziny brał zasiłek na inną osobę, brak PESEL | tekst 1 linia, bez MaxLen, ok. 49 znaków | R1 |
| 78 | 5 | `Dataurodzenia` | Dane innego członka rodziny, pkt 2: Data urodzenia | inny członek rodziny brał zasiłek na inną osobę, brak PESEL | 8 cyfr DDMMRRRR, grzebień | R1, R3 |
| 79 | 5 | `Imie2` | Dane innego członka rodziny, pkt 2: Imię | inny członek rodziny brał zasiłek na inną osobę | tekst 1 linia, bez MaxLen, ok. 49 znaków | – |
| 80 | 5 | `Nazwisko2` | Dane innego członka rodziny, pkt 2: Nazwisko | inny członek rodziny brał zasiłek na inną osobę | tekst 1 linia, bez MaxLen, ok. 49 znaków | – |
| 81 | 5 | `ZaznaczX2a` | Dane innego członka rodziny, pkt 2: wiersz a – zaznaczenie | inny członek rodziny brał zasiłek na inną osobę; można kilka | pole wyboru, wartość `1` | R12 |
| 82 | 5 | `ZaznaczX2b` | Dane innego członka rodziny, pkt 2: wiersz b – zaznaczenie | inny członek rodziny brał zasiłek na inną osobę; można kilka | pole wyboru, wartość `1` | R12 |
| 83 | 5 | `ZaznaczX2c` | Dane innego członka rodziny, pkt 2: wiersz c – zaznaczenie | inny członek rodziny brał zasiłek na inną osobę; można kilka | pole wyboru, wartość `1` | R12 |
| 84 | 5 | `Liczbadni2a` | Dane innego członka rodziny, pkt 2: wiersz a – liczba dni | gdy zaznaczony ZaznaczX2a | 2 cyfry, grzebień, **ReadOnly** | R12: otwierane przez ZaznaczX2a |
| 85 | 5 | `Liczbadni2b` | Dane innego członka rodziny, pkt 2: wiersz b – liczba dni | gdy zaznaczony ZaznaczX2b | 2 cyfry, grzebień, **ReadOnly** | R12: otwierane przez ZaznaczX2b |
| 86 | 5 | `Liczbadni2c` | Dane innego członka rodziny, pkt 2: wiersz c – liczba dni | gdy zaznaczony ZaznaczX2c | 2 cyfry, grzebień, **ReadOnly** | R12: otwierane przez ZaznaczX2c |
| 87 | 5 | `Stopiespokrewienstwa2a` | Dane innego członka rodziny, pkt 2: „Opieka była sprawowana przez” (literówka w nazwie pola) | inny członek rodziny brał zasiłek na inną osobę | tekst, ok. 26 znaków | podpowiedź: „np. siostrę” |
| 88 | 5 | `Stopienpokrewienstwa2b` | Dane innego członka rodziny, pkt 2: „nad” | inny członek rodziny brał zasiłek na inną osobę | tekst, ok. 26 znaków | podpowiedź: „np. córką” |
| 89 | 5 | `Tekst1` | Uwagi | w razie potrzeby | tekst wieloliniowy 9 pt, 504×76 pt, ok. 6–7 linii po ok. 89 znaków | – |
| 90 | 5 | `Data` | Data (wypełnienia wniosku) | zawsze | 8 cyfr DDMMRRRR, grzebień | R3 (osobny skrypt o tej samej treści) |

Miejsce na podpis z miejscowością (str. 5) nie jest polem PDF.

## 2. Reguły ze skryptów XFA

Szablon ma 108 skryptów, w tym jeden blok wspólnych funkcji `so`; różnych treści jest 44. Skrypty działają w Adobe Readerze. **pdf-lib ich nie uruchamia**, więc aplikacja musi odtworzyć potrzebne zależności sama **[W]**.

| ID | Pola | Zdarzenie | Działanie |
|---|---|---|---|
| R1 | str. 1, 2, 3 `PESEL`; str. 4 `PESEL2`, `PESEL1`; str. 5 `PESEL2` | wyjście z pola | Puste: pokazuje datę urodzenia i dokument tej osoby. Błędna suma: komunikat „Numer PESEL jest niepoprawny”, kasuje wpis, wraca do pola. Poprawny: ukrywa datę i dokument, przechodzi do imienia. **Ukrywa, ale nie czyści** wcześniej wpisanych wartości. |
| R2 | str. 4 `PESEL1`, str. 5 `PESEL2` | walidacja | Puste przechodzi, inaczej suma kontrolna (dodatkowo do R1). |
| R3 | 6 pól daty urodzenia i str. 5 `Data` | walidacja | Wzorzec `[0-9/. -]`, co najmniej 8 znaków, oraz obraz daty DDMMYYYY. Skrypt nie sprawdza zgodności z PESEL (ten kod jest wykomentowany) ani daty przyszłej. |
| R4 | str. 1 `Kodpocztowy` | wyjście | Niepusty musi mieć postać XX-XXX, inaczej komunikat i skasowanie. |
| R5 | str. 2 `NIP` | wyjście | Puste: pokazuje REGON, PESEL i dokument płatnika. Błędny: kasuje. Poprawny: ukrywa te trzy pola, przechodzi do nazwy. |
| R6 | str. 2 `REGON` | wyjście, zmiana | Jak R5 dla PESEL i dokumentu. Przy pisaniu przyjmuje tylko cyfry (nie dotyczy wklejania). Sprawdza **tylko 9 pierwszych cyfr**. |
| R7 | str. 2 `PESEL_1` | wyjście | Jak R5, dla dokumentu płatnika. |
| R8 | str. 2 `Numerrachunku` | zmiana, wyjście, walidacja | Tylko cyfry; wklejenie musi dać 26 znaków; suma kontrolna NRB. Odrzuca numer z `60000002` od trzeciej cyfry: „Podałeś rachunek NRS do opłacania składek, a nie rachunek bankowy na który ma być dokonana wypłata”. |
| R9 | `OrzeczenieTAK/NIE`, `Oswiadczenie2TAK/NIE` | klik | Zaznaczenie jednego gasi drugie. Ponowny klik pozwala zostawić oba puste. |
| R10 | `Oswiadczenie1TAK/NIE` | klik | TAK pokazuje `Tekst1` i gasi NIE. NIE gasi TAK, ukrywa i czyści `Tekst1`. |
| R11 | `Oswiadczenie3TAK/NIE/NIEZMIENILEM` | klik | Trzy odpowiedzi się wykluczają. TAK pokazuje `ZaznaczX4a–c`; NIE, „nie zmieniałem” i odznaczenie TAK gaszą je i ukrywają. |
| R12 | 12 pól dni (str. 3, 4, 5) i 12 pól `Zaznacz…` | układ strony, klik | Dni są otwarte tylko przy zaznaczonym wierszu; inaczej czyszczone i chronione. Wiersze **nie** wykluczają się. `Liczbadni1` (str. 4) nie ma tej reguły. |
| R13 | 10 pól drugiego rodzica (str. 3) i 10 pól małżonka (str. 4) | układ strony | Zaznaczone `Niemammalzonka` na danej stronie czyści i blokuje sekcję, a przez R12 także dni. |
| R14 | `Dane2TAK/NIE` (str. 3 i 4) | klik | Wykluczają się. TAK pokazuje wiersze, NIE je czyści i ukrywa. Na str. 3 jawnie czyści też dni, na str. 4 robi to dopiero R12. |
| R15 | 33 pola tekstowe | zmiana | Zamiana na wielkie litery. |

Funkcje `so.sprDaty` i `so.checkPESEL_Date` nie są używane przez żadne pole.

### Gdzie druk papierowy mówi co innego niż skrypt

| Temat | Druk | Skrypt |
|---|---|---|
| Kod pocztowy za granicą | pozwala podać państwo „inny niż polski” | R4 wymaga XX-XXX także wtedy |
| Dokument i data urodzenia | tylko „jeśli nie ma nadanego numeru PESEL” | R1 ukrywa pola, ale zostawia w nich dane |
| Dodatkowe identyfikatory płatnika | REGON, PESEL, dokument tylko przy braku poprzedniego | R5–R7 także tylko ukrywają |
| Małżonek będący rodzicem dziecka | nie podawać danych | brak kontroli |
| Wiek a pkt 2, wiersze a/b/c, limity dni | zależą od wieku i orzeczenia | brak kontroli |
| Puste TAK/NIE | pytania wymagają odpowiedzi | brak kontroli |
| TAK przy zasiłku bez żadnego wiersza | „podaj liczbę dni” | brak kontroli |
| Pole „drugi rodzic nieznany” | dotyczy drugiego rodzica | pole nazywa się `Niemammalzonka` |

### Błędy w skryptach

Sprawdziłem funkcje `so`, uruchamiając ich kod w Node.

- **REGON:** gdy reszta z dzielenia wynosi 10, przechodzi każda ostatnia cyfra. Przechodzi też 10-cyfrowy numer i 14-cyfrowy z błędnym końcem. Nie kopiować.
- **PESEL z roku 2000:** po utracie dwóch zer wiodących funkcja odrzuca poprawny numer, bo dopisuje tylko jedno zero. Czy Adobe rzeczywiście obcina zera, nie sprawdziłem **[?]**.
- **PESEL:** nie jest sprawdzana data w numerze, więc przechodzi miesiąc 99.
- **NIP, REGON, PESEL płatnika:** po błędzie odsłaniają datę urodzenia osoby pod opieką zamiast pól płatnika.
- **Numer rachunku i data:** wzorzec odrzuca też puste pole. Czy Adobe uruchamia go dla pustego pola, nie wiem **[?]**.

## 3. Ścieżki


### A. Wnioskodawca (str. 1, Twoje dane)

| ID | Warunek wejścia | Wypełnić | Zostawić puste | Miejsce lub cytat | Uwaga [W] / [?] |
|---|---|---|---|---|---|
| D-01 | ma PESEL | PESEL, Imie, Nazwisko, adres | Dataurodzenia, Rodzajseriainumerdokumentu | pod datą i dokumentem: „Podaj, jeśli nie masz nadanego numeru PESEL” |  |
| D-02 | nie ma PESEL | Dataurodzenia, Rodzajseriainumerdokumentu, Imie, Nazwisko, adres | PESEL | jw. |  |
| D-03 | adres polski | Ulica, Numerdomu, Kodpocztowy, Miejscowosc (Numerlokalu, jeśli jest) | Nazwapanstwa | „Podaj, jeśli Twój adres jest inny niż polski” | Brak ulicy lub lokalu: druk nie mówi, co wpisać. |
| D-04 | adres zagraniczny | jw. + Nazwapanstwa | – | jw. | Skrypt R4 odrzuca kod inny niż XX-XXX; druk papierowy nie ma tego ograniczenia. |
| D-05 | telefon podany / niepodany (2 warianty) | Numertelefonu / – | – / Numertelefonu | „To pole jest dobrowolne” |  |

### B. Płatnik składek (str. 2)

| ID | Warunek wejścia | Wypełnić | Zostawić puste | Miejsce lub cytat | Uwaga [W] / [?] |
|---|---|---|---|---|---|
| D-06 | ma NIP | NIP, Nazwaplatnika | REGON, PESEL_1, Rodzajseriainumerdokumentu_1 | „Podaj, jeśli nie ma nadanego NIP” (pod REGON) |  |
| D-07 | bez NIP, ma REGON | REGON, Nazwaplatnika | NIP, PESEL_1, Rodzajseriainumerdokumentu_1 | „Podaj, jeśli nie ma nadanego NIP” | Dwa warianty: 9 i 14 cyfr. |
| D-08 | bez NIP i REGON, ma PESEL | PESEL_1, Nazwaplatnika (imię i nazwisko) | NIP, REGON, Rodzajseriainumerdokumentu_1 | „Podaj, jeśli nie ma nadanego NIP, REGON” |  |
| D-09 | bez NIP, REGON i PESEL | Rodzajseriainumerdokumentu_1, Nazwaplatnika | NIP, REGON, PESEL_1 | „Podaj, jeśli nie ma nadanego NIP, REGON, PESEL” |  |

### C. Rachunek bankowy (str. 2)

| ID | Warunek wejścia | Wypełnić | Zostawić puste | Miejsce lub cytat | Uwaga [W] / [?] |
|---|---|---|---|---|---|
| D-10 | wypłata na rachunek | Numerrachunku | – | „To pole jest dobrowolne. Podaj, jeśli chcesz otrzymywać wypłatę zasiłku na rachunek bankowy.” |  |
| D-11 | bez rachunku | – | Numerrachunku | „Jeśli nie wypełnisz tego pola, zasiłek przekażemy Ci przekazem pocztowym na podany wyżej adres” |  |
| D-12 | rachunek zagraniczny (IBAN) | nie mieści się w polu | Numerrachunku | brak w druku | Pole ma 26 kratek na cyfry, bez liter. Druk nie mówi, jak podać taki rachunek. |

### D. Okres (str. 2)

| ID | Warunek wejścia | Wypełnić | Zostawić puste | Miejsce lub cytat | Uwaga [W] / [?] |
|---|---|---|---|---|---|
| D-13 | jeden okres (też jednodniowy) | Tekst1a: od–do | – | „Podaj datę lub daty (od–do), w których będziesz sprawował opiekę…” | Zapis jednego dnia (raz czy od–do) nie jest określony. |
| D-14 | kilka okresów | Tekst1a: kilka od–do | – | jw. („daty”) | Po ok. 4 zakresy w linii, 2 linie. |
| D-15 | jest zwolnienie i znany numer | Tekst1a: okres + seria i numer | – | „…jeśli otrzymałeś zaświadczenie lekarskie – serię i numer tego zwolnienia (jeśli pamiętasz)” |  |
| D-16 | brak zwolnienia lub numer niepamiętany | Tekst1a: sam okres | seria i numer | jw. |  |
| D-17 | okres przez Nowy Rok | Tekst1a | – | brak w druku; tylko limity „w roku kalendarzowym” (str. 7) i pytania „w danym roku kalendarzowym” (str. 3–5) | Druk nie mówi, czy składać jeden, czy dwa wnioski ani którego roku dotyczą odpowiedzi. |

### E. Osoba pod opieką (str. 2)

| ID | Warunek wejścia | Wypełnić | Zostawić puste | Miejsce lub cytat | Uwaga [W] / [?] |
|---|---|---|---|---|---|
| D-18 | ma PESEL | PESEL, Imie, pokrewienstwo (=nazwisko), Nazwisko (=stopień pokrewieństwa) | Dataurodzenia, Rodzajseriainumerdokumentu | „Podaj, jeśli nie ma nadanego numeru PESEL” |  |
| D-19 | nie ma PESEL | Dataurodzenia, Rodzajseriainumerdokumentu, Imie, pokrewienstwo, Nazwisko | PESEL | jw. |  |
| D-20 | noworodek bez PESEL, dokumentu lub imienia | Dataurodzenia, nazwisko, stopień pokrewieństwa | PESEL, być może dokument i imię | Informacja, str. 8 pliku (o zaświadczeniu lekarskim): „imię, o ile dziecku zostało już nadane” | Sam formularz nie opisuje tej sytuacji. |
| D-21 | dziecko z orzeczeniem | OrzeczenieTAK | OrzeczenieNIE | „Jeżeli występujesz o opiekę nad dzieckiem to podaj czy dziecko ma orzeczenie…” |  |
| D-22 | dziecko bez orzeczenia | OrzeczenieNIE | OrzeczenieTAK | jw. |  |
| D-23 | osoba nie jest dzieckiem (małżonek, rodzic, teść…) | dane osoby jak D-18/D-19 | OrzeczenieTAK, OrzeczenieNIE, cała sekcja drugiego rodzica | jw. („Jeżeli występujesz o opiekę nad dzieckiem”) |  |
| D-24 | dziecko pełnoletnie, chore | dane osoby; Oswiadczenie2 | niejasne: orzeczenie i drugi rodzic | Informacja str. 6: „innym chorym członkiem rodziny, w tym również dzieckiem pełnoletnim” | Druk nie mówi, czy orzeczenie i drugi rodzic dotyczą dorosłego dziecka. |

### F. Oświadczam, że: pkt 1 i 2 (str. 3)

| ID | Warunek wejścia | Wypełnić | Zostawić puste | Miejsce lub cytat | Uwaga [W] / [?] |
|---|---|---|---|---|---|
| D-25 | pkt 1: domownik nie może zapewnić opieki | Oswiadczenie1NIE | Oswiadczenie1TAK, Tekst1 | pkt 1 |  |
| D-26 | pkt 1: domownik może, w części dni | Oswiadczenie1TAK, Tekst1 | Oswiadczenie1NIE | „Jeżeli TAK, podaj w jakich dniach inny domownik może sprawować opiekę” |  |
| D-27 | pkt 1: domownik może, we wszystkie dni | Oswiadczenie1TAK, Tekst1 | Oswiadczenie1NIE | jw.; Informacja str. 7: zasiłek, „jeśli nie ma innych członków rodziny mogących zapewnić opiekę” | Ryzyko braku prawa do zasiłku (wniosek z Informacji). |
| D-28 | pkt 1 = TAK, chore dziecko do 2 lat | Oswiadczenie1TAK, Tekst1 | Oswiadczenie1NIE | Informacja str. 7: „Warunek ten nie dotyczy opieki nad chorym dzieckiem w wieku do 2 lat” | TAK nie pozbawia tu zasiłku. |
| D-29 | pkt 1: domownik jest, ale nie liczy się jako mogący zapewnić opiekę (chory, prowadzi działalność, po nocnej zmianie…) | Oswiadczenie1NIE | Oswiadczenie1TAK, Tekst1 | Informacja str. 7: „Członkiem rodziny, który może zapewnić opiekę, nie jest osoba: …” |  |
| D-30 | pkt 2 = TAK: dziecko powyżej 14 lat lub chory członek rodziny we wspólnym gospodarstwie | Oswiadczenie2TAK | Oswiadczenie2NIE | pkt 2 |  |
| D-31 | pkt 2 = NIE: ta sama osoba, brak wspólnego gospodarstwa | Oswiadczenie2NIE | Oswiadczenie2TAK | pkt 2; Informacja str. 6: członek rodziny „jeżeli pozostajesz z nimi we wspólnym gospodarstwie” | Ryzyko braku prawa do zasiłku. |
| D-32 | pkt 2: dziecko do 14 lat | druk nie rozstrzyga: NIE albo oba puste | Oswiadczenie2TAK | pkt 2 mówi tylko o dziecku „w wieku powyżej 14 lat lub chorym członkiem rodziny” | Projekt wybiera NIE [U]. Druk tego ani nie nakazuje, ani nie zakazuje. |

### G. Oświadczam, że: pkt 3, zmiana płatnika (str. 3)

| ID | Warunek wejścia | Wypełnić | Zostawić puste | Miejsce lub cytat | Uwaga [W] / [?] |
|---|---|---|---|---|---|
| D-33 | płatnik bez zmiany w roku | Oswiadczenie3NIEZMIENILEM | Oswiadczenie3TAK, Oswiadczenie3NIE, ZaznaczX4a–c, Liczbadni3a–c | „Nie zmieniałem płatnika” |  |
| D-34 | zmiana, bez zasiłku od poprzedniego | Oswiadczenie3NIE | Oswiadczenie3TAK, Oswiadczenie3NIEZMIENILEM, ZaznaczX4a–c, Liczbadni3a–c | „Jeżeli w danym roku kalendarzowym zmieniłeś płatnika składek, to podaj czy od poprzedniego płatnika otrzymałeś zasiłek opiekuńczy” |  |
| D-35 | zmiana, zasiłek z wiersza a | Oswiadczenie3TAK, ZaznaczX4a, Liczbadni3a | pozostałe wiersze, NIE, NIEZMIENILEM | „Jeżeli TAK, to podaj liczbę dni:” wiersz a |  |
| D-36 | zmiana, zasiłek z wiersza b | Oswiadczenie3TAK, ZaznaczX4b, Liczbadni3b | pozostałe wiersze, NIE, NIEZMIENILEM | „Jeżeli TAK, to podaj liczbę dni:” wiersz b |  |
| D-37 | zmiana, zasiłek z wiersza c | Oswiadczenie3TAK, ZaznaczX4c, Liczbadni3c | pozostałe wiersze, NIE, NIEZMIENILEM | „Jeżeli TAK, to podaj liczbę dni:” wiersz c |  |
| D-38 | zmiana, kilka wierszy naraz (ab, ac, bc, abc) | Oswiadczenie3TAK i każda para ZaznaczX4 + Liczbadni3 | niewybrane wiersze | jw.; skrypty nie wykluczają wierszy | Kilku poprzednich płatników: druk zna tylko „poprzedniego”; sumowanie nieokreślone. |

### H. Drugi rodzic (str. 3)

| ID | Warunek wejścia | Wypełnić | Zostawić puste | Miejsce lub cytat | Uwaga [W] / [?] |
|---|---|---|---|---|---|
| D-39 | opieka nie nad dzieckiem | – | cała sekcja, także pole „nieznany” | „Wpisz dane dotyczące drugiego rodzica dziecka, jeśli występujesz o opiekę nad dzieckiem” |  |
| D-40 | dziecko, drugi rodzic nieznany | Niemammalzonka (str. 3) | PESEL, dokument, Dataurodzenia, Imie, Nazwisko, Dane2TAK, Dane2NIE, ZaznaczX2a–c, Liczbadni2a–c | „drugi rodzic dziecka nieznany”; R13 |  |
| D-41 | rodzic ma PESEL | PESEL, Imie, Nazwisko, Dane2TAK albo Dane2NIE | Dataurodzenia, dokument, Niemammalzonka | „Podaj, jeśli nie ma nadanego numeru PESEL” |  |
| D-42 | rodzic bez PESEL | dokument, Dataurodzenia, Imie, Nazwisko, Dane2TAK/NIE | PESEL, Niemammalzonka | jw. |  |
| D-43 | nie brał zasiłku w roku | Dane2NIE | Dane2TAK, ZaznaczX2a–c, Liczbadni2a–c | „Czy w danym roku kalendarzowym otrzymał zasiłek opiekuńczy” |  |
| D-44 | brał, wiersz a | Dane2TAK, ZaznaczX2a, Liczbadni2a | pozostałe wiersze, Dane2NIE | „Jeżeli TAK, to podaj liczbę dni:” wiersz a |  |
| D-45 | brał, wiersz b | Dane2TAK, ZaznaczX2b, Liczbadni2b | pozostałe wiersze, Dane2NIE | „Jeżeli TAK, to podaj liczbę dni:” wiersz b |  |
| D-46 | brał, wiersz c | Dane2TAK, ZaznaczX2c, Liczbadni2c | pozostałe wiersze, Dane2NIE | „Jeżeli TAK, to podaj liczbę dni:” wiersz c |  |
| D-47 | brał, kilka wierszy (ab, ac, bc, abc) | Dane2TAK i każda para | niewybrane wiersze, Dane2NIE | jw. | Pytanie dotyczy każdego zasiłku w roku, także na inne dzieci i osoby. |
| D-48 | drugi rodzic zmarł, ma odebrane prawa, brak kontaktu, dane nieznane częściowo | druk nie określa | druk nie określa | brak w druku; jest tylko „nieznany” | Do rozstrzygnięcia poza drukiem. |

### I. Małżonek (str. 4)

| ID | Warunek wejścia | Wypełnić | Zostawić puste | Miejsce lub cytat | Uwaga [W] / [?] |
|---|---|---|---|---|---|
| D-49 | opieka nad dzieckiem, małżonek jest jego rodzicem | – | cała sekcja, także „nie mam małżonka” | „Nie podawaj danych małżonka, jeśli występujesz o opiekę na [sic] dzieckiem i Twój małżonek jest rodzicem dziecka” |  |
| D-50 | brak małżonka (każda osoba pod opieką, także dziecko) | Niemammalzonka (str. 4) | reszta sekcji | „nie mam małżonka”; R13 | Dotyczy też rodziców dziecka, którzy nie są małżeństwem. |
| D-51 | opieka nad dzieckiem, małżonek NIE jest jego rodzicem | dane małżonka, Dane2TAK/NIE; równolegle osobno drugi rodzic (str. 3) | Niemammalzonka (str. 4) | odwrotność zdania z D-49 |  |
| D-52 | opieka nad dorosłym członkiem rodziny, jest małżonek | dane małżonka, Dane2TAK/NIE | Niemammalzonka; sekcja drugiego rodzica | sekcja na str. 4; zakaz dotyczy tylko opieki nad dzieckiem | Gdy chorym jest sam małżonek, jego dane trafiłyby na str. 2 i 4; druk nie robi wyjątku. |
| D-53 | małżonek bez PESEL | Rodzajseriainumerdokumentu2, Dataurodzenia, Imie2, Nazwisko2, Dane2TAK/NIE | PESEL2 | „Podaj, jeśli nie ma nadanego numeru PESEL” | Z PESEL: PESEL2 wypełniony, dokument i data puste. |
| D-54 | nie brał zasiłku | Dane2NIE | Dane2TAK, ZaznaczX2a–c, Liczbadni2a–c | „Czy w danym roku kalendarzowym otrzymał zasiłek opiekuńczy” |  |
| D-55 | brał, wiersz a | Dane2TAK, ZaznaczX2a, Liczbadni2a | pozostałe wiersze, Dane2NIE | „Jeżeli TAK, to podaj liczbę dni:” wiersz a |  |
| D-56 | brał, wiersz b | Dane2TAK, ZaznaczX2b, Liczbadni2b | pozostałe wiersze, Dane2NIE | „Jeżeli TAK, to podaj liczbę dni:” wiersz b |  |
| D-57 | brał, wiersz c | Dane2TAK, ZaznaczX2c, Liczbadni2c | pozostałe wiersze, Dane2NIE | „Jeżeli TAK, to podaj liczbę dni:” wiersz c |  |
| D-58 | brał, kilka wierszy | Dane2TAK i każda para | niewybrane wiersze, Dane2NIE | jw. |  |

### J. Inny członek rodziny (str. 4 pkt 1, str. 5 pkt 2)

| ID | Warunek wejścia | Wypełnić | Zostawić puste | Miejsce lub cytat | Uwaga [W] / [?] |
|---|---|---|---|---|---|
| D-59 | nikt inny nie brał zasiłku | – | oba punkty w całości | oba punkty zaczynają się od „Jeśli inny członek rodziny…”; podpowiedź: „jeśli nie było takiej osoby, pomiń to i następne pięć pól” |  |
| D-60 | pkt 1: brał na tę samą osobę, ma PESEL | PESEL1, Imie1, Nazwisko1, Liczbadni1 | Dataurodzenia2, Rodzajseriainumerdokumentu1 | „…z tytułu sprawowania opieki nad osobą, na którą wnioskujesz… podaj jego dane oraz liczę [sic] dni” | Bez podziału na wiersze a/b/c. |
| D-61 | pkt 1, bez PESEL | Rodzajseriainumerdokumentu1, Dataurodzenia2, Imie1, Nazwisko1, Liczbadni1 | PESEL1 | „Podaj, jeśli nie ma nadanego numeru PESEL” |  |
| D-62 | pkt 2: brał na inną osobę, wiersz a | PESEL2, Imie2, Nazwisko2, ZaznaczX2a, Liczbadni2a, Stopiespokrewienstwa2a, Stopienpokrewienstwa2b (str. 5) | pozostałe wiersze, Dataurodzenia, dokument2 | „…nad innym dzieckiem niż to, na które wnioskujesz… lub innym członkiem Twojej rodziny niż ten…”; wiersz a |  |
| D-63 | pkt 2: brał na inną osobę, wiersz b | PESEL2, Imie2, Nazwisko2, ZaznaczX2b, Liczbadni2b, Stopiespokrewienstwa2a, Stopienpokrewienstwa2b (str. 5) | pozostałe wiersze, Dataurodzenia, dokument2 | „…nad innym dzieckiem niż to, na które wnioskujesz… lub innym członkiem Twojej rodziny niż ten…”; wiersz b |  |
| D-64 | pkt 2: brał na inną osobę, wiersz c | PESEL2, Imie2, Nazwisko2, ZaznaczX2c, Liczbadni2c, Stopiespokrewienstwa2a, Stopienpokrewienstwa2b (str. 5) | pozostałe wiersze, Dataurodzenia, dokument2 | „…nad innym dzieckiem niż to, na które wnioskujesz… lub innym członkiem Twojej rodziny niż ten…”; wiersz c |  |
| D-65 | pkt 2, kilka wierszy | jw. i każda para | niewybrane wiersze | jw. | Jedno pole „nad” na wszystkie osoby. |
| D-66 | pkt 2, bez PESEL | Rodzajseriainumerdokumentu2, Dataurodzenia, Imie2, Nazwisko2, wiersze, oba stopnie pokrewieństwa | PESEL2 | „Podaj, jeśli nie ma nadanego numeru PESEL” |  |
| D-67 | pkt 1 i pkt 2 naraz (ta sama osoba albo dwie różne) | oba punkty | – | punkty są niezależne; druk nie wyklucza |  |
| D-68 | więcej niż jedna osoba w tym samym punkcie | pierwsza w polach, reszta np. w Uwagach | – | brak w druku | Uwagi to propozycja autora, nie instrukcja ZUS. |

### K. Noworodek, dodatkowy zasiłek do 56 dni (str. 1 i 7)

| ID | Warunek wejścia | Wypełnić | Zostawić puste | Miejsce lub cytat | Uwaga [W] / [?] |
|---|---|---|---|---|---|
| D-69 | wniosek na noworodka: matka w szpitalu / porzuciła dziecko / niezdolna do samodzielnej egzystencji / znaczny stopień niepełnosprawności (4 warianty) | zwykłe pola wniosku; brak pola na powód | – | str. 1: „dodatkowego zasiłku opiekuńczego… w okresie do 8 tygodni po porodzie, jeżeli ubezpieczona matka dziecka przebywa w szpitalu/ porzuciła dziecko/…” | Wnioskodawcą może być też inny członek rodziny. |
| D-70 | ktoś brał już dodatkowy zasiłek w tym roku | wiersze a–c i Liczbadni1 bez tych dni | dni dodatkowego zasiłku | Instrukcja pkt 5, str. 1: „nie wliczaj dodatkowego zasiłku, w wymiarze do 56 dni…” | Gdy brał TYLKO dodatkowy zasiłek, druk nie mówi, czy zaznaczyć TAK. |

### L. Uwagi, data, podpis (str. 5)

| ID | Warunek wejścia | Wypełnić | Zostawić puste | Miejsce lub cytat | Uwaga [W] / [?] |
|---|---|---|---|---|---|
| D-71 | bez uwag / z uwagami (2 warianty) | – / Tekst1 | Tekst1 / – | sekcja „Uwagi”; podpowiedź: „Jeśli potrzebujesz, wpisz swoje uwagi” |  |
| D-72 | data i podpis | Data; odręcznie „Miejscowość i podpis wnioskodawcy” | – | str. 5 | Miejscowość przy podpisie nie jest polem PDF, trzeba ją dopisać ręcznie. |

### M. Powód opieki i załączniki (Informacja, str. 6–9; druk nie ma pola na powód)

| ID | Warunek wejścia | Wypełnić | Zostawić puste | Miejsce lub cytat | Uwaga [W] / [?] |
|---|---|---|---|---|---|
| D-73 | chore dziecko lub inny chory członek rodziny | Tekst1a z numerem zwolnienia | – | cz. IV: e-ZLA, wydruk e-ZLA, formularz z systemu albo zaświadczenie zagraniczne | Zagraniczne: tłumaczenie, chyba że z UE/EOG/Szwajcarii/kraju z umową. |
| D-74 | zdrowe dziecko do 8 lat: zamknięty żłobek, klub, przedszkole, szkoła | Tekst1a bez numeru zwolnienia | – | str. 6: „powiadomiony w terminie krótszym niż 7 dni przed dniem ich zamknięcia”; załącznik: oświadczenie |  |
| D-75 | zdrowe dziecko do 8 lat: choroba niani lub dziennego opiekuna | jw. | – | str. 6 i 8; załącznik: oświadczenie lub zaświadczenie |  |
| D-76 | zdrowe dziecko: izolacja | jw. | – | str. 8: „Decyzja o konieczności izolacji dziecka” | Izolacja jest tylko w wykazie dokumentów, nie w części I. |
| D-77 | zdrowe dziecko do 8 lat albo niepełnosprawne do 18: poród, choroba lub pobyt w szpitalu stałego opiekuna | jw.; przy niepełnosprawnym OrzeczenieTAK | – | str. 6, 8, 9; załącznik: zaświadczenie na zwykłym druku, przy niepełnosprawnym także orzeczenie |  |
| D-78 | chore dziecko niepełnosprawne 14–18 lat | OrzeczenieTAK, Oswiadczenie2TAK/NIE | – | str. 6, 7, 9; załącznik: orzeczenie |  |
| D-79 | zasiłek wypłaca ZUS (nie pracodawca) | bez zmian w Z-15 | – | str. 9: Z-3 / Z-3a / ZAS-12; nie dotyczy działalności, osób współpracujących, duchownych, marynarzy |  |

### N. Limity (Informacja cz. II, str. 7; wpływają na walidator, nie na pola)

| ID | Warunek wejścia | Wypełnić | Zostawić puste | Miejsce lub cytat | Uwaga [W] / [?] |
|---|---|---|---|---|---|
| D-80 | 60 dni | wiersz a | – | „60 dni… zdrowym dzieckiem do lat 8 lub chorym dzieckiem do lat 14, w tym także dzieckiem niepełnosprawnym w tym wieku” |  |
| D-81 | 30 dni | wiersz c | – | „30 dni…” zdrowe niepełnosprawne 8–18 lub chore niepełnosprawne 14–18 |  |
| D-82 | 14 dni | wiersz b | – | „14 dni… chorym dzieckiem w wieku ponad 14 lat lub innym chorym członkiem rodziny” |  |
| D-83 | limit łączny | suma a+b+c wszystkich osób | – | „Łączny okres… nie może przekroczyć 60 dni… do wszystkich członków rodziny uprawnionych…, niezależnie od ich liczby” |  |
| D-84 | tylko dziecko niepełnosprawne i inny chory, brak innych dzieci do 14 lat | suma b+c | – | „łącznie za okres nie dłuższy niż 30 dni…, w tym nie dłużej niż 14 dni na opiekę nad chorym członkiem rodziny” |  |

### Główne kombinacje [W]

Osie są w dużej części niezależne, więc wystarczy test każdej ścieżki osobno i kilka kombinacji:

| Kombinacja | Drugi rodzic (str. 3) | Małżonek (str. 4) |
|---|---|---|
| dziecko, rodzice są małżeństwem | dane | cała sekcja pusta |
| dziecko, rodzice bez ślubu, wnioskodawca bez małżonka | dane | „nie mam małżonka” |
| dziecko, wnioskodawca w małżeństwie z kimś innym | dane | dane małżonka |
| dziecko, rodzic nieznany, brak małżonka | „nieznany” | „nie mam małżonka” |
| dziecko, rodzic nieznany, jest małżonek | „nieznany” | dane małżonka |
| dorosły chory, jest małżonek | pusta | dane małżonka |
| dorosły chory, brak małżonka | pusta | „nie mam małżonka” |

## 4. Pułapki PDF

1. **Zamienione pola na str. 2.** `Nazwisko` leży przy „Stopień pokrewieństwa”, a `pokrewienstwo` przy „Nazwisko”. Potwierdzają to położenie, podpowiedzi i obraz strony. Mapowanie po nazwie zamieni wartości, a test „pole istnieje” tego nie wykryje.
2. **`Niemammalzonka` jest dwa razy.** Str. 3 znaczy „drugi rodzic nieznany”, str. 4 „nie mam małżonka”.
3. **Powtórzone nazwy.** 19 nazw występuje na kilku stronach; trzeba używać pełnej ścieżki ze stroną. `Tekst1` to na str. 3 dni domownika, na str. 5 Uwagi.
4. **Mylące sufiksy.** Str. 4: małżonek ma `PESEL2`, `Imie2`, ale `Dataurodzenia`; inny członek rodziny ma `PESEL1`, `Imie1`, ale `Dataurodzenia2`. Str. 3: pkt 3 używa `ZaznaczX4` z `Liczbadni3`. Str. 2: płatnik ma `PESEL_1`, a osoba pod opieką `PESEL`.
5. **Literówka** w nazwie: `Stopiespokrewienstwa2a`, obok poprawne `Stopienpokrewienstwa2b`.
6. **Podpowiedzi małżonka** (str. 4) mówią błędnie o „drugim rodzicu”. Nie służą jako opis pola.
7. **Liczby 3-cyfrowe nie wejdą.** Wszystkie 13 pól dni ma limit 2 znaków. pdf-lib przy dłuższym tekście powinien zgłosić błąd (z wiedzy ogólnej, nie sprawdzone **[?]**). Aplikacja ma ostrzec wcześniej, a nie przerwać tworzenie PDF. Dni ujemne, zero i ułamki też wymagają ostrzeżenia **[W]**.
8. **Limity długości:** PESEL 11, NIP 10, REGON 14, rachunek 26, data 8. Przed wpisaniem usunąć spacje, myślniki, kropki i „PL”; daty zapisać jako DDMMRRRR.
9. **Pola tekstowe nie mają limitu w PDF, ale są nieprzewijalne** i mają stałą czcionkę 10 pt (wieloliniowe 9 pt). Zbyt długi tekst zostanie ucięty lub wyjdzie poza ramkę po spłaszczeniu. Szczególnie: nazwa płatnika (ok. 49 znaków), stopnie pokrewieństwa na str. 5 (ok. 26), okres (ok. 2 linie).
10. **12 pól dni ma ReadOnly.** Projekt podaje, że pdf-lib je wypełnia; nie powtarzałem tej próby.
11. **Pola wyboru są niezależne**, nie są grupami. Nic w pliku nie pilnuje jednej odpowiedzi. Wartość włączona to `1`, wyłączona `Off`.
12. **PDF zawiera XFA oraz podpis uprawnień Adobe** (`/Perms/UR3`). Zmiana pliku unieważnia ten podpis, a pozostawione XFA może pokazać inne dane niż pola **[W]**. Usunąć jedno i drugie; sprawdzić w Adobe Readerze.
13. **`pola.tsv` ma znaki końca linii wewnątrz trzech podpowiedzi** (wiersze c na str. 3 i 4). Zwykły czytnik CSV pokaże 93 wiersze zamiast 90.
14. **Pola dni są węższe niż ramki na druku** (ok. 12 pt), więc cyfry stoją ciasno w środku ramki. Sprawdzić wyglądem.

## 5. Rozbieżności z projektem aplikacji

### Błędne lub ryzykowne

1. **Pominięcie sekcji małżonka psuje część wniosków na dziecko** (projekt, sekcja 2). Pusta sekcja jest poprawna tylko wtedy, gdy małżonek jest rodzicem dziecka (D-49). Osoba bez małżonka zaznacza „nie mam małżonka” (D-50), a osoba w małżeństwie z kimś innym podaje jego dane (D-51). Minimum dla MVP: jedno pytanie o małżonka z trzema odpowiedziami i ostrzeżenie.
2. **Brak „drugi rodzic nieznany”** (D-40). MVP zakłada znanego rodzica.
3. **„Zaznacza właściwy wiersz” (liczba pojedyncza).** Druk pozwala na kilka wierszy naraz, każdy z własną liczbą dni.
4. **Zmiana płatnika = TAK: „prosi o liczbę dni”.** Potrzebne są trzy liczby, osobno dla a, b i c. Historia nie zapisuje, u którego płatnika były dni, więc nie podpowie tej liczby.
5. **Licznik sumuje dwoje rodziców**, a limit obejmuje wszystkich uprawnionych członków rodziny. Ekran powinien mówić, że nie liczy np. babci; druk pyta o nią na str. 4–5.
6. **Brak wyłączenia dodatkowego zasiłku na noworodka** (do 56 dni). Instrukcja pkt 5 zabrania wliczać te dni, a licznik nie odróżnia takich wpisów.
7. **Testy PDF nie wykryją zamiany pól na str. 2.** Projekt sprawdza, czy pole istnieje i czy wartość jest „na właściwej stronie”; `Nazwisko` i `pokrewienstwo` są na tej samej stronie. Test musi sprawdzać położenie wartości względem etykiety, a zatwierdzony wzorzec obrazu musi najpierw obejrzeć człowiek.

### Pominięte

8. Limit łączny 30 dni, gdy jest tylko dziecko niepełnosprawne i inny chory (D-84).
9. Wyjątek dla chorego dziecka do 2 lat przy domowniku = TAK (D-28). Walidator wieku ma progi 8, 14 i 18, bez 2.
10. Płatnik bez NIP, wnioskodawca i drugi rodzic bez PESEL, adres zagraniczny, puste konto: sekcja 5 projektu opisuje wariant bez PESEL tylko dla dziecka. Potrzebna też reguła „wyższy identyfikator jest, więc niższy zostaje pusty”.
11. Pole Uwagi nie ma ekranu w MVP.
12. Walidatory: suma REGON; rachunek NRS (`60000002`); format kodu pocztowego; dni ponad 99; tekst dłuższy niż pole; zgodność daty urodzenia z PESEL.
13. Dziecko z orzeczeniem w wieku 14–18 lat, chore, to wiersz c, nie b. Tabela projektu tego nie rozstrzyga, bo wiersz b mówi ogólnie „chore powyżej 14 lat”.
14. Zdrowe dziecko: wniosek wygląda tak samo, ale wymaga innych załączników i nie ma numeru zwolnienia. Projekt pozwala zmienić rodzaj tylko w historii, już po utworzeniu PDF.
15. Miejscowość przy podpisie trzeba dopisać ręcznie. Warto to pokazać po utworzeniu PDF.

### Zgodne z drukiem

Limity 60/30/14, wykluczanie odpowiedzi, wielkie litery, strony 1–5, pytanie o drugiego rodzica w skali roku kalendarzowego, „nie zmieniałem” jako trzecia odpowiedź.

### Nierozstrzygnięte przez druk [?]

- Pkt 2 dla dziecka do 14 lat: NIE czy puste.
- Dzień 14. urodzin: druk pisze „do lat 14”, „powyżej 14 lat” i „ponad 14 lat”. Dla 8 i 18 lat Informacja mówi „do ukończenia”.
- Okres przez Nowy Rok, kilku poprzednich płatników, kilku „innych członków rodziny”.
- TAK czy NIE, gdy drugi rodzic brał wyłącznie dodatkowy zasiłek na noworodka.
- Orzeczenie i drugi rodzic przy chorym dziecku pełnoletnim.
- Drugi rodzic znany, ale nieżyjący lub bez kontaktu.
- Dni kalendarzowe czy robocze: formularz i Informacja tego nie mówią.
