# Generator wniosku ZUS Z-15 – projekt

Data: 2026-12-30 · Status: do akceptacji, wersja 4 zaakceptowana, wersja 5 z poprawkami po analizie druku i przepisów · Rozmiar: projekt (nowa aplikacja)

Oznaczenia: **[U]** – decyzja użytkownika, **[P]** – propozycja wykonawcy, do sprawdzenia przy czytaniu.

**Scenariusze:** `docs/scenariusze.md` są częścią tego projektu. Każdy scenariusz z zakresu MVP ma mieć test z jego numerem. Gdy projekt i katalog się różnią, obowiązuje katalog.

## 1. Po co

Kadry proszą mailem o Z-15. Dziś oznacza to wejście na zus.pl, przepisanie danych z poprzednich wniosków i sprawdzenie liczby wykorzystanych dni. Celem jest gotowy wniosek w minutę, bez przepisywania i literówek **[U]**.

Na razie używa tego jedna osoba, docelowo także inni **[U]**.

## 2. Cele i granice

**MVP [U]**
- wniosek na dziecko: wybór dziecka, dni, odpowiedzi, PDF
- licznik wykorzystanych dni, swoich i drugiego rodzica
- prosta edycja danych wnioskodawcy, płatnika, dzieci i drugiego rodzica
- lista poprzednich wniosków (same dane, bez PDF-ów), z opcją „użyj ponownie”
- eksport i import zaszyfrowanym plikiem
- odpowiedzi „nie mam małżonka” i „drugi rodzic nieznany” (dodane 30.12.2026)

**Później [U]**
- kreator pierwszego przejścia przez formularz
- edycja wszystkich pól druku
- link i kod QR z zaszyfrowanymi danymi
- wyszukiwanie płatnika po NIP lub nazwie (sekcja 7a)

**Poza zakresem**
- Podpis. Dokument jest albo w całości drukowany i skanowany, albo podpisywany elektronicznie poza narzędziem. Nic pomiędzy **[U]**.
- Wysyłka do kadr lub ZUS, konta użytkowników, serwer.
- W MVP: opieka nad kimś innym niż dziecko, dane małżonka, który nie jest rodzicem dziecka, oraz dane innego członka rodziny (str. 4–5) **[U]**. Aplikacja ostrzega o tym i odsyła do druku ZUS.

**Czego nie wolno zepsuć**
- Dane osobowe nie opuszczają przeglądarki i nie trafiają do repozytorium, także w testach, przykładach i historii gita.
- Aplikacja nie składa po cichu oświadczeń za użytkownika. Wszystkie odpowiedzi TAK/NIE widać na ekranie przed utworzeniem PDF.

## 3. Rozważone podejścia

| | A. Sama strona na GitHub Pages | B. Strona i serwer na mikr.us |
|---|---|---|
| Szablon | plik w repozytorium | pobierany z ZUS na żywo |
| Koszt i utrzymanie | brak serwera | serwer do pilnowania |
| Zmiana druku | automat ostrzega, człowiek sprawdza przed publikacją | nowy plik od razu, ale zmiana nazw pól psuje wypełnianie bez ostrzeżenia |

**Wybrano A [U].** Najnowszy szablon nic nie daje, dopóki ktoś nie sprawdzi, że pola nadal pasują.

## 4. Ekrany

```
NOWY WNIOSEK
  Dziecko            [Dziecko A] [Dziecko B] [+]
  Okres opieki       [07.01.2027] – [07.01.2027]   [+ kolejny okres]
  Seria i nr ZLA     [            ] (opcjonalnie)

  Domownik może zapewnić opiekę?                 TAK (NIE)   dni: [     ]
  Zmiana płatnika w tym roku?                    TAK / NIE / (nie zmieniałem)
  Drugi rodzic otrzymał zasiłek w 2027?          TAK (NIE)   z wpisów: 0 dni

  2027:  Ty 0  +  drugi rodzic 0  =  0 z 60 dni   (po tym wniosku: 1)
  Data wniosku       [08.01.2027]
                                                 [Utwórz PDF]

HISTORIA     data · dziecko · okres · dni · [użyj ponownie] [usuń]
             + wpis ręczny (np. dni drugiego rodzica albo sprzed narzędzia)
DANE         wnioskodawca · płatnik · konto · dzieci · drugi rodzic
             eksport / import / usuń wszystko
```

