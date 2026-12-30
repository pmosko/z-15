# Z-15: objaśnienia, praktyka i sytuacje do scenariuszy

Stan na 30.12.2026. Oznaczenia: **[P]** potwierdzone w źródle, **[W]** wniosek z kilku źródeł, **[?]** niepewne lub brak odpowiedzi.
Osoby i daty są zmyślone. Ustawę czyta ktoś inny; tu jest praktyka i objaśnienia.

**Zastrzeżenie o metodzie.** Druk, podpowiedzi pól i skrypty czytałem bezpośrednio z plików lokalnych. Strony WWW czytałem przez narzędzie, które oddaje streszczenie strony, a nie jej pełny tekst. „Strona nie mówi” znaczy więc: nie było tego w streszczeniu.

## 1. Źródła

| ID | Tytuł | Adres | Data | Odczyt |
|---|---|---|---|---|
| D1 | Druk Z-15 (nr 2931/26) z Instrukcją i Informacją | plik `druk.txt` | obowiązuje od 24.10.2026 | bezpośrednio, całość |
| D2 | Podpowiedzi pól druku | plik `pola.tsv` | jw. | bezpośrednio |
| D3 | Skrypty druku „do wypełnienia” | plik `xfa-template.xml` | jw. | bezpośrednio, początki skryptów (dłuższe ucięte) |
| Z1 | Strona druku Z-15 | https://www.zus.pl/-/oswiadczenie-zus-z-15 | pliki elektroniczne 20.11.2026 | streszczenie |
| Z2 | Kolejne uproszczenia w zasiłkach | https://www.zus.pl/-/kolejne-uproszczenia-w-zasi%C5%82kach | 22.10.2026 | streszczenie |
| Z3 | Od lipca prostsze zasady składania wniosków o zasiłki | https://www.zus.pl/-/od-lipca-prostsze-zasady-sk%C5%82adania-wniosk%C3%B3w-o-zasi%C5%82ki | 1.07.2026 | streszczenie |
| Z4 | Prawo do zasiłku i okres przysługiwania | https://www.zus.pl/swiadczenia/zasilki/zasilek-opiekunczy/prawo-do-zasilku-i-okres-przyslugiwania | publikacja 26.11.2018, aktualizacja nieustalona | streszczenie |
| Z5 | Niezbędne dokumenty | https://www.zus.pl/swiadczenia/zasilki/zasilek-opiekunczy/niezbedne-dokumenty | 24.10.2026 | streszczenie |
| Z6 | E-ZLA: jesteś pracownikiem i ubiegasz się o zasiłek opiekuńczy | https://www.zus.pl/elektroniczne-zwolnienia-lekarskie-e-zla-/e-zla-informacje-dla-ubezpieczonych/otrzymales-e-zla-jakie-dokumenty-powinienes-zlozyc-aby-otrzymac-zasilek-opiekunczy/jestes-pracownikiem-i-ubiegasz-sie-o-zasilek-opiekunczy | brak; **nieaktualna co do druków** (Z-15A/Z-15B) | streszczenie, bez końcówki |
| Z7 | Karta usługi: opieka nad zdrowym dzieckiem do lat 8 | https://www.zus.pl/-/jak-uzyskac-zasilek-opiekunczy-z-tytulu-opieki-nad-dzieckiem-zdrowym-do-lat-8 | brak | streszczenie, bez końcówki |
| G1 | Uzyskaj zasiłek opiekuńczy na opiekę nad chorym dzieckiem | https://www.gov.pl/web/gov/uzyskaj-zasilek-opiekunczy-na-opieke-nad-chorym-dzieckiem | 23.11.2026 | streszczenie |
| I1 | Infor: wyjaśnienia ZUS, terminy i dokumentowanie (z przykładami) | https://kadry.infor.pl/wiadomosci/6307638,zasilek-opiekunczy-terminy-dokumentowanie-wyjasnienia-zus.html | brak; sprzed nowego druku | streszczenie, bez końcówki |
| I2 | Infor: zasiłek za dni wolne od pracy | https://kadry.infor.pl/kadry/ubezpieczenia/zasilki_i_inne_swiadczenia/84474,Czy-nalezy-wyplacic-zasilek-opiekunczy-rowniez-za-dni-wolne-od-pracy.html | 28.08.2008, **stary** | streszczenie |
| K1 | Gazeta Prawna: wniosek nie zawsze elektronicznie | https://www.gazetaprawna.pl/praca/ubezpieczenia/artykuly/11280267,wniosek-o-zasilek-opiekunczy-nie-zawsze-elektronicznie-w-jakich-przyp.html | stan po 1.07.2026 | streszczenie |
| K2 | Poradnik Przedsiębiorcy: jak wypełnić Z-15A | https://poradnikprzedsiebiorcy.pl/-jak-wypelnic-wniosek-z-15a-o-zasilek-za-czas-sprawowania-opieki-nad-dzieckiem | 16.02.2026, **poprzedni druk** | streszczenie |
| K3 | Bezprawnik: nowy wniosek Z-15 | https://bezprawnik.pl/nowy-wniosek-z-15/ | 24.10.2026 | streszczenie |
| K4 | PIT.pl: jeden wniosek zamiast dwóch | https://www.pit.pl/zasilki/od-24-pazdziernika-2026-r-nowe-druki-zus-jeden-uproszczony-wniosek-zastapi-dwa-stare | 26.10.2026 | streszczenie |
| K5 | Rzeczpospolita: jedno zwolnienie, choć etaty dwa | https://pro.rp.pl/prawo-w-firmie/art3859041-jedno-zwolnienie-lekarskie-choc-etaty-dwa | 6.03.2016, **stary** | streszczenie |

