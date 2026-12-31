# Skąd ostrzeżenia

Strona sprawdza wniosek, ale niczego nie blokuje: PDF zawsze da się pobrać, a decyzja należy do Ciebie. Kod w pierwszej kolumnie to nazwa reguły w `src/validators`. Przy ostrzeżeniach, które wymagają wyjaśnienia, na stronie jest przycisk „Dlaczego?”.

Numery artykułów bez nazwy odnoszą się do [ustawy zasiłkowej](https://api.sejm.gov.pl/eli/acts/DU/2026/854/text/U/D20260854Lj.pdf).

## Prawo do zasiłku i limit

| Kod | Kiedy się pojawia | Podstawa |
|---|---|---|
| `limit` | dni rodziny przekraczają roczny limit | art. 33 ustawy zasiłkowej |
| `no-basis` | zdrowe dziecko od 8 lat bez orzeczenia | art. 32 ust. 1 |
| `birthday` | w trakcie opieki dziecko kończy wiek, od którego zmieniają się zasady | art. 32 ust. 1, art. 112 Kodeksu cywilnego |
| `shared-household` | odpowiedź o wspólnym gospodarstwie nie pasuje do wieku lub danych dziecka | art. 32 ust. 2 |
| `household-risk` | domownik może zapewnić opiekę, więc zasiłek za te dni może nie przysługiwać | art. 34 |
| `household-under-2` | jak wyżej, ale dziecko jest chore i nie ma 2 lat, więc to nie szkodzi | art. 34 |
| `same-day-both` | oboje rodzice mają zasiłek za ten sam dzień na to samo dziecko | strona ZUS o zasiłku opiekuńczym |
| `parents-other-child` | drugi rodzic ma w tych dniach zasiłek na inne dziecko | brak jasnej reguły, dlatego tylko informacja |
| `claim-soon` | do końca 6 miesięcy na złożenie wniosku zostało mniej niż 30 dni | art. 67 ust. 1 |
| `claim-late` | 6 miesięcy już minęło | art. 67 ust. 1 |

## Okres i daty

| Kod | Kiedy się pojawia | Podstawa |
|---|---|---|
| `period-missing` | nie podano dni opieki | druk, strona 2 |
| `date-invalid` | data jest pusta albo niemożliwa | druk |
| `date-order` | koniec opieki jest przed początkiem | druk |
| `overlap` | część dni jest już w innym wniosku na to dziecko | dni liczą się raz |
| `adjacent` | okres zaczyna się zaraz po poprzednim, więc nowy wniosek może być zbędny | strona ZUS |
| `year-crossing` | okres przechodzi przez Nowy Rok | art. 33 ust. 1, limit na rok kalendarzowy |
| `sign-date` | data wniosku jest w przyszłości albo przed początkiem opieki | druk, strona 5 |

## Rodzina i pracodawca

| Kod | Kiedy się pojawia | Podstawa |
|---|---|---|
| `answer-missing` | brakuje odpowiedzi na pytanie z druku | druk, strony 2 i 3 |
| `household-days` | zaznaczono, że domownik może pomóc, ale nie podano dni | druk, strona 3 |
| `household-dates` | dni domownika wykraczają poza okres opieki | druk, strona 3 |
| `disability-changed` | odpowiedź o orzeczeniu jest inna niż w poprzednim wniosku | porównanie z historią |
| `parent-incomplete` | brakuje danych drugiego rodzica | druk, strona 3 |
| `parent-days` | drugi rodzic brał zasiłek, ale nie podano liczby dni | druk, strona 3 |
| `parent-mismatch` | odpowiedź o drugim rodzicu różni się od historii | porównanie z historią |
| `parent-pending` | drugi rodzic ma dni po dacie wniosku, które nie trafią na druk | druk pyta o zasiłek już otrzymany |
| `parent-orphan` | w historii są dni osoby, której nie ma już w danych | porównanie z historią |
| `spouse-unanswered` | nie wiadomo, czy jest małżonek | druk, strona 4 |
| `spouse-not-parent` | małżonek nie jest rodzicem dziecka, więc druk wymaga jego danych | druk, strona 4 |
| `other-relative` | zasiłek brał też inny członek rodziny | druk, strony 4 i 5 |
| `previous-payer-days` | był zasiłek u poprzedniego pracodawcy, ale nie podano dni | druk, strona 3 |
| `payer-january` | pracodawca jest inny niż w zeszłym roku | druk pyta tylko o bieżący rok |
| `days-limit` | liczba dni w wierszu przekracza jego limit | art. 33 |
| `days-range` | liczba dni jest ujemna, zerowa albo nie mieści się w dwóch cyfrach | pole na druku |

## Dane i numery

| Kod | Kiedy się pojawia | Podstawa |
|---|---|---|
| `checksum` | PESEL, NIP, REGON albo numer konta ma literówkę | cyfra kontrolna |
| `duplicate-pesel` | ten sam PESEL jest u dwóch osób na druku | numer jest niepowtarzalny |
| `sex-mismatch` | płeć z numeru PESEL nie pasuje do pokrewieństwa | budowa numeru PESEL |
| `age` | wiek nie pasuje do roli, np. rodzic jest dzieckiem | data urodzenia |
| `identity-missing` | brakuje numeru PESEL i danych, które go zastępują | druk, strony 1–3 |
| `field-missing` | puste pole, którego druk wymaga | druk |
| `child-missing` | nie wybrano dziecka | druk, strona 2 |
| `relationship-missing` | nie podano pokrewieństwa | druk, strona 2 |
| `postcode` | kod pocztowy ma zły format | postać 00-000 |
| `no-account` | brak konta, więc przy wypłacie z ZUS przyjdzie przekaz | druk, strona 2 |
| `foreign-account` | konto zagraniczne nie mieści się na druku | 26 cyfr na druku |
| `zus-account` | podano konto do wpłaty składek ZUS zamiast własnego | budowa numeru konta |
| `cyrillic` | dane są zapisane cyrylicą | druk czyta polski urząd |
| `text-too-long` | tekst nie mieści się w polu druku | rozmiar pola |
| `glyph-missing` | znaku nie da się wydrukować czcionką druku | czcionka |
| `internal` | jedno ze sprawdzeń nie zadziałało | błąd w programie, zgłoś go |