Układ ma działać na komputerze i telefonie. Interfejs po polsku.

## 5. Reguły

**Dziecko**
- Stałe dane: PESEL (albo dokument i data urodzenia), imię, nazwisko, stopień pokrewieństwa, wspólne gospodarstwo TAK/NIE.
- **Orzeczenie o niepełnosprawności [U]:** zapamiętana jest tylko odpowiedź TAK/NIE z druku, osobno dla każdego dziecka. Kolejny wniosek podpowiada ostatnią odpowiedź, dopóki użytkownik jej nie zmieni. Przy pierwszym wniosku pole jest puste. Aplikacja nie pyta o nic, czego nie ma na druku: ani o daty ważności, ani o rodzaj orzeczenia.
- Wiek liczony z PESEL lub daty urodzenia, **osobno dla każdego dnia opieki**. Dzień urodzin należy do starszej grupy.

**Rodzaj opieki** (wiersz druku i limit) **[P]**

| Sytuacja | Wiersz | Limit roczny |
|---|---|---|
| zdrowe do 8 lat lub chore do 14 lat, także niepełnosprawne | a | 60 |
| chore od 14 lat bez orzeczenia; pełnoletnie | b | 14 |
| niepełnosprawne: zdrowe 8–18 lat lub chore 14–18 lat | c | 30 |

Aplikacja nie pyta, czy dziecko jest chore, bo druk też o to nie pyta. Przyjmuje opiekę nad chorym dzieckiem; przełącznik „zdrowe” jest przy wniosku, pod „więcej” **[P]**. Granice wieku i limity są w jednym miejscu w kodzie. Źródło: „Informacja do wniosku”, część II, str. 7 pliku ZUS.

**Licznik dni**
- Limit 60 dni jest wspólny dla wszystkich uprawnionych członków rodziny i wszystkich dzieci, więc aplikacja pokazuje sumę obojga rodziców.
- Liczone są dni kalendarzowe, z obydwoma końcami okresu **[P]**.
- Limit sprawdza cały rok kalendarzowy opieki, niezależnie od kolejności wpisywania. Na druk trafiają dni z tego roku do daty wniosku.
- Suma wszystkich wierszy to najwyżej 60 dni, a gdy w roku nie było opieki z wiersza a – 30.
- Ten sam dzień jednego opiekuna przy dwojgu dzieci liczy się raz (interpretacja, niepotwierdzona przez ZUS).
- Dni innego członka rodziny, np. babci, można dopisać ręcznie. Aplikacja ostrzega wtedy, że druk wymaga uzupełnienia str. 4–5.
- Okres przechodzący przez Nowy Rok: decyduje użytkownik, aplikacja ostrzega i proponuje podział na dwa wnioski **[U]**. Bez podziału dni liczą się osobno do każdego roku, a odpowiedź o drugim rodzicu dotyczy roku, w którym okres się zaczyna **[P]**.
- O limicie rozstrzyga ZUS, licznik jest pomocą.

**Drugi rodzic brał / nie brał zasiłku [U]**
- Wynika z wpisów za rok wniosku na dany dzień, nie jest stałym ustawieniem. W styczniu wraca do NIE.
- Przy TAK aplikacja zaznacza właściwe wiersze (może być kilka) i wpisuje liczbę dni w każdym.
- Można poprawić ręcznie w danym wniosku.

**Domyślne odpowiedzi [P]**
- Domownik może zapewnić opiekę: NIE. Przy TAK aplikacja prosi o dni.
- Wspólne gospodarstwo (pytanie 2, dotyczy dziecka powyżej 14 lat): NIE poniżej 14 lat, powyżej według danych dziecka. Zgodność pilnuje walidator **[U]**.
- Zmiana płatnika: „nie zmieniałem”. Przy TAK aplikacja prosi o liczbę dni w wierszach a, b, c. Odpowiedź jest pamiętana do końca roku.

**Walidatory: ostrzegają, nigdy nie blokują [U]**