**Nie znalezione / nie przeczytane:** komentarz ZUS do ustawy zasiłkowej (wyszukiwanie nie dało aktualnego tekstu), oficjalne pytania i odpowiedzi do nowego Z-15, oficjalna instrukcja „pole po polu” poza samym drukiem.

## 2. Sytuacje

### Wzór podstawowy (WP)
Jeśli sytuacja nie mówi inaczej, wniosek wygląda tak:
- Dane swoje i płatnika. Przy numerze PESEL data urodzenia i dokument zostają puste; przy NIP puste są REGON, PESEL i dokument płatnika (D1, D3) **[P]**.
- Okres: data lub daty od–do, seria i numer ZLA nieobowiązkowe (D1) **[P]**.
- Dziecko: PESEL, imię, nazwisko, stopień pokrewieństwa; orzeczenie TAK albo NIE.
- Pyt. 1: NIE, pole dni puste. Pyt. 2: NIE dla dziecka poniżej 14 lat (3.6). Pyt. 3: „nie zmieniałem”.
- Drugi rodzic: dane i odpowiedź NIE, wiersze i dni puste.
- Małżonek: pusto, gdy jest drugim rodzicem. Inni członkowie rodziny i Uwagi: pusto.
- Data wypełnienia, miejscowość i podpis.
- Załącznik: brak osobnego papieru przy e-ZLA widocznym u płatnika (Z6).

Wiersze liczby dni: **a** = do 8 lat / chore do 14 lat; **b** = chore powyżej 14 lat lub inny członek rodziny; **c** = niepełnosprawne 8–18 lat (rodzic niedostępny) lub chore niepełnosprawne 14–18 lat.

### Okresy

| ID | Sytuacja | Wypełnienie (różnice od WP) | Załączniki | Pewność i źródło |
|---|---|---|---|---|
| S-01 | Rodzic, chore dziecko 5 lat, **jeden dzień** (czw. 07.01.2027) | Okres: jedna data albo ta sama data od–do. Licznik +1 | e-ZLA | [P] „datę lub daty” D1. Zapis z powtórzoną datą [W] |
| S-02 | To samo dziecko, **kilka osobnych okresów** (07.01 oraz 14–15.01) | Oba okresy w jednym polu, z numerem ZLA przy każdym, jeśli znany. Licznik +3 | e-ZLA na każdy okres | Pole dopuszcza „daty” [P] D1. Czy kadry wolą osobne wnioski [?] |
| S-03 | **Przez weekend** (pt. 08.01–pon. 11.01) | Okres ciągły, licznik +4. Jeśli w weekend dzieckiem może się zająć drugi rodzic: pyt. 1 TAK i daty 09–10.01 | e-ZLA | Dni kalendarzowe [W] z przykładów I1 oraz I2. Rola wolnego rodzica w weekend [?], ustalić z kadrami |
| S-04 | **Kolejne zwolnienie bez przerwy** (07–08.01, potem 09–12.01), nic się nie zmieniło | Ponowny wniosek zwykle niepotrzebny. Jeśli kadry go chcą: tylko nowy okres | drugie e-ZLA | [P] Z6, Z7, I1 |
| S-05 | Jak S-04, ale zmieniły się okoliczności (np. drugi rodzic brał zasiłek) | Nowy wniosek z aktualnymi danymi | e-ZLA | [W] a contrario z Z6, I1 |
| S-06 | Dwa zwolnienia **z przerwą** choćby jednodniową | Nowy wniosek na drugi okres | e-ZLA | [W] Z7 |
| S-07 | **Wniosek przed końcem opieki** (opieka 07–13.01, podpis 08.01) | Okres do 13.01, data = dzień wypełnienia 08.01 | e-ZLA | Druk mówi „będziesz sprawował”, G1 radzi składać od razu po zebraniu dokumentów [W]. Wprost dopuszczone nie jest [?] |
| S-08 | Dziecko wyzdrowiało wcześniej, wniosek był na 5 dni, opieka trwała 3 | Zgłoszenie zmiany płatnikowi; poprawiony wniosek z krótszym okresem, ewentualnie wyjaśnienie w Uwagach | – | Obowiązek zgłoszenia zmiany [P] D1. Sposób [?] |
| S-09 | **Wniosek poprawiany** (zły PESEL, brak zaznaczenia) | Nowy, kompletny wydruk z nową datą wypełnienia; w historii zastępuje stary, dni nie liczą się dwa razy | jak pierwotnie | Procedury korekty nie znaleziono [?] |
| S-10 | **Przełom roku**, dwa wnioski (30–31.12.2026 i 01–03.01.2027) | W 2026 drugi rodzic wg wpisów 2026; w 2027 NIE. Limit od nowa: 2 dni + 3 dni | e-ZLA | Limity i pytania są „w roku kalendarzowym” [P] D1. Podział na dwa wnioski nie jest opisany [?] |
| S-11 | Przełom roku, **jeden wniosek** 30.12–03.01 | Jeden okres. Nie wiadomo, którego roku dotyczy odpowiedź o drugim rodzicu; ostrzec | e-ZLA | [?] brak w źródłach |
| S-12 | **Wniosek po czasie**: opieka 1–8 lipca, wniosek 5 stycznia | Dane i liczby dni za rok opieki, data bieżąca | e-ZLA | 6 miesięcy od ostatniego dnia, tu do 8 stycznia [P] G1, Z7 |
| S-13 | Wniosek po ponad 6 miesiącach | Jak wyżej, ostrzeżenie o terminie; możliwy wyjątek przy przeszkodzie niezależnej od wnioskodawcy | dowód przeszkody [?] | [P] G1, Z7 |

