> Uwaga: ta analiza powstała ze streszczeń aktów. Kluczowe przepisy sprawdzono potem w pełnym tekście: `weryfikacja-tekstu.md`.

# Zasiłek opiekuńczy: przepisy a wniosek Z-15

Stan na 30.12.2026. Wszystkie opisy to parafrazy.

**Ważne ograniczenie.** Akty czytano narzędziem WebFetch, które oddaje streszczenie dokumentu, a nie jego surowy tekst. „Przeczytane” znaczy więc: narzędzie otworzyło urzędowy PDF i streściło wskazany przepis. Przed użyciem numeru jednostki lub cytatu w interfejsie trzeba go sprawdzić okiem w PDF.

**Statusy:** `[Ź]` potwierdzone w źródle (skrót źródła obok) · `[W]` wniosek z przepisów, nie ma go wprost · `[N]` niepewne, nie opierać na tym twardego testu.

## 1. Źródła

| Skrót | Źródło | Stan na | Przeczytane? |
|---|---|---|---|
| **UZ** | Ustawa z 25.06.1999 o świadczeniach pieniężnych z ubezpieczenia społecznego w razie choroby i macierzyństwa, tekst ujednolicony (Dz.U. 2026 poz. 854 i 1123) – https://api.sejm.gov.pl/eli/acts/DU/2026/854/text/U/D20260854Lj.pdf | 16.09.2026 | Tak, przez streszczenia. Nie udało się zobaczyć art. 53–54, części art. 55 i początku art. 60 |
| **RZ** | Rozporządzenie MRPiPS z 27.09.2026 o zakresie informacji i dokumentach do zasiłków, Dz.U. 2026 poz. 1316 – https://api.sejm.gov.pl/eli/acts/DU/2026/1316/text/O/D20261316.pdf | ogłoszone 9.10.2026 | Tak, przez streszczenie (pierwsze 100 tys. ze 117,5 tys. znaków) |
| **RZ-2015** | Rozporządzenie z 8.12.2015, t.j. Dz.U. 2026 poz. 890, uchylone przez RZ § 42 – https://api.sejm.gov.pl/eli/acts/DU/2026/890/text.pdf | 17.06.2026 | Tak, tylko do porównania |
| **N-2025** | Ustawa z 18.12.2025, Dz.U. 2026 poz. 26 (kontrola zwolnień, art. 17) – https://api.sejm.gov.pl/eli/acts/DU/2026/26/text/T/D20260026L.pdf | 2026 | Tak, przez streszczenie |
| **N-2026** | Ustawa z 31.07.2026, Dz.U. 2026 poz. 1123 (opieka nad dziećmi do lat 3) – https://api.sejm.gov.pl/eli/acts/DU/2026/1123/text.pdf | 25.08.2026 | Tak: art. 9 i 48 |
| **INF** | ZUS, „Informacja do wniosku o zasiłek opiekuńczy”, druk 2933/26, oraz sam druk Z-15 2931/26 (lokalnie `druk.txt`) | od 24.10.2026 | Tak, bezpośrednio, w całości |
| **ZUS-www** | https://www.zus.pl/swiadczenia/zasilki/zasilek-opiekunczy/prawo-do-zasilku-i-okres-przyslugiwania | strona nosi datę 26.11.2018 | Tak, przez streszczenie. Źródło pomocnicze |
| **PROJ** | Komunikat MRPiPS o dodatkowych 60 dniach – https://www.gov.pl/web/rodzina/wazne-wiesci-dla-rodzicow-nawet-60-dni-dodatkowego-zasilku-opiekunczego-na-chore-dziecko | 26.05.2026 | Tak. To projekt, nie prawo |
| **RP** | „Rzeczpospolita” o liczeniu 14 lat na tle art. 112 KC i 188 KP (2009) – https://pro.rp.pl/prawo-w-firmie/art7797641-kiedy-konczy-sie-wolne-na-opieke-nad-dzieckiem | 2009 | Tak. Źródło wtórne |
| **KC, KP** | Kodeks cywilny i Kodeks pracy | – | **Nie.** Próba otwarcia art. 112 KC nie powiodła się, tekstu KP nie otwierano |

## 2. Reguły