Ostrzeżenia są widoczne przy polach i zebrane nad przyciskiem. PDF można utworzyć mimo nich („Utwórz mimo ostrzeżeń: 2”). Na druku nie zostaje po nich ślad.

| Walidator | Ostrzega, gdy |
|---|---|
| Puste odpowiedzi | pytanie TAK/NIE nie ma odpowiedzi, np. o orzeczenie |
| Brakujące dane | puste jest pole, którego druk wymaga w tej sytuacji |
| Zmiana odpowiedzi | odpowiedź o orzeczenie jest inna niż w poprzednim wniosku na to dziecko |
| Sumy kontrolne | PESEL, NIP lub numer konta wygląda na błędny |
| Wspólne gospodarstwo | odpowiedź nie pasuje do wieku dziecka lub zapisanych danych |
| Wiek dziecka | w okresie opieki dziecko kończy 2, 8, 14 lub 18 lat |
| Domownik | TAK przy dziecku, dla którego grozi to odmową (wyjątek: chore do 2 lat) |
| Termin | od końca opieki mija 6 miesięcy |
| Długość tekstu | wartość nie mieści się w polu |
| Drugi rodzic | odpowiedź lub liczba dni różni się od wpisów |
| Limit dni | suma przekracza 60, 30 lub 14 dni |
| Daty | koniec przed początkiem, okres nachodzi na inny wniosek, okres przechodzi przez Nowy Rok |
| TAK bez szczegółów | zaznaczono TAK, a brakuje dni |

Każdy walidator to osobna reguła, więc kolejne dochodzą bez zmian w ekranach.

## 6. PDF

- Szablon: plik ZUS „do wypełnienia i wydruku”, druk 2931/26, obowiązujący od 24.10.2026.
- Wynik: tylko strony 1–5, bez informacji ze stron 6–9. Pola spłaszczone, gotowe do druku lub podpisu elektronicznego.
- Czcionka z polskimi znakami osadzona w pliku. Oryginalny druk korzysta z nieosadzonej czcionki, przez co „Ś” potrafi zniknąć.
- WIELKIE LITERY, zgodnie z instrukcją druku.
- Nazwa: `RRRRMMDD_Z-15_IMIE.pdf`, data pierwszego dnia opieki, bez polskich znaków.
- **Uwaga:** nazwy pól w pliku ZUS bywają mylące. Na str. 2 `Nazwisko` to stopień pokrewieństwa, a `pokrewienstwo` to nazwisko. Na str. 3 `Niemammalzonka` to „drugi rodzic nieznany”.
- Z szablonu trzeba usunąć XFA i podpis uprawnień Adobe.
- Mapowanie danych na pola druku jest w jednym pliku, z numerem wersji druku.

**Sprawdzone próbą 2026-12-30:** biblioteka pdf-lib otwiera ten druk, wypełnia pola (także zablokowane pola z liczbą dni) polskimi znakami, spłaszcza je i zostawia 5 stron. Wynik ma około 0,5 MB.

## 7. Dane

- Przechowywane w pamięci przeglądarki, na jednym urządzeniu, z numerem wersji formatu.
- Struktura obejmuje osoby, płatnika, wnioski i wpisy dni. Nic o konkretnym użytkowniku nie jest wpisane w kod. Każde pole druku ma miejsce w strukturze, także te bez ekranu w MVP **[U]**.
- Dane w przeglądarce nie są szyfrowane: kto ma dostęp do profilu przeglądarki, może je odczytać. Aplikacja mówi o tym i ma przycisk „usuń wszystko”.
- Przeglądarka może wyczyścić dane, więc aplikacja prosi o trwałe przechowywanie i przypomina o eksporcie.

**Eksport:** jeden plik zaszyfrowany hasłem (AES-256-GCM, klucz z hasła przez PBKDF2-SHA-256, co najmniej 600 000 iteracji, losowa sól). Minimum 12 znaków hasła **[P]**. Zapomnianego hasła nie da się odzyskać.

**Import:** podgląd, potem wybór: zastąp albo dołącz. Złe hasło lub uszkodzony plik niczego nie zmienia.