### Dzieci i wiek

| ID | Sytuacja | Wypełnienie (różnice od WP) | Załączniki | Pewność i źródło |
|---|---|---|---|---|
| S-14 | **Dwoje dzieci jednocześnie**, jeden opiekun, te same dni | Druk ma jedno miejsce na osobę, więc dwa wnioski z tym samym okresem | e-ZLA na każde dziecko | Jedno miejsce [P] D1; dwa wnioski [W]; dopisanie drugiego dziecka w Uwagach [?] |
| S-15 | Jak S-14: liczenie do limitu | Te same dni kalendarzowe nie powinny zmniejszać limitu podwójnie | – | Limit nie rośnie z liczbą dzieci [P] D1. Jednokrotne liczenie wspólnego dnia [?], sprawdzić w ustawie |
| S-16 | Dwoje dzieci, zwolnienia **częściowo się nakładają** (07–10 i 09–12) | Dwa wnioski; dni 09–10 wspólne | e-ZLA ×2 | [?] jak S-15 |
| S-17 | Dwoje dzieci, każdy rodzic opiekuje się innym w tych samych dniach | Nie znaleziono reguły dla różnych dzieci. Za dany okres zasiłek bierze jeden rodzic | e-ZLA ×2 | Zasada jednego rodzica [P] Z4, I1; różne dzieci [?] |
| S-18 | Chore dziecko **poniżej 2 lat**, w domu babcia | Pyt. 1: TAK i daty, zgodnie z prawdą; zasiłek mimo to przysługuje | e-ZLA | [P] D1, Z4, G1 |
| S-19 | Dziecko kończy 2 lata w trakcie opieki, w domu jest babcia | Jak S-18; ostrzec, że wyjątek może nie objąć całego okresu | e-ZLA | [W] |
| S-20 | Zdrowe dziecko, zamknięte przedszkole, opieka **w dniu 8. urodzin** i dniach wokół nich | Trzy testy: dzień przed, dzień urodzin, dzień po | oświadczenie | Granica „do ukończenia 8 lat” [P] D1. Czy dzień urodzin się jeszcze liczy [?], ustalić z ustawy |
| S-21 | Chore dziecko, opieka **w dniu 14. urodzin** i wokół nich | Przed: wiersz a, pyt. 2 NIE. Po: wiersz b, limit 14 (z orzeczeniem: c, 30), pyt. 2 wg stanu faktycznego | e-ZLA | Progi [P] D1. Sam dzień urodzin [?]: druk mówi raz „do lat 14”, raz „powyżej 14 lat” |
| S-22 | Dziecko **kończy 14 lat w środku zwolnienia** | Jeden okres; ostrzec, część dni może należeć do innego limitu | e-ZLA | [?] |
| S-23 | Chore dziecko **powyżej 14 lat**, bez orzeczenia | Pyt. 2: TAK (warunek zasiłku); wiersz b | e-ZLA | [P] D1, Z4 |
| S-24 | Dziecko powyżej 14 lat mieszka na stałe gdzie indziej, na czas choroby u wnioskodawcy | Pyt. 2: TAK, jeśli wspólne gospodarstwo jest w okresie opieki | e-ZLA | [P] D1 („w okresie sprawowania opieki”), I1 |
| S-25 | **Pełnoletnie** chore dziecko | Jak inny członek rodziny, wiersz b, 14 dni, pyt. 2 TAK | e-ZLA | [P] D1 |