Wiersze liczników na druku: **a** = dzieci do 8 lat i chore do 14 lat, **b** = chore dziecko powyżej 14 lat lub inny chory członek rodziny, **c** = niepełnosprawne: zdrowe 8–18 lat (choroba itp. stałego opiekuna) lub chore 14–18 lat.

### 2.1. Wiek, zdrowie, niepełnosprawność

| ID | Warunek → skutek | Podstawa | Status |
|---|---|---|---|
| P-01 | Chore dziecko przed ukończeniem 14 lat → prawo tak, wiersz a, limit 60. Orzeczenie nic tu nie zmienia | UZ art. 32 ust. 1 pkt 2; art. 33 ust. 1 pkt 1; INF II | [Ź] |
| P-02 | Zdrowe dziecko przed ukończeniem 8 lat, nieprzewidziane zamknięcie żłobka, klubu dziecięcego, przedszkola lub szkoły → tak, a/60. „Nieprzewidziane” = powiadomienie krócej niż 7 dni przed zamknięciem. Bez ZLA, potrzebne oświadczenie | UZ art. 32 ust. 1 pkt 1 lit. a; RZ § 36 ust. 1 pkt 1; próg 7 dni: INF I | [Ź] |
| P-03 | Zdrowe do 8 lat, choroba niani (umowa uaktywniająca) lub dziennego opiekuna → tak, a/60. Oświadczenie albo zaświadczenie o niezdolności opiekuna | UZ art. 32 ust. 1 pkt 1 lit. a; RZ § 36 ust. 1 pkt 4 | [Ź] |
| P-04 | Zdrowe do 8 lat, poród lub choroba małżonka albo rodzica stale opiekującego się dzieckiem → tak, a/60 | UZ art. 32 ust. 1 pkt 1 lit. b; RZ § 36 ust. 1 pkt 3 | [Ź] |
| P-05 | Zdrowe do 8 lat, pobyt tej osoby w szpitalu lub zakładzie stacjonarnym → tak, a/60 | UZ art. 32 ust. 1 pkt 1 lit. c | [Ź] |
| P-06 | Dziecko do 8 lat, decyzja o izolacji → dokumentem jest decyzja | RZ § 36 ust. 1 pkt 2 | [Ź] |
| P-07 | Zdrowe dziecko od 8 lat bez orzeczenia → brak prawa z art. 32 | brak podstawy w art. 32 ust. 1 | [W] |
| P-08 | Chore dziecko od 14 lat, bez kwalifikowanego orzeczenia → tylko jako „inny członek rodziny”: wiersz b, limit 14, konieczne wspólne gospodarstwo | UZ art. 32 ust. 1 pkt 3 i ust. 2; art. 33 ust. 1 pkt 2 | [Ź] |
| P-09 | Chore dziecko 14–18 lat z orzeczeniem → c/30 | UZ art. 32 ust. 1 pkt 2a; art. 33 ust. 1 pkt 1a; INF II | [Ź] |
| P-10 | Zdrowe dziecko 8–18 lat z orzeczeniem, gdy stały opiekun rodzi, choruje lub jest w szpitalu → c/30. Dotyczy też wieku 8–14 | UZ art. 32 ust. 1 pkt 2b; art. 33 ust. 1 pkt 1a; INF II | [Ź] |
| P-11 | Kwalifikuje tylko: znaczny stopień niepełnosprawności **albo** orzeczenie o niepełnosprawności ze wskazaniami (stała opieka i stały współudział opiekuna). Inne orzeczenie → „NIE” na druku i reguły ogólne | UZ art. 32 ust. 1 pkt 2a; RZ § 37 | [Ź]; „NIE” na druku [W] |
| P-12 | Orzeczenie musi obejmować dni opieki; wygasłe w trakcie dzieli okres | – | [W] |
| P-13 | Dziecko pełnoletnie, chore, także z orzeczeniem → b/14, wspólne gospodarstwo | UZ art. 32 ust. 1 pkt 3, ust. 2; INF I | [Ź]; „także z orzeczeniem” [W] |
| P-14 | „Dziecko” to własne, małżonka, przysposobione oraz przyjęte na wychowanie i utrzymanie | UZ art. 32 ust. 3 | [Ź] |
| P-15 | Dziecko partnera, z którym nie ma ślubu, nie jest „dzieckiem małżonka”. Prawo zależy od tego, czy zostało przyjęte na wychowanie i utrzymanie → ostrzeżenie, nie rozstrzygnięcie | UZ art. 32 ust. 3 | [W]/[N] |