**Link i QR (później):** ten sam format, umieszczony w adresie po `#`, więc nie jest wysyłany na serwer. Najpierw trzeba sprawdzić, ile danych mieści czytelny kod QR.

**Dane startowe [P]:** plik importu przygotowany lokalnie z wcześniejszych wniosków użytkownika, trzymany w katalogu `prywatne/`, wykluczonym z gita.

## 7a. Później: wyszukiwanie płatnika [U]

- Opcjonalne i domyślnie wyłączone. Użytkownik wpisuje własny token Biznes.gov.pl, a instrukcja jego uzyskania jest w `docs/`.
- API Biznes.gov.pl (Hurtownia Danych) opiera się na CEIDG, czyli głównie jednoosobowych działalnościach. Spółek może nie znaleźć. Do potwierdzenia przed pracami.
- Uzupełnienie **[P]**: publiczny Wykaz podatników VAT Ministerstwa Finansów, wyszukiwanie po NIP, obejmuje też spółki.
- Do sprawdzenia: czy oba API pozwalają na zapytania prosto z przeglądarki. Jeśli nie, potrzebny będzie pośrednik (np. n8n), a wtedy token przechodzi przez serwer, o czym użytkownik musi wiedzieć.
- Na zewnątrz wychodzi tylko NIP lub nazwa firmy, dopiero po kliknięciu „Szukaj”. Polityka bezpieczeństwa strony dostaje wtedy wyjątek dla tych adresów.
- Token zostaje w przeglądarce i nie wchodzi do eksportu **[P]**.

## 8. Publikacja i pilnowanie druku

- Publiczne repozytorium, GitHub Pages, publikacja automatyczna po przejściu testów.
- Aplikacja nie łączy się z żadnym obcym adresem. Blokuje to polityka bezpieczeństwa strony. Bez analityki i zewnętrznych czcionek.
- Po pierwszym otwarciu działa offline.
- Raz w tygodniu automat pobiera druk ze strony ZUS i porównuje go z szablonem. Przy różnicy zakłada zgłoszenie z listą zmienionych pól. Nieudane pobranie też jest zgłaszane.
- Aplikacja pokazuje wersję druku, datę zatwierdzenia przez człowieka, datę ostatniego sprawdzenia przez automat i link do strony ZUS.

**Ryzyka**
- ZUS może blokować pobieranie z serwerów GitHuba. Do sprawdzenia na początku prac. Plan awaryjny: n8n użytkownika (sekcja 8a) **[U]**.
- GitHub wyłącza harmonogramy w publicznych repozytoriach po 60 dniach bez aktywności. Dokumentacja nie definiuje aktywności; według społeczności liczą się commity do repozytorium, a same uruchomienia harmonogramu nie. Dlatego automat raz w miesiącu zapisuje commitem datę ostatniego udanego sprawdzenia w `szablon.json`; tę datę pokazuje też aplikacja **[P]**. Wariant z n8n nie ma tego problemu.

## 8a. Hosting krok po kroku [U]

Pełna instrukcja, z dokładnymi poleceniami i gotowym plikiem przepływu n8n, powstaje razem z aplikacją w `docs/hosting.md`. Jej zakres:

**Strona: GitHub Pages, 0 zł**
1. Założyć publiczne repozytorium i sprawdzić, że `prywatne/` nie jest w gicie.
2. Wysłać kod.
3. W ustawieniach repozytorium włączyć Pages ze źródłem GitHub Actions.
4. Poczekać na testy i publikację, otworzyć adres `https://<konto>.github.io/<repo>/`.
5. Opcjonalnie podpiąć własną domenę.

**Sprawdzanie druku: najpierw GitHub Actions, 0 zł**
1. Uruchomić sprawdzenie ręcznie.
2. Jeśli pobierze druk, zostawić tygodniowy harmonogram.
3. Jeśli ZUS odrzuca połączenie, wyłączyć je i przejść na n8n.

