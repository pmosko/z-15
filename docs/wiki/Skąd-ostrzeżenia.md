# Skąd ostrzeżenia

Strona sprawdza wniosek, ale niczego nie blokuje: PDF zawsze da się pobrać, a decyzja należy do Ciebie. W tabelach „…” zastępuje datę, liczbę albo nazwę, a dłuższe komunikaty mają tu tylko początek. Kod w ostatniej kolumnie to nazwa reguły w `src/validators`, przydatna tylko programistom. Przy ostrzeżeniach, które wymagają wyjaśnienia, na stronie jest przycisk „Dlaczego?”.

Numery artykułów bez nazwy odnoszą się do [ustawy zasiłkowej](https://api.sejm.gov.pl/eli/acts/DU/2026/854/text/U/D20260854Lj.pdf).

## Prawo do zasiłku i limit

| Komunikat na stronie | Kiedy się pojawia | Podstawa | Kod |
|---|---|---|---|
| Rok …: … mieści się w limicie, … ponad limit. | dni rodziny przekraczają roczny limit | art. 33 ustawy zasiłkowej | `limit` |
| Na zdrowe dziecko od 8 lat bez orzeczenia zasiłek nie przysługuje | zdrowe dziecko od 8 lat bez orzeczenia | art. 32 ust. 1 | `no-basis` |
| … dziecko kończy …. | w trakcie opieki dziecko kończy wiek, od którego zmieniają się zasady | art. 32 ust. 1, art. 112 Kodeksu cywilnego | `birthday` |
| Odpowiedź o wspólnym gospodarstwie jest inna niż w danych dziecka. | odpowiedź o wspólnym gospodarstwie nie pasuje do wieku lub danych dziecka albo inna chora osoba z Tobą nie mieszka | art. 32 ust. 2 | `shared-household` |
| Za dni, w które opiekę może zapewnić domownik, zasiłek może nie przysługiwać. | domownik może zapewnić opiekę, więc zasiłek za te dni może nie przysługiwać | art. 34 | `household-risk` |
| Przy chorym dziecku do 2 lat obecność domownika nie odbiera prawa do zasiłku. | jak wyżej, ale dziecko jest chore i nie ma 2 lat, więc nie wpływa to na prawo do zasiłku | art. 34 | `household-under-2` |
| W „Dniach opieki” drugi rodzic ma zasiłek za ten sam dzień. | oboje rodzice mają zasiłek za ten sam dzień na to samo dziecko | strona ZUS o zasiłku opiekuńczym | `same-day-both` |
| Drugi rodzic ma w tych dniach zasiłek na inną osobę. | drugi rodzic ma w tych dniach zasiłek na inną osobę | brak jasnej reguły, dlatego tylko informacja | `parents-other-child` |
| Termin na wniosek o zasiłek za te dni mija …. | do końca 6 miesięcy na złożenie wniosku zostało mniej niż 30 dni | art. 67 ust. 1 | `claim-soon` |
| To dziecko nie ma jeszcze 18 lat. | przez „Ktoś inny z rodziny” wpisano niepełnoletnie dziecko | art. 32 ust. 1 pkt 2 i 2a | `relative-child` |
| Termin na wniosek o zasiłek za te dni minął … | 6 miesięcy już minęło | art. 67 ust. 1 | `claim-late` |

## Okres i daty

| Komunikat na stronie | Kiedy się pojawia | Podstawa | Kod |
|---|---|---|---|
| Nie podano dni opieki. | nie podano dni opieki | druk, strona 2 | `period-missing` |
| Brakuje daty opieki albo wpisana data nie istnieje. | data jest pusta albo niemożliwa | druk | `date-invalid` |
| Ostatni dzień opieki jest wcześniejszy niż pierwszy. | koniec opieki jest przed początkiem | druk | `date-order` |
| Część dni jest już w innym wniosku na tę samą osobę | część dni jest już w innym wniosku na tę samą osobę | dni liczą się raz | `overlap` |
| Okres zaczyna się zaraz po poprzednim. | okres zaczyna się zaraz po poprzednim, więc nowy wniosek może być zbędny | strona ZUS | `adjacent` |
| Opieka przechodzi na następny rok, a limit i pytania na druku dotyczą jednego roku. | okres przechodzi przez Nowy Rok | art. 33 ust. 1, limit na rok kalendarzowy | `year-crossing` |
| Data wniosku jest wcześniejsza niż początek opieki. | data wniosku jest w przyszłości albo przed początkiem opieki | druk, strona 5 | `sign-date` |

## Rodzina i pracodawca

| Komunikat na stronie | Kiedy się pojawia | Podstawa | Kod |
|---|---|---|---|
| Brak odpowiedzi: …. | brakuje odpowiedzi na pytanie z druku | druk, strony 2 i 3 | `answer-missing` |
| Podaj dni, w które domownik może zapewnić opiekę. | zaznaczono, że domownik może pomóc, ale nie podano dni | druk, strona 3 | `household-days` |
| Dni domownika wykraczają poza okres opieki. | dni domownika wykraczają poza okres opieki | druk, strona 3 | `household-dates` |
| Odpowiedź o orzeczeniu jest inna niż w poprzednim wniosku na to dziecko | odpowiedź o orzeczeniu jest inna niż w poprzednim wniosku | porównanie z „Dniami opieki” | `disability-changed` |
| Brakuje danych drugiego rodzica. | brakuje danych drugiego rodzica | druk, strona 3 | `parent-incomplete` |
| Podaj liczbę dni zasiłku drugiego rodzica. | drugi rodzic brał zasiłek, ale nie podano liczby dni | druk, strona 3 | `parent-days` |
| Odpowiedź o drugim rodzicu różni się od wpisów w „Dniach opieki” | odpowiedź o drugim rodzicu różni się od wpisanych dni | porównanie z „Dniami opieki” | `parent-mismatch` |
| W „Dniach opieki” są dni drugiego rodzica po dacie wniosku (…). | drugi rodzic ma dni po dacie wniosku, które nie trafią na druk | druk pyta o zasiłek już otrzymany | `parent-pending` |
| W „Dniach opieki” są dni drugiego rodzica, którego nie ma już w danych. | wpisane są dni osoby, której nie ma już w danych | porównanie z „Dniami opieki” | `parent-orphan` |
| W danych nie zaznaczono, czy masz małżonka. | nie wiadomo, czy jest małżonek | druk, strona 4 | `spouse-unanswered` |
| Małżonek nie jest rodzicem tego dziecka, więc druk wymaga jego danych na stronie 4. | małżonek nie jest rodzicem dziecka albo opiekujesz się kimś innym niż dziecko, więc druk wymaga jego danych | druk, strona 4 | `spouse-not-parent` |
| Zasiłek brał też inny członek rodziny. | zasiłek brał też inny członek rodziny | druk, strony 4 i 5 | `other-relative` |
| Podaj liczbę dni zasiłku u poprzedniego pracodawcy. | był zasiłek u poprzedniego pracodawcy, ale nie podano dni | druk, strona 3 | `previous-payer-days` |
| Masz innego pracodawcę niż w … r. | pracodawca jest inny niż w zeszłym roku | druk pyta tylko o bieżący rok | `payer-january` |
| Roczny limit w tym wierszu to … dni. | liczba dni w wierszu przekracza jego limit | art. 33 | `days-limit` |
| Wpisz całkowitą liczbę dni, większą od zera. | liczba dni jest ujemna, zerowa albo nie mieści się w dwóch cyfrach | pole na druku | `days-range` |

## Dane i numery

| Komunikat na stronie | Kiedy się pojawia | Podstawa | Kod |
|---|---|---|---|
| …: ten numer jest błędny. | PESEL, NIP, REGON albo numer konta ma literówkę | cyfra kontrolna | `checksum` |
| Ten sam PESEL jest już wpisany przy innej osobie na tym druku. | ten sam PESEL jest u dwóch osób na druku | numer jest niepowtarzalny | `duplicate-pesel` |
| Stopień pokrewieństwa to „…”, a PESEL dziecka należy do …. | płeć z numeru PESEL nie pasuje do pokrewieństwa | budowa numeru PESEL | `sex-mismatch` |
| Ta osoba ma …. | wiek nie pasuje do roli, np. rodzic ma mniej niż 18 lat | data urodzenia | `age` |
| Brakuje Twojego numeru PESEL. | brakuje numeru PESEL i danych, które go zastępują | druk, strony 1–3 | `identity-missing` |
| Puste pole: …. | puste pole, którego druk wymaga | druk | `field-missing` |
| Nie wybrano dziecka. | nie wybrano dziecka | druk, strona 2 | `child-missing` |
| Nie podano stopnia pokrewieństwa dziecka | nie podano pokrewieństwa | druk, strona 2 | `relationship-missing` |
| Kod pocztowy powinien mieć postać 00-000. | kod pocztowy ma zły format | postać 00-000 | `postcode` |
| Numer telefonu powinien mieć 9 cyfr | numer telefonu ma za mało lub za dużo cyfr | 9 cyfr w Polsce, do 15 za granicą | `phone` |
| Nie podano konta. | brak konta, więc przy wypłacie z ZUS przyjdzie przekaz | druk, strona 2 | `no-account` |
| Druk mieści tylko polski numer konta (26 cyfr). | konto zagraniczne nie mieści się na druku | 26 cyfr na druku | `foreign-account` |
| To rachunek do opłacania składek ZUS | podano konto do wpłaty składek ZUS zamiast własnego | budowa numeru konta | `zus-account` |
| Użyj liter łacińskich, tak jak w polskim dokumencie. | dane są zapisane cyrylicą | druk czyta polski urząd | `cyrillic` |
| Tekst nie mieści się na druku. | tekst nie mieści się w polu druku | rozmiar pola | `text-too-long` |
| Pole „…” zawiera znak, którego nie da się wydrukować. | znaku nie da się wydrukować czcionką druku | czcionka | `glyph-missing` |
| Jednego ze sprawdzeń nie udało się wykonać. | jedno ze sprawdzeń nie zadziałało | błąd w programie, zgłoś go | `internal` |