### 2.2. Domownik i wspólne gospodarstwo

| ID | Warunek → skutek | Podstawa | Status |
|---|---|---|---|
| P-20 | We wspólnym gospodarstwie jest członek rodziny, który może zapewnić opiekę → brak prawa | UZ art. 34 | [Ź] |
| P-21 | Wyjątek: chore dziecko do 2 lat → odpowiedź TAK nie odbiera prawa | UZ art. 34; INF III | [Ź] |
| P-22 | Wyjątek z P-21 nie obejmuje zdrowego dziecka do 2 lat (np. zamknięty żłobek) | UZ art. 34, zakres słowa „chore” | [W] |
| P-23 | Domownik może tylko w części dni → TAK i podać dni; ryzyko odmowy dotyczy tych dni | druk pkt 1; UZ art. 34 | druk [Ź]; skutek dla części dni [W] |
| P-24 | Nie liczy się jako mogący: całkowicie niezdolny do pracy, chory, niesprawny ze względu na wiek, pracownik odpoczywający po nocnej zmianie, prowadzący działalność, niezobowiązany w świetle KRO, jeśli odmawia → NIE | INF III | [Ź] INF; sprawdzenia w ustawie nie wykonano |
| P-25 | Rodzic mieszkający osobno nie jest domownikiem, ale jego dni wchodzą do wspólnego limitu i do sekcji „drugi rodzic” | UZ art. 34 oraz 33 ust. 3; druk | [W] |
| P-26 | Wspólne gospodarstwo jest warunkiem prawa tylko dla „innych członków rodziny”, w tym dzieci powyżej 14 lat. Przy młodszym dziecku odpowiedź nie decyduje o prawie | UZ art. 32 ust. 2; RZ zał. 7 pkt 6 lit. d | [Ź]/[W] |
| P-27 | Dziecko 14–18 lat z orzeczeniem (pkt 2a, 2b) ma własną podstawę, więc wymóg gospodarstwa z ust. 2 formalnie jej nie dotyczy. Druk pyta jednak o każde dziecko powyżej 14 lat → odpowiedź i tak wpisać | UZ art. 32 ust. 1–2; druk pkt 2 | [W]/[N] |
| P-28 | Druk Z-15 nie pyta o pracę zmianową (stary zakres pytał). Zmiana nocna domownika wpływa tylko na odpowiedź 1 | RZ zał. 7 wobec RZ-2015 zał. 6 pkt 4 lit. b–c; INF III | [Ź] |

### 2.3. Limity roczne

| ID | Warunek → skutek | Podstawa | Status |
|---|---|---|---|
| P-30 | Σa ≤ 60 w roku kalendarzowym | UZ art. 33 ust. 1 pkt 1 | [Ź] |
| P-31 | Σc ≤ 30 | UZ art. 33 ust. 1 pkt 1a | [Ź] |
| P-32 | Σb ≤ 14, łącznie za wszystkie dorosłe osoby i dzieci od 14 lat | UZ art. 33 ust. 1 pkt 2, ust. 3 | [Ź] |
| P-33 | Σ(a+b+c) ≤ 60. Limity się nie dodają | UZ art. 33 ust. 2 | [Ź] |
| P-34 | Opieka w roku wyłącznie z pkt 2a, 2b, 3 → Σ(b+c) ≤ 30, w tym b ≤ 14 | UZ art. 33 ust. 2; INF II | [Ź] |
| P-35 | INF opisuje P-34 dodatkowo warunkiem „nie masz innych dzieci do 14 lat”; ustawa patrzy na to, kogo dotyczyła opieka. Rozbieżny przypadek: jest młodsze dziecko, ale w roku nie było na nie zasiłku → ostrzegać przy 30, nie rozstrzygać | jw. | [N] |
| P-36 | Limit jest wspólny dla wszystkich uprawnionych i niezależny od liczby dzieci: sumować dni swoje, drugiego rodzica, małżonka i innych członków rodziny | UZ art. 33 ust. 3; INF II | [Ź] |
| P-37 | Dwoje dzieci chorych w te same dni, jeden opiekun → każdy dzień liczy się raz | UZ art. 33 ust. 3; art. 11 ust. 4 w zw. z art. 35 | [W] |
| P-38 | Za ten sam okres zasiłek bierze tylko jeden rodzic | ZUS-www | [Ź] tylko strona ZUS z 2018 r. |
| P-39 | Zmiana płatnika nie odnawia limitu. Pytanie 3: „nie zmieniałem” / NIE (zmiana bez zasiłku) / TAK i dni w wierszach a, b, c | UZ art. 33; RZ zał. 7 pkt 6 lit. a; druk pkt 3 | [Ź]; brak odnowienia [W] |
| P-40 | Wniosek przekracza limit → zasiłek najwyżej za dni do wyczerpania limitu; wniosek nadal można złożyć | UZ art. 33 | [W] |
| P-41 | 1 stycznia liczniki wracają do zera, także pytanie 3 i odpowiedź o drugim rodzicu | UZ art. 33 („rok kalendarzowy”); druk | [Ź]; skutek dla pytań [W] |