### Powody inne niż choroba dziecka

| ID | Sytuacja | Wypełnienie (różnice od WP) | Załączniki | Pewność i źródło |
|---|---|---|---|---|
| S-26 | **Zamknięte przedszkole**, powiadomienie krócej niż 7 dni wcześniej, zdrowe dziecko 5 lat | Okres bez numeru ZLA; wiersz a | własne oświadczenie; ZUS ma druk ZAS-36 | [P] D1, Z5, Z7 |
| S-27 | Zamknięcie zapowiedziane 7 dni wcześniej lub dawniej | Zasiłek nie przysługuje | – | [P] D1, Z4 |
| S-28 | Zamknięta szkoła, zdrowe dziecko **9 lat** | Ten powód obejmuje tylko dzieci do 8 lat | – | [P] D1 |
| S-29 | **Choroba niani** z umową uaktywniającą lub dziennego opiekuna, dziecko do 8 lat | Okres bez ZLA dziecka | oświadczenie albo zaświadczenie z danymi opiekuna i okresem niezdolności | [P] D1, Z5 |
| S-30 | Niania **bez** umowy uaktywniającej | Warunek z druku niespełniony | – | [P] D1 (warunek), [W] skutek |
| S-31 | **Szpital lub poród** rodzica stale opiekującego się dzieckiem; zdrowe dziecko do 8 lat | Pyt. 1 zwykle NIE: osoba chora nie liczy się jako mogąca zapewnić opiekę | zaświadczenie na zwykłym druku: rodzic, okres, przyczyna, dziecko, podpis i pieczątka | [P] D1, Z5 |
| S-32 | Izolacja dziecka do 8 lat | Okres z decyzji | decyzja o izolacji | [P] D1, Z5 |
| S-33 | Kwarantanna lub izolacja starszego dziecka | Traktowana jak choroba dziecka | decyzja | Tylko I1, sprzed nowego druku [?] |

### Niepełnosprawność i noworodek

| ID | Sytuacja | Wypełnienie (różnice od WP) | Załączniki | Pewność i źródło |
|---|---|---|---|---|
| S-34 | Chore dziecko 6 lat **z orzeczeniem** | Orzeczenie TAK, nadal wiersz a i 60 dni | e-ZLA | [P] D1 |
| S-35 | **Zdrowe niepełnosprawne 8–18 lat**, rodzic stale opiekujący się w szpitalu | Orzeczenie TAK, wiersz c, 30 dni | orzeczenie i zaświadczenie o rodzicu | [P] D1, Z5 |
| S-36 | **Chore niepełnosprawne 14–18 lat** | Orzeczenie TAK, pyt. 2 wg faktów, wiersz c, 30 dni | e-ZLA i orzeczenie | [P] D1, G1. Czy wspólne gospodarstwo jest tu warunkiem [?] |
| S-37 | Orzeczenie wygasło albo nie ma wymaganych wskazań | Odpowiedź NIE; inna niż w poprzednim wniosku, ostrzec | – | Treść pytania [P] D1; skutek [W] |
| S-38 | Tylko dziecko niepełnosprawne 14–18 i chory rodzic, brak innych dzieci do 14 lat | Limit łączny 30, w tym najwyżej 14 na członka rodziny | wg opieki | [P] D1, Z4. Przykład I1: 14 dni na innych, na dziecko zostaje 16 |
| S-39 | **Noworodek**, matka w szpitalu; wnioskuje ojciec lub bliski | Okres najdłużej do 56. dnia życia; tych dni nie wpisywać do żadnej liczby dni | zaświadczenie o pobycie matki, oświadczenie o zasiłku macierzyńskim | [P] D1 (Instrukcja pkt 5), Z5 |
| S-40 | Noworodek **bez PESEL**, być może bez imienia | PESEL pusty, data urodzenia wpisana; dokument, jeśli jest | jw. | Data zamiast PESEL [P] D1. Brak imienia i dokumentu we wniosku [?] (brak imienia dopuszczono tylko w zaświadczeniu lekarskim) |
| S-41 | Noworodek, matka porzuciła dziecko lub ma stosowne orzeczenie | Jak S-39 | oświadczenie z datą porzucenia albo orzeczenie | [P] D1, Z5 |

### Rodzina