**Plan awaryjny: istniejąca instancja n8n, bez nowych kosztów**
1. Zaimportować plik przepływu z repozytorium.
2. Przepływ: harmonogram tygodniowy → strona ZUS → link do druku → pobranie pliku → skrót SHA-256 → porównanie ze skrótem w `szablon.json` opublikowanym obok aplikacji.
3. Ustawić powiadomienie: mail albo zgłoszenie w GitHubie (token z dostępem tylko do zgłoszeń tego repozytorium).
4. Uruchomić raz ręcznie, potem raz z celowo zmienionym skrótem, żeby sprawdzić powiadomienie.

n8n sprawdza tylko publiczny druk. Dane z wniosków nigdy do niego nie trafiają. Strona może w razie potrzeby stanąć też na mikr.us, bo to zwykłe pliki statyczne; instrukcja obejmie ten wariant.

## 9. Technika i testy [P]

- TypeScript, Vite, pdf-lib, bez frameworka interfejsu. Reguły, dane, PDF i ekrany w osobnych modułach.

### Testy [U: wymagane, P: zakres]

| Poziom | Co sprawdza | Kiedy |
|---|---|---|
| Reguły (Vitest) | granice wieku 8/14/18 lat, przełom roku, sumowanie dni, limity, drugi rodzic, podpowiadanie ostatniej odpowiedzi o orzeczenie | przy każdej zmianie |
| Walidatory (Vitest) | każdy osobno: przypadek z ostrzeżeniem i bez; żaden nie blokuje PDF | przy każdej zmianie |
| Dane (Vitest) | eksport i import tam i z powrotem, złe hasło, uszkodzony plik, starsza wersja formatu | przy każdej zmianie |
| PDF (Vitest, pdf.js) | każde mapowane pole istnieje w druku; każda z 90 wartości przy właściwym napisie na druku; polskie znaki; 5 stron; brak pól do edycji | przy każdej zmianie |
| Wygląd PDF (Playwright) | porównanie obrazu stron 1–5 z zatwierdzonym wzorcem | przy każdej zmianie |
| Cała aplikacja (Playwright) | ścieżki poniżej, w Chromium, Firefox i WebKit, na komputerze i w rozmiarze telefonu | przed publikacją |
| Ręcznie | otwarcie PDF w Adobe Readerze, wydruk, podpis elektroniczny, prawdziwy telefon | przed pierwszą wersją i po zmianie druku |

**Ścieżki całej aplikacji**
1. Pusta przeglądarka → dane → pierwszy wniosek → PDF.
2. Drugi wniosek na to samo dziecko: dane i odpowiedzi podpowiedziane, licznik zwiększony.
3. Wniosek z ostrzeżeniami → „Utwórz mimo ostrzeżeń” → PDF.
4. Wniosek w styczniu po wpisach z grudnia: drugi rodzic NIE, licznik od zera.
5. Eksport → pusta przeglądarka → import → te same dane.
6. Praca bez internetu po pierwszym otwarciu.
7. **Prywatność:** w trakcie całej ścieżki strona nie wysyła żadnego zapytania poza własny adres.

**Zasady**
- Reguły, walidatory i PDF powstają metodą „najpierw test”.
- Czerwone testy blokują publikację. (Ostrzeżenia nie blokują użytkownika, testy blokują wydanie.)
- Data „dzisiaj” jest w testach ustawiana, żeby wyniki nie zależały od dnia.
- Wyłącznie zmyślone dane. Osobne sprawdzenie w repozytorium przerywa publikację, gdy znajdzie poprawny PESEL lub numer konta spoza listy testowej.

## 10. Kiedy gotowe

1. Z wczytanymi danymi wniosek powstaje w minutę, na komputerze i telefonie.
2. PDF wygląda poprawnie w Chrome i Adobe Readerze, łącznie z „Ś” i „Ł”.
3. Wniosek ze stycznia ma „NIE” przy drugim rodzicu mimo wpisów z poprzedniego roku.
4. Eksport z jednego urządzenia da się wczytać na drugim.
5. W repozytorium i jego historii nie ma prawdziwych danych.
6. Wniosek z pustą odpowiedzią o orzeczenie daje ostrzeżenie, ale PDF nadal można utworzyć.
7. Druga osoba potrafi postawić własną kopię na podstawie samej instrukcji hostingu.

## 11. Zostawione wykonawcy

Wygląd, nazwy modułów, dokładny format zapisu, treść komunikatów.