Dostępne dni dla nowego okresu `[W]`:
- a: `min(60 − Σa, 60 − Σwszystkie)`
- b: `min(14 − Σb, sufit − Σwszystkie)`
- c: `min(30 − Σc, sufit − Σwszystkie)`
- `sufit` = 60, jeśli w roku była (lub właśnie jest) opieka z wiersza a; w przeciwnym razie 30.

### 2.4. Noworodek (art. 32a)

| ID | Warunek → skutek | Podstawa | Status |
|---|---|---|---|
| P-45 | Matka przed upływem 8 tygodni po porodzie jest w szpitalu, ma orzeczenie o niezdolności do samodzielnej egzystencji albo porzuciła dziecko → **dodatkowy** zasiłek dla ojca lub innego ubezpieczonego członka najbliższej rodziny, który przerywa pracę | UZ art. 32a ust. 1–2 | [Ź] |
| P-46 | INF dodaje znaczny stopień niepełnosprawności oraz wymóg, by matka była ubezpieczona i pobierała macierzyński | INF I | [Ź] INF |
| P-47 | Do 8 tygodni, najdalej do 56. dnia życia dziecka | UZ art. 32a; INF II | [Ź] |
| P-48 | Tych dni nie wlicza się do 60/30/14 ani nie wpisuje do liczników na druku | druk, instrukcja pkt 5; INF II | [Ź] |
| P-49 | Inne dokumenty: pobyt matki w placówce, oświadczenie o jej macierzyńskim, orzeczenie albo oświadczenie o porzuceniu z datą | RZ § 40 | [Ź] |

### 2.5. Dni, urlopy, wyłączenia

| ID | Warunek → skutek | Podstawa | Status |
|---|---|---|---|
| P-50 | Zasiłek liczy się za każdy dzień, także wolny. Weekend i święto wewnątrz okresu zużywają limit | UZ art. 11 ust. 4 w zw. z art. 35 ust. 2 | [Ź] |
| P-51 | Dwa osobne zwolnienia (do piątku i od poniedziałku): sobota i niedziela między nimi nie są dniami opieki | UZ art. 11 ust. 4 a contrario | [W] |
| P-52 | Praca zmianowa lub niepełny etat nie zmienia liczenia: liczą się dni kalendarzowe, nie zmiany ani godziny | jw. | [W] |
| P-53 | Dni z prawem do wynagrodzenia na podstawie odrębnych przepisów → brak zasiłku | UZ art. 12 ust. 1 w zw. z art. 35 ust. 2; INF III | [Ź] |
| P-54 | Urlop bezpłatny lub wychowawczy → brak zasiłku | UZ art. 12 ust. 2; INF III | [Ź] |
| P-55 | Urlop opiekuńczy z KP → brak zasiłku. To osobne uprawnienie, nie wpisywać go na Z-15 ani do liczników | UZ art. 12 ust. 2; INF III; „nie wpisywać” | [Ź]/[W] |
| P-56 | Zwolnienie z art. 188 KP (dziecko do 14 lat, z zachowaniem wynagrodzenia) nie jest zasiłkiem: bez Z-15, nie zużywa limitu | RP; UZ art. 12 ust. 1 | [W]; wymiaru i brzmienia KP nie sprawdzono |
| P-57 | Urlop wypoczynkowy w tych samych dniach: to dni z wynagrodzeniem. Nie potwierdzono, czy choroba dziecka przerywa urlop → najwyżej neutralne ostrzeżenie | UZ art. 12 ust. 1 | [N] |
| P-58 | Areszt tymczasowy lub kara pozbawienia wolności → brak | UZ art. 12 ust. 2 (są wyjątki); INF III | [Ź] |
| P-59 | Praca zarobkowa lub aktywność niezgodna z celem zwolnienia → utrata zasiłku za cały okres tego zwolnienia; wyjątek dla czynności incydentalnych wymuszonych istotnymi okolicznościami | UZ art. 17 ust. 1–1b w zw. z art. 35 ust. 2 | [Ź] |
| P-60 | Sfałszowane zaświadczenie albo zaświadczenie unieważnione kontrolą → brak | UZ art. 17 ust. 2; INF III | [Ź] |