| ID | Sytuacja | Wypełnienie (różnice od WP) | Załączniki | Pewność i źródło |
|---|---|---|---|---|
| S-42 | Rodzice w **małżeństwie**, wspólne dziecko | Drugi rodzic wypełniony, cała sekcja małżonka pusta | e-ZLA | [P] D1, D2 |
| S-43 | Rodzice **bez ślubu** | Drugi rodzic wypełniony, przy małżonku „nie mam małżonka” | e-ZLA | [W] D1, D2 |
| S-44 | **Rodzic samotny**, drugi rodzic znany, nie mieszka z dzieckiem | Dane drugiego rodzica mimo to, odpowiedź wg faktów; „nie mam małżonka” | e-ZLA | [W] sekcja dotyczy każdego wniosku na dziecko D1. Co, gdy wnioskodawca nie zna danych lub liczby dni [?] |
| S-45 | **Drugi rodzic nieznany** | Pole „nieznany”, reszta sekcji pusta; „nie mam małżonka”, jeśli prawda | e-ZLA | [P] D1, D2; skrypt D3 czyści wtedy PESEL i liczby dni |
| S-46 | Drugi rodzic **nie żyje** | Druk nie ma takiej opcji | – | [?] nie zaznaczać „nieznany” automatycznie; zapytać płatnika |
| S-47 | **Małżonek niebędący rodzicem**: matka wnioskuje, mąż jest ojczymem | Drugi rodzic = ojciec dziecka; małżonek = mąż, z własną odpowiedzią i dniami | e-ZLA | [P] D1, D2 |
| S-48 | Wnioskuje **ojczym lub macocha** | Pokrewieństwo np. PASIERB; sekcja mówi o matce lub ojcu dziecka, a miejsce jest jedno | e-ZLA | Prawo do zasiłku [P] D1. Którego rodzica wpisać [?] |
| S-49 | Wnioskuje **babcia** na wnuka | Pokrewieństwo WNUK; rodzic dziecka w sekcji drugiego rodzica; pyt. 2 wg faktów; wymagane wspólne gospodarstwo | e-ZLA | Wnuk jest „innym członkiem rodziny” [P] D1; wiersz i sekcja rodzica [?] |
| S-50 | Rodzina zastępcza | Pokrewieństwo wg faktów | orzeczenie sądu, także w trybie zabezpieczenia, przynajmniej przy macierzyńskim | Prawo [P] D1, Z4; dokument przy opiece [?] |
| S-51 | Dziecko lub drugi rodzic **bez PESEL** | PESEL pusty, dokument i data urodzenia | e-ZLA | [P] D1, D3 |
| S-52 | Wnioskodawca mieszka **za granicą** | Kraj wpisany; przy adresie polskim puste | – | [P] D1 |
| S-53 | Dziecko zachorowało **za granicą** | Okres z zaświadczenia, bez numeru e-ZLA | zaświadczenie z nazwą lub lekarzem, datą, podpisem i okresem; tłumaczenie poza UE, EOG, Szwajcarią i krajami z umową | [P] D1, Z5, G1 |
| S-54 | Domownik **może pomóc tylko w części dni** | Pyt. 1 TAK i konkretne daty, np. 09.01.2027 | e-ZLA | [P] D1, D2 |
| S-55 | W domu osoba, która **nie może** się opiekować: chora, po nocnej zmianie, prowadząca firmę, niesprawna ze względu na wiek | Pyt. 1: NIE | – | [P] D1, Z4. Rolnik jest na liście Z4 i I1, nie ma go w druku |

### Zatrudnienie

| ID | Sytuacja | Wypełnienie (różnice od WP) | Załączniki | Pewność i źródło |
|---|---|---|---|---|
| S-56 | **Dwóch pracodawców** jednocześnie | Dwa wnioski różniące się płatnikiem; opieka liczona raz | jak WP dla każdego | Druk ma jednego płatnika [P] D1; reszta [W]. Druga praca może nie kolidować z opieką domownika (K5, 2016). Pyt. 3 przy drugim etacie [?] |
| S-57 | **Zmiana pracodawcy** w roku, zasiłek u poprzedniego (4 dni) | Pyt. 3 TAK, wiersz a, 4 dni | e-ZLA | [P] D1, D2 |
| S-58 | Zmiana pracodawcy, **bez** zasiłku u poprzedniego | Pyt. 3 NIE (nie: „nie zmieniałem”) | e-ZLA | [P] D2 |
| S-59 | Zmiana pracodawcy w **poprzednim** roku | „Nie zmieniałem” | e-ZLA | [P] D2 („w danym roku kalendarzowym”) |
| S-60 | **Przedsiębiorca** | Płatnik = on sam, NIP; wniosek do ZUS; od 24.10.2026 bez zaświadczenia płatnika | e-ZLA | [P] D1, Z2, Z5, G1 |
| S-61 | Zleceniobiorca z ubezpieczeniem chorobowym | Płatnik = zleceniodawca | e-ZLA; Z-3a, gdy płaci ZUS | [P] D1, Z5 |
| S-62 | Pracownik małej firmy (do 20 osób), płaci **ZUS** | Bez zmian w druku; brak rachunku oznacza przekaz pocztowy | Z-3 od płatnika | [P] D1, Z3, G1 |

