# Jak liczymy dni

Podstawą jest [ustawa z 25 czerwca 1999 r. o świadczeniach pieniężnych z ubezpieczenia społecznego w razie choroby i macierzyństwa](https://api.sejm.gov.pl/eli/acts/DU/2026/854/text/U/D20260854Lj.pdf) (tu: „ustawa zasiłkowa”), głównie art. 32 i 33. Ostatecznie dni liczy ZUS albo pracodawca.

## Trzy wiersze druku

Każdy dzień opieki trafia do jednego wiersza. Decyduje wiek dziecka w tym dniu, to, czy jest chore, i orzeczenie o niepełnosprawności.

| Wiersz | Kogo dotyczy | Limit w roku |
|---|---|---|
| **a** (pierwszy) | chore dziecko do 14 lat i zdrowe do 8 lat, np. gdy zamknięto przedszkole | 60 |
| **b** (drugi) | chore dziecko od 14 lat bez orzeczenia i inny chory członek rodziny | 14 |
| **c** (trzeci) | dziecko z orzeczeniem: chore od 14 do 18 lat albo zdrowe od 8 do 18 lat, gdy choruje, rodzi lub jest w szpitalu rodzic lub małżonek wnioskodawcy, który stale się nim opiekuje | 30 |

Dzień urodzin należy już do starszej grupy. Zdrowe dziecko od 8 lat bez orzeczenia nie daje prawa do zasiłku, więc jego dni nie trafiają do żadnego wiersza.

## Limit razem

- Wszystkie wiersze razem: najwyżej 60 dni w roku kalendarzowym.
- Jeśli w całym roku nie było opieki z wiersza **a**: najwyżej 30 dni.
- Limit jest wspólny dla rodziny. Nie zależy od liczby dzieci ani opiekunów i nie odnawia się po zmianie pracodawcy.

## Zasady liczenia

1. Liczą się dni kalendarzowe, także weekendy i święta w środku okresu.
2. Ten sam dzień jednego opiekuna liczy się raz, nawet przy dwojgu dzieci albo dwóch pracodawcach.
3. Okres przez Nowy Rok dzieli się na dwa lata, a 1 stycznia licznik zaczyna od zera.
4. Poprawiony wniosek zastępuje poprzedni, więc dni nie liczą się dwa razy.
5. Dodatkowych 56 dni na noworodka nie wlicza się do limitu.

## Przykłady

| Wykorzystane | Nowy wniosek | Wynik |
|---|---|---|
| wiersz a: 55 dni | wiersz a: 5 dni | razem 60 dni, mieści się |
| wiersz a: 56 dni | wiersz a: 5 dni | 4 dni w limicie, 1 dzień ponad |
| wiersz b: 14 dni | wiersz b: 1 dzień | ponad limit wiersza b, choć razem to 15 dni |
| wiersz a: 50 dni | wiersz b: 12 dni | 10 dni w limicie, bo razem może być 60 |
| wiersz c: 20 dni | wiersz b: 12 dni | 10 dni w limicie, bo bez wiersza a razem może być 30 |
| wiersz a: ja 40 dni, drugi rodzic 20 dni | wiersz a: 1 dzień | nic nie zostało |

## Czego przepisy nie mówią wprost

Tu przyjęliśmy rozumienie, które wydaje się najbliższe ustawie. Gdy zależą od tego pieniądze, zapytaj kadry albo ZUS.

- Dwoje dzieci w te same dni: liczymy dzień raz.
- Zwolnienie obejmujące 14. urodziny: dzielimy je na dni przed urodzinami i od urodzin.
- Które z dni ponad limit przepadają: zakładamy, że ostatnie.

Pełna lista sytuacji z przykładami i testami jest w [katalogu scenariuszy](https://github.com/pmosko/z-15/blob/main/docs/scenariusze.md), a porównanie z tekstem ustawy w [notatce o przepisach](https://github.com/pmosko/z-15/blob/main/docs/badania/weryfikacja-tekstu.md).