### 2.6. Ubezpieczenie, płatnik, terminy, kontrola

| ID | Warunek → skutek | Podstawa | Status |
|---|---|---|---|
| P-65 | Bez okresu wyczekiwania: od pierwszego dnia ubezpieczenia chorobowego | INF III | [Ź] INF |
| P-66 | Tylko w trakcie ubezpieczenia. Po ustaniu zatrudnienia lub innego tytułu → brak, nawet gdy ZLA trwa dalej | INF III | [Ź] INF |
| P-67 | Zlecenie lub działalność: warunkiem jest ubezpieczenie chorobowe. Bez niego brak prawa | UZ art. 32 ust. 1 („ubezpieczony”) | [W]; zasad dobrowolności nie sprawdzano w ustawie systemowej |
| P-68 | Działalność: zadłużenie składkowe ponad 1% minimalnego wynagrodzenia w dniu powstania prawa → brak do czasu spłaty; po 6 miesiącach bez spłaty prawo się przedawnia | UZ art. 2a ust. 1–2 | [Ź] |
| P-69 | Płatnik zgłaszający ponad 20 ubezpieczonych wypłaca sam; pozostałym, a także działalności i duchownym, płaci ZUS. Stan bada się na 30 listopada (dla 2027 r.: 30.11.2026) | UZ art. 61 ust. 1–2 | [Ź]; zastosowanie do 2027 [W] |
| P-70 | Gdy płaci ZUS, dochodzi zaświadczenie Z-3 (pracownik) lub Z-3a (inny tytuł), a za dalszy okres ZAS-12. Działalność, współpracujący, duchowni i marynarze: bez zaświadczenia | INF IV | [Ź] |
| P-71 | Dwa tytuły ubezpieczenia (np. dwie prace) → osobny wniosek u każdego płatnika | – | [N] |
| P-72 | Roszczenie przedawnia się po 6 miesiącach od ostatniego dnia okresu, za który zasiłek przysługuje; po przeszkodzie niezależnej liczy się od jej ustania; 3 lata przy błędzie płatnika lub ZUS | UZ art. 67 ust. 1, 3, 4 | [Ź] |
| P-73 | Wypłata w terminie wynagrodzeń, najpóźniej 30 dni od wyjaśnienia ostatniej okoliczności | UZ art. 64 ust. 1 | [Ź] |
| P-74 | Kontrola może sprawdzić, czy był domownik mogący zapewnić opiekę (poza chorym dzieckiem do 2 lat) | UZ art. 68a | [Ź] |
| P-75 | Zmiana danych po złożeniu → obowiązek powiadomienia płatnika zasiłku | oświadczenie na druku, str. 5 | [Ź] |
| P-76 | Dokument zagraniczny: nazwa placówki lub lekarza, data wystawienia, podpis, początek i koniec. Tłumaczenie, chyba że wystawiono go w UE, EOG, Szwajcarii lub państwie z umową | INF IV; RZ § 35 | [Ź] |
| P-77 | Seria i numer ZLA: druk mówi „jeśli pamiętasz”, więc brak nie jest błędem | druk str. 2; RZ zał. 7 pkt 2 | [Ź] |