### Limity i dni innych

| ID | Sytuacja | Wypełnienie (różnice od WP) | Załączniki | Pewność i źródło |
|---|---|---|---|---|
| S-63 | Drugi rodzic brał 3 dni **na to samo** dziecko | TAK, wiersz a, 3 | e-ZLA | [P] D1 |
| S-64 | Drugi rodzic brał 3 dni na to i 5 na **inne** dziecko do 14 lat | TAK, wiersz a, 8 | e-ZLA | [W] mocny, zob. 3.1 |
| S-65 | Drugi rodzic brał na dziecko (a) i na chorą matkę (b) | TAK, wiersze a i b, osobne liczby | e-ZLA | [P] D1, D2 |
| S-66 | Drugi rodzic brał tylko dodatkowy zasiłek na noworodka | Nie wliczać; przy braku innych dni odpowiedź NIE [W] | e-ZLA | Niewliczanie [P] D1; samo NIE [?] (pytanie dotyczy „zasiłku” ogólnie) |
| S-67 | Drugi rodzic brał w grudniu, wniosek ze stycznia | NIE, licznik od zera | e-ZLA | [P] D1 |
| S-68 | **Limit przekroczony**: razem 58 dni, wniosek na 5 | Pełny okres i prawdziwe liczby; ostrzeżenie, zasiłek najwyżej za 2 dni | e-ZLA | Limit [P] D1; wypłata za pozostałe dni [W], tak liczą przykłady I1 |
| S-69 | Limit dokładnie wyczerpany: 55 + 5 = 60 | Bez ostrzeżenia; 56 + 5 z ostrzeżeniem | e-ZLA | [P] D1 |
| S-70 | Zasiłek brała **babcia** na to samo dziecko | Sekcja innego członka rodziny, pkt 1; dni wchodzą do wspólnego limitu | e-ZLA | [P] D1 |
| S-71 | Zasiłek brała siostra wnioskodawcy na ich wspólną matkę | Pkt 2, wiersz b, „przez SIOSTRĘ nad MATKĄ” | e-ZLA | [P] D1, D2 |
| S-72 | Drugi rodzic **złożył wniosek, lecz jeszcze nie dostał** pieniędzy | Druk pyta o zasiłek „otrzymany” | e-ZLA | [?] zapytać kadry; aplikacja powinna pokazać takie dni |

## 3. Ustalenia

1. **Liczba dni drugiego rodzica: wszystkie dzieci czy jedno?** Wszystkie, z podziałem na wiersze a/b/c. **[W, mocny]** Pytanie dotyczy zasiłku w roku ogólnie, wiersze mówią o „dzieciach” w liczbie mnogiej, a osobę z wniosku od innych osób odróżnia dopiero sekcja innego członka rodziny (D1, D2). Limit też jest wspólny dla dzieci i rodziców (D1, Z4, G1). Stary Z-15A pytał inaczej, o konkretne dziecko (K2), więc starsze poradniki mogą mylić. Dodatkowego zasiłku do 56 dni nie wliczać **[P]**.
2. **Weekendy.** Liczą się dni kalendarzowe **[W, mocny]**: przykłady I1 dają 1–21 lipca = 21 dni i 1–24 sierpnia = 24. I2 (2008) mówi wprost o sobocie i niedzieli. Aktualnej strony ZUS z takim zdaniem nie znalazłem.
3. **Data obok podpisu.** Data wypełnienia formularza **[P]** (D2). Czy może być wcześniejsza niż koniec opieki: nic tego nie zakazuje, a druk używa czasu przyszłego i G1 radzi składać od razu **[W]**. Wprost nikt tego nie rozstrzyga, a kadry mogą mieć własny zwyczaj **[?]**.
4. **Kilka okresów.** W jednym polu, „datę lub daty (od–do)” **[P]**. Format rozdzielania nieokreślony **[?]**; propozycja: `07.01.2027–07.01.2027; 14.01.2027–15.01.2027`. Pole ma 178,9 × 10,5 mm, czcionkę 9 pkt i nie przewija się (D3), więc mieści około 2 wierszy.
5. **Czy przy e-ZLA trzeba składać Z-15?** Tak, ZUS nie wypłaca tego zasiłku z urzędu **[P]** (Z6; potwierdza lista dokumentów D1 i Z5). Wyjątek: kolejne zwolnienie bez przerwy na tę samą osobę przy niezmienionych okolicznościach **[P]** (Z6, Z7, I1). Samego e-ZLA nie trzeba drukować, jeśli płatnik ma profil w ZUS.
6. **Pytanie 2, dziecko poniżej 14 lat.** Żadne źródło nie daje osobnej wskazówki **[?]**. Dosłownie NIE jest prawdziwe, bo podpowiedź dotyczy gospodarstwa z dzieckiem „powyżej 14 lat” (D2) **[W]**. Możliwa druga lektura: „lub chorym członkiem rodziny” obejmuje chore dziecko i wtedy odpowiedź brzmiałaby TAK; druk zalicza jednak dzieci dopiero powyżej 14 lat do „innych członków rodziny”. Pozostawienie pustego nie jest nigdzie dopuszczone wprost. NIE zostaje rozsądnym domyślnym, edytowalnym.
7. **Kiedy sekcja małżonka jest pusta?** Gdy małżonek jest rodzicem dziecka **[P]**. Brak małżonka: zaznaczyć „nie mam małżonka” **[P]** co do pola, a że należy to zrobić także we wniosku na dziecko, to **[W]**. Wniosek na małżonka: nieopisane **[?]**.
8. **Kiedy inni członkowie rodziny są puści?** Gdy nikt poza drugim rodzicem lub małżonkiem nie brał w tym roku zasiłku **[W]**; podpowiedzi każą pominąć pola, jeśli takiej osoby nie było **[P]** (D2).
9. **Podpis elektroniczny, skan.** Od 1.07.2026 wniosek do pracodawcy, który sam wypłaca zasiłek, może być papierowy albo elektroniczny, m.in. mailem lub jako skan **[P]** (Z3). Według K1 zdjęcie też wystarcza, podpis elektroniczny nie jest potrzebny, a pracodawca nie może odrzucić wniosku tylko z powodu maila; przy wątpliwościach może żądać oryginału. Wprost do ZUS elektronicznie: podpis kwalifikowany, zaufany, osobisty lub ZUS, przez eZUS albo e-Doręczenia **[P]** (Z3).
10. **Kto płaci.** Pracodawca zgłaszający ponad 20 osób płaci sam, mniejszy przez ZUS **[P]** (Z3, G1).

