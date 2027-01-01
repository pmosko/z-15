# Kreator: pytanie po pytaniu (1.7.0)

Zatwierdzone 01.01.2027: Piotr wybrał wariant A i wykonanie bez osobnego przeglądu ekranów.

**Po co:** pięć kroków zbierało głównie dane, a trudniejsze pytania (domownik, orzeczenie, zmiana pracodawcy, inni krewni) były na długich ekranach albo dopiero na druku. Kreator zadaje je po kolei i pomija te, które kogoś nie dotyczą.

## Zakres
- Tak: pierwszy wniosek i wniosek na nową osobę. Każdy działający scenariusz z [katalogu](../../scenariusze.md) da się przejść kreatorem.
- Tak: przypadek, którego strona nie obsługuje (56 dni na noworodka), jest rozpoznany na pierwszym pytaniu i prowadzi do pustego druku.
- Nie: kolejny wniosek na znaną osobę. To nadal dni i druk. Odpowiedzi podpowiedziane z poprzedniego wniosku są wypisane obok druku. Tak samo osoba dodana wcześniej w „Danych”: braki pokazuje druk. Świeży profil drugiego rodzica, bez adresu albo pracodawcy, zaczyna od pełnego kreatora.
- Nie: zmiana samego druku, danych i zapisu.

## Rozważone podejścia
1. **Zamiast pięciu kroków** (wybrane): jedna ścieżka, bez wybierania trybu. Koszt: więcej krótkich ekranów.
2. Obok kroków: dwie ścieżki do utrzymania i wybór, zanim ktoś wie, czego potrzebuje.
3. Tylko „uzupełnij braki po kolei” po krokach: najmniej pracy, ale początek bez zmian.

## Pytania

| Część | Adres | Pytanie | Kiedy |
|---|---|---|---|
| Opieka | `kto` | chore dziecko, zdrowe dziecko, noworodek albo ktoś inny | pierwszy wniosek i nowa osoba |
| Opieka | `dni` | który pracodawca, dni; przy znanych osobach też na kogo | zawsze |
| Osoba | `dziecko` | imię, PESEL, pokrewieństwo, czy mieszka z Tobą | zawsze |
| Osoba | `orzeczenie` | orzeczenie dziecka | dziecko |
| Osoba | `domownik` | czy ktoś w domu może się zająć | zawsze |
| Osoba | `gospodarstwo` | wspólne gospodarstwo | dziecko, które w dniach opieki ma 14 lat lub więcej |
| Rodzina | `rodzic` | drugi rodzic | dziecko |
| Rodzina | `rodzic-zasilek` | jego dni w tym roku | drugi rodzic jest podany |
| Rodzina | `malzonek` | małżonek, a gdy trzeba, jego dane i dni | pierwszy wniosek; na nową osobę, gdy brak odpowiedzi albo druk chce jego danych |
| Rodzina | `krewni` | czy w roku opieki zasiłek brał ktoś jeszcze | zawsze |
| Ty | `ty`, `adres`, `konto` | Twoje dane | pierwszy wniosek |
| Praca | `pracodawca`, `zmiana-pracodawcy` | pracodawca i jego zmiana w tym roku | pierwszy wniosek |
| | `druk` | sprawdzenie i pobranie | zawsze |

Kolejny wniosek: `dni` i `druk`.

## Zasady
- Od 1.8.0 pytanie, objaśnienie i odpowiedzi są w jednej ramce, a postęp nad nią. Wcześniej tytuł nad ramką gubił się na telefonie. Pytanie o powód (`powod`) weszło do pierwszego, a stary adres nadal działa.
- Jeden temat na ekran. Pola to te same widoki, co w okienkach na druku i w Danych, więc odpowiedź wpisana tu jest od razu tam.
- Nic nie blokuje. Gdy czegoś brakuje, przycisk nazywa się „Pomiń na razie” i nie jest wyróżniony, a puste pole czeka na druku na żółto. Wyjątek: konto jest na druku dobrowolne, więc puste nie jest brakiem. Dni przypominają o sobie raz, jak dotąd.
- „Przejdź od razu do druku” jest przy każdym pytaniu oprócz dwóch pierwszych. „Wstecz” z druku wraca do ostatniego otwartego pytania.
- Lista pytań wynika z danych, więc po zmianie odpowiedzi może się wydłużyć. Otwarte pytanie nigdy nie znika pod palcem.
- Pytanie spoza listy (stary link, zmienione dane) otwiera najbliższe następne. Dawne numery kroków działają: 1 dni, 2 dziecko, 3 ty, 4 pracodawca, 5 druk.
- „Nie” przy innych krewnych czyści to, co o nich wpisano w tym wniosku. Dni z historii zostają.