### 2.7. Kto wypełnia którą sekcję

| ID | Sytuacja → wpis | Podstawa | Status |
|---|---|---|---|
| P-80 | Opieka nad dzieckiem → sekcja „drugi rodzic”. Rodzic nieznany → zaznaczyć pole „nieznany” | druk str. 3 | [Ź] |
| P-81 | Małżonek jest drugim rodzicem → sekcji „małżonek” nie wypełniać | druk str. 4 | [Ź] |
| P-82 | Małżonek **nie** jest rodzicem dziecka (rodzina patchworkowa) → wypełnić obie sekcje: drugiego rodzica i małżonka | druk str. 3–4; RZ zał. 7 pkt 6 lit. b | [W] |
| P-83 | Wnioskodawca bez ślubu, także żyjący z drugim rodzicem → „nie mam małżonka” | druk str. 4 | [W] |
| P-84 | Wnioskuje ojczym lub macocha → prawo tak (dziecko małżonka). Małżonek jest rodzicem, więc trafia do sekcji drugiego rodzica; drugi rodzic biologiczny nie ma osobnego miejsca | UZ art. 32 ust. 3; druk | prawo [Ź]; wypełnienie [N] |
| P-85 | Rodzic zastępczy: „dziecko przyjęte na wychowanie i utrzymanie” → prawo jak dla dziecka własnego | UZ art. 32 ust. 3 | [W] co do rodziny zastępczej |
| P-86 | Inny członek rodziny (np. babcia) brał w tym roku zasiłek na **to** dziecko → str. 4 pkt 1; na **inną** osobę → str. 5 pkt 2. Oba wliczać do limitu | druk; RZ zał. 7 pkt 6 lit. c; UZ art. 33 ust. 3 | [Ź] |
| P-87 | Drugi rodzic nie żyje: druk nie ma takiego pola; „nieznany” byłoby nieprawdą. Ewentualnie „Uwagi” | druk | [N] |

## 3. Daty graniczne

**Ukończenie wieku.** Wiek osiąga się z początkiem dnia urodzin (art. 112 KC, wg RP; samego KC nie otwarto). Ustawa zasiłkowa nie ma, o ile widać, własnej reguły. Stosowanie KC do zasiłku: `[W]`. Ostatnim dniem „do ukończenia X lat” jest więc **dzień przed urodzinami**.

| Próg | Urodzone | Ostatni dzień starej reguły | Pierwszy dzień nowej |
|---|---|---|---|
| 2 lata, wyjątek domownika | 20.02.2025 | 19.02.2027: TAK nie szkodzi | 20.02.2027: TAK odbiera prawo |
| 8 lat, zdrowe | 10.05.2019 | 09.05.2027: a | 10.05.2027: brak prawa; z orzeczeniem i chorym opiekunem c |
| 14 lat, chore | 15.03.2013 | 14.03.2027: a | 15.03.2027: b (z orzeczeniem c) |
| 18 lat, z orzeczeniem | 01.09.2009 | 31.08.2027: c | 01.09.2027: b, tylko gdy chore i we wspólnym gospodarstwie |
| 29 lutego | 29.02.2009 | 27.02.2027: c | 28.02.2027 `[N]`: z ogólnej reguły o braku dnia w miesiącu, brzmienia nie sprawdzono |

W dniu 14. urodzin druk ma lukę słowną („do lat 14” / „powyżej 14 lat”). Przyjąć b `[W]`.

**Okres przez 14. urodziny.** Urodzone 15.03.2013, opieka 12–18.03.2027: 12–14.03 = 3 dni a, 15–18.03 = 4 dni b. Liczyć każdy dzień osobno `[W]`. Czy ZUS dzieli tak jedno zwolnienie, nie potwierdzono `[N]`.

**Przełom roku.** Opieka 28.12.2026–03.01.2027 = 7 dni: 4 z limitu 2026 i 3 z limitu 2027.
- W 2026 r. wykorzystano 58 dni: w grudniu zostają 2 dni (28 i 29.12), a 30 i 31.12 są ponad limit. Od 1.01.2027 prawo wraca `[W]`.