## 4. Typowe błędy: kandydaci na walidatory

Oficjalnej listy błędów cofających wniosek nie znalazłem. Poniższe wynika z reguł druku, jego skryptów i objaśnień. Wszystkie jako ostrzeżenia, nie blokady.

| ID | Ostrzeż, gdy | Podstawa |
|---|---|---|
| V-01 | PESEL, NIP lub REGON ma złą sumę kontrolną | D3 |
| V-02 | Rachunek nie ma 26 cyfr, ma złą sumę albo jest **rachunkiem składkowym ZUS** (ciąg `60000002` od 3. cyfry) | D3 |
| V-03 | Kod pocztowy inny niż XX-XXX | D3 |
| V-04 | Brak rachunku: zasiłek pójdzie przekazem | D1 |
| V-05 | Brak PESEL i brak daty urodzenia lub dokumentu | D1 |
| V-06 | Wpisano i PESEL, i datę urodzenia lub dokument (zbędne; druk je wtedy ukrywa) | D3 |
| V-07 | Zaznaczono TAK i NIE albo nic | D3, W |
| V-08 | Pyt. 1 TAK bez dat; daty poza okresem opieki; NIE z wpisanymi datami | D1, D3 |
| V-09 | Pyt. 3 TAK bez wiersza lub bez liczby dni | D1 |
| V-10 | Pyt. 3 NIE: przypomnij, że znaczy „zmieniłem, ale nie brałem” | D2 |
| V-11 | Drugi rodzic TAK bez wiersza lub liczby; liczba bez zaznaczonego wiersza; NIE z liczbą | D1, D3 |
| V-12 | „Nieznany” razem z danymi drugiego rodzica | D3 |
| V-13 | Brak danych drugiego rodzica i brak „nieznany” | D1 |
| V-14 | Małżonek wypełniony, choć jest tą samą osobą co drugi rodzic | D1 |
| V-15 | „Nie mam małżonka” razem z danymi małżonka | D1 |
| V-16 | Dziecko powyżej 14 lat i pyt. 2 NIE: warunek zasiłku może nie być spełniony | D1 |
| V-17 | Dziecko poniżej 14 lat i pyt. 2 TAK | W, 3.6 |
| V-18 | 2., 8., 14. lub 18. urodziny w okresie opieki | D1 |
| V-19 | Dziecko poniżej 2 lat i pyt. 1 TAK: informacja, że to nie odbiera zasiłku | D1 |
| V-20 | Suma przekracza limit, także łączny 30 z podlimitem 14 | D1 |
| V-21 | Do liczby dni wliczono dodatkowy zasiłek na noworodka | D1 |
| V-22 | Okres nachodzi na inny wniosek; osobny komunikat, gdy chodzi o inne dziecko | Z4, W |
| V-23 | Okres przechodzi przez Nowy Rok | D1 |
| V-24 | Data wypełnienia jest w przyszłości albo przed początkiem opieki | D2, W |
| V-25 | Od końca opieki minęło blisko 6 miesięcy lub więcej | G1, Z7 |
| V-26 | Okres styka się z poprzednim na to samo dziecko: wniosek może być zbędny | Z6, Z7 |
| V-27 | Okres obejmuje weekend, pyt. 1 NIE: przypomnij o domowniku wolnym w te dni | W |
| V-28 | Tekst okresów nie mieści się w polu | D3 |
| V-29 | Liczba dni ma więcej niż 2 cyfry | D2 |
| V-30 | Orzeczenie TAK, dziecko ma 18 lat lub więcej | D1 |
| V-31 | Pusty stopień pokrewieństwa | D1 |