**Dni wolne.**
- Pt 8.01–pn 11.01.2027 w jednym okresie = 4 dni. Dwa osobne okresy, 8.01 i 11.01 = 2 dni.
- Okres jednodniowy 7.01–7.01.2027 = 1 dzień.

**Limity.**

| Wykorzystane | Nowy wniosek | Wynik |
|---|---|---|
| a 59 | a 1 | 60, mieści się |
| a 58 | a 5 | 2 dni w limicie, 3 ponad |
| b 14 | b 1 | 0 dni, choć suma to 15 z 60 |
| a 50 | b 12 | 10 dni: b się mieści, suma nie |
| c 20 | b 12 | 10 dni: sufit 30, bo nie było a |
| c 30 | a 5 | 5 dni: a otwiera sufit 60 |
| ja a 40 + drugi rodzic a 20 | a 1 | 0 dni |
| dwoje dzieci w te same 5 dni | – | 5 dni, nie 10 `[W]` |
| 56 dni z art. 32a | a 5 | 5 dni, 56 się nie liczy |

**Zamknięcie placówki** (15.01.2027): powiadomienie 9.01 = 6 dni, spełnia; 8.01 = 7 dni, nie spełnia („krócej niż 7”) `[W]`.

**Noworodek**, urodzony 5.01.2027: 56. dzień życia to 1.03.2027, jeśli dzień urodzenia jest pierwszym. Przy liczeniu ośmiu tygodni od następnego dnia wychodzi 2.03.2027. Bezpieczniej 1.03 i ostrzeżenie `[N]`.

**Przedawnienie.** Okres kończy się 7.01.2027 → koniec 6 miesięcy ok. 7.07.2027 `[W]`.

**Koniec umowy.** Umowa do 10.01.2027, ZLA 8–14.01.2027 → prawo 8–10.01, od 11.01 brak `[W]` z P-66.

## 4. Zmiany prawa 2025–2027 (i 2028)

| Od | Zmiana | Wpływ |
|---|---|---|
| 24.10.2026 | RZ zastępuje RZ-2015 (§ 42–43: 14 dni od ogłoszenia 9.10.2026). Nowy zakres wniosku (zał. 7), bez pytań o pracę i zmiany | Jeden druk Z-15. W odczytanym tekście RZ nie było przepisu przejściowego o starych drukach |
| ok. 12 mies. po ogłoszeniu, tj. ok. 10.2027 | Wchodzi § 39 RZ (elektroniczne zaświadczenia lekarskie) | Zakres § 39 do sprawdzenia; może zmienić załączniki |
| 2026, 3 mies. po ogłoszeniu N-2025 (dokładnej daty nie ustalono) | Nowy art. 17: definicje pracy zarobkowej i aktywności niezgodnej z celem; nowe art. 68a–68g o kontroli | Nie zmienia pól; ryzyko przy odpowiedzi o domowniku |
| **01.01.2027** | N-2025: art. 17 ust. 1d–1e oraz zmiany art. 9, 18, 23 i 59 ust. 4a UZ | Nie znaleziono zmiany limitów, wieku ani druku. Treść ust. 1d–1e i jej skutek dla opieki `[N]` |
| 01.01.2028 | N-2026 art. 9: art. 32 ust. 1 pkt 1 lit. a obejmie też punkt opieki dziennej, oddział przedszkolny w szkole i inne formy wychowania przedszkolnego | Wykaz placówek trzymać w danych, z datą obowiązywania |
| nieustalone | PROJ: dodatkowe 60 dni (razem do 120) na dziecko do 18 lat z chorobą onkologiczną lub przewlekłą | **Nie jest prawem** według tego, co znaleziono: komunikat z 26.05.2026 mówi o projekcie. Uchwalenia nie znaleziono, ale go nie wykluczono. Limity powinny mieć datę obowiązywania |

W tekście UZ na 16.09.2026 limity nadal wynoszą 60/30/14, a nie znaleziono aktu zmieniającego je od 2027 r.

## 5. Rozbieżności z projektem aplikacji

**Mogą dać błędny wniosek lub licznik**
1. **Małżonek i inny członek rodziny są poza MVP (sekcja 2), a dotyczą też wniosków na dziecko** (P-82, P-83, P-86). Osoba bez ślubu musi mieć „nie mam małżonka”, a osoba z małżonkiem niebędącym rodzicem jego dane. Minimum: pytanie „czy małżonek jest rodzicem dziecka / nie mam małżonka”, a przy patchworku lub zasiłku babci odesłanie do druku ZUS.
2. **Wiek liczony na pierwszy dzień opieki (sekcja 5)**. Przy urodzinach w środku okresu zmienia się wiersz i limit. Liczyć każdy dzień osobno. Jest walidator, ale licznik byłby błędny.
3. **Dwoje dzieci w te same dni.** Sumowanie wniosków policzy dni podwójnie. Liczyć unikalne dni jednego opiekuna (P-37).
4. **Tylko wpisy wcześniejsze niż pierwszy dzień wniosku.** Przy składaniu wniosków nie po kolei pominie to późniejsze dni tego samego roku. Walidator limitu powinien sprawdzać cały rok; na druku zostawić dni otrzymane do daty wniosku.
5. **Brak sufitu 30 dni dla samych b i c** (P-34) oraz łącznego 60 dla b i c. Tabela ma tylko trzy niezależne limity, a ekran zawsze „z 60”.

**Braki w walidatorach**
6. Domownik = TAK: brak rozróżnienia chorego dziecka do 2 lat, u którego TAK nie szkodzi. Brakuje progu 2 lat na liście wieku.
7. Dziecko od 14 lat bez orzeczenia i wspólne gospodarstwo NIE → ostrzec o braku prawa, nie tylko o niezgodności danych.
8. Okres nachodzący na wpis **drugiego rodzica** (P-38), nie tylko na własny wniosek.
9. Zmiana płatnika: TAK musi zapisać dni w wierszach a/b/c i wrócić do „nie zmieniałem” 1 stycznia. Te dni są już w historii użytkownika, więc nie wolno ich doliczyć dwa razy.
10. Dodatkowe 56 dni na noworodka: wpis ręczny potrzebuje rodzaju „nie wliczaj do limitu”.
11. Opcjonalnie: wniosek po 6 miesiącach od końca okresu (P-72).

**Do decyzji**
12. Założenie „dziecko chore” jest poprawne dla typowego użycia, ale dla dziecka z orzeczeniem w wieku 8–14 lat zdrowe daje c, a chore a. Zdrowe dziecko od 8 lat bez orzeczenia nie daje prawa. Wystarczy przełącznik rodzaju przy wniosku, nie tylko w historii.
13. „Wspólne gospodarstwo: NIE” poniżej 14 lat nie wpływa na prawo (P-26), ale jest oświadczeniem, które literalnie dotyczy dziecka **powyżej** 14 lat. Puste pole też byłoby uzasadnione; źródła nie rozstrzygają.
14. Załącznik 7 do RZ (pkt 6 lit. a–c) wymienia także płatnika przy wcześniejszych zasiłkach, a druk Z-15 nie ma na to pola. Trzymać się druku; w razie potrzeby „Uwagi”.
15. Orzeczenie TAK/NIE bez daty ważności to decyzja użytkownika. Skutek: aplikacja nie wykryje wygaśnięcia (P-12). Wystarczy stała, krótka uwaga przy polu.

**Zgodne z przepisami:** limity 60/30/14, wspólny limit rodziny, dni kalendarzowe z oboma końcami, reset 1 stycznia, podział okresu przez Nowy Rok, ostrzeżenia zamiast blokad.

## 6. Niepotwierdzone

- Brzmienie art. 112 KC, art. 188 KP i przepisów KP o urlopie opiekuńczym w tekstach urzędowych.
- Dokładne odesłania w art. 35 ust. 2 UZ: jedno streszczenie podało art. 11 ust. 4–5, drugie tylko ust. 4; art. 12 i 17 są w obu.
- Okres przejściowy dla starych druków Z-15A/Z-15B: strona ZUS nie wczytała treści artykułu.
- Praktyka ZUS: podział zwolnienia w dniu urodzin, dwa zwolnienia na dwoje dzieci w te same dni, ostatni dzień 8 tygodni.
- Obecny etap prac nad dodatkowymi 60 dniami.