REGON: skrypt druku `checkREG9` sprawdza sumę kontrolną tylko pierwszych 9 cyfr, więc numeru 14-cyfrowego nie weryfikuje w całości (D3). Dla reszty z dzielenia równej 10 druk przyjmuje każdą 9. cyfrę.

## 5. Rozbieżności z projektem aplikacji

**Ważne**
1. **Str. 4–5 poza MVP, a „nie mam małżonka” dotyczy zwykłych wniosków na dziecko** (S-43–S-45). Rodzic bez ślubu dostałby niepełny druk. Propozycja: dodać do MVP to jedno pole; jeśli małżonek nie jest rodzicem dziecka, odesłać do pełnego druku.
2. **Brak „drugi rodzic nieznany”** (S-45). Uwaga na nazwę pola: na str. 3 nazywa się `Niemammalzonka`, tak samo jak pole małżonka na str. 4.
3. **Dwoje dzieci w tych samych dniach.** Proste sumowanie wpisów policzy dzień dwa razy (S-14–S-16). Najpierw rozstrzygnąć regułę, potem zapisać test.
4. **Limit łączny.** Projekt ma trzy osobne limity 60/30/14. Brakuje reguły 30 dni łącznie, w tym 14, gdy w rodzinie nie ma innych dzieci do 14 lat (S-38), oraz wspólnego limitu 60 dla wszystkich wierszy.
5. **Dodatkowy zasiłek na noworodka** nie ma osobnego rodzaju wpisu, więc zawyżyłby licznik i liczbę dni drugiego rodzica (S-39, S-66).
6. **Licznik bierze tylko wpisy sprzed pierwszego dnia wniosku.** Przy wniosku po czasie (S-12) pominie późniejsze dni z tego samego roku, a druk pyta o cały dany rok. Potrzebna decyzja, co najmniej ostrzeżenie.

**Mniejsze**

7. Licznik „Ty + drugi rodzic” pomija inne osoby, np. babcię, choć limit jest wspólny (S-70). Dodać wpis ręczny z osobą albo zdanie na ekranie.
8. Przy pyt. 3 TAK potrzebny jest **wiersz** i liczba, nie sama liczba. Projekt nie objaśnia różnicy między NIE a „nie zmieniałem”.
9. Projekt nie zna wyjątku „kolejne zwolnienie bez przerwy, wniosek zbędny” (S-04).
10. Dziecko niepełnosprawne 8–14 lat może trafić do a (chore) lub c (zdrowe, rodzic niedostępny). Tabela to ujmuje, ale automatyczne przyjęcie choroby wybierze a; zmiana jest tylko w historii.
11. Brak przypomnienia o załącznikach (S-26, S-29, S-31, S-35). Wystarczy krótka lista po utworzeniu PDF.
12. Pułapki mapowania: na str. 2 pole `Nazwisko` to **stopień pokrewieństwa**, a `pokrewienstwo` to **nazwisko** (D2). Na str. 4 podpowiedzi przy pytaniu o małżonka mówią błędnie o „drugim rodzicu”. Zwykły test „pole istnieje” tego nie wykryje; potrzebny test pozycji wartości.
13. Data wniosku: domyślnie dzień wypełnienia (3.3).

**Zgodne:** numer ZLA nieobowiązkowy, wielkie litery, dni kalendarzowe, zerowanie w styczniu, pyt. 2 = NIE poniżej 14 lat, suma dla wszystkich dzieci, wydruk ze skanem albo dokument elektroniczny.

**Sprzeczności między źródłami**
- Z6 (zus.pl) nadal opisuje druki Z-15A i Z-15B; obowiązuje Z-15 (Z1, Z2).
- Gdzie złożyć w ZUS: Z7 wskazuje jednostkę według siedziby płatnika, G1 dowolny oddział.
- Rolnik jako osoba niemogąca zapewnić opieki: jest w Z4 i I1, nie ma go w D1.

## 6. Pytania do rozstrzygnięcia
Ustawa: dzień 8. i 14. urodzin; wspólne dni dwojga dzieci; okres przez zmianę wieku.
Kadry lub ZUS: data podpisu przed końcem opieki; jeden czy dwa wnioski przy kilku okresach, dwojgu dzieciach i przełomie roku; pyt. 2 poniżej 14 lat; dni „złożone, ale niewypłacone”; zmarły drugi rodzic; sposób korekty.
