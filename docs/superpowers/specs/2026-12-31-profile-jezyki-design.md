# Profile, kilku pracodawców, przenoszenie danych i języki – projekt

Dokończenie etapu 2, etap 3 i SEO. **[U]** decyzja użytkownika, **[A]** decyzja autora podjęta pod nieobecność użytkownika („kontynuuj dalsze prace […], scal nowe rzeczy, a ja potem sprawdzę”), do potwierdzenia.

## Profile

Po co: oboje rodzice składają wnioski, a limit dni jest wspólny. Dziś dni drugiego rodzica trzeba przepisywać.

| | Podejście | Dlaczego tak albo nie |
|---|---|---|
| A | osobne zestawy danych | proste, ale dzieci i dni trzeba wpisywać dwa razy |
| **B [A]** | jedna rodzina, dwie osoby, które zamieniają się rolami | dzieci, dni i wnioski są wspólne; wniosek Ewy sam liczy się u Adama jako dni drugiego rodzica |
| C | tylko import z urządzenia do urządzenia | zostaje jako uzupełnienie B |

- Oba zwyczaje działają: jedna przeglądarka z dwoma profilami albo dwa urządzenia i plik między nimi.
- Zapis: bieżąca osoba leży tam, gdzie dotąd. Pozostałe czekają w `profiles`. Przełączenie zamienia role: rodzic staje się wnioskodawcą, a dotychczasowy wnioskodawca drugim rodzicem.
- Dopóki ktoś nie doda profilu ani drugiego pracodawcy, zapis ma dawny kształt (wersja 1). Potem wersję 2, żeby starsza, otwarta jeszcze karta nie zgubiła nowych danych.
- Pokrewieństwo z dzieckiem, małżonek, konto, adres i pracodawcy należą do osoby. Imię, PESEL i orzeczenie dziecka są wspólne.

## Kilku pracodawców

- Lista w Danych, wybór w pierwszym kroku, gdy jest ich więcej niż jeden.
- Obecny drugi pracodawca to nie „zmiana pracodawcy” i te same dni liczą się raz.
- Po utworzeniu PDF: „Zrób taki sam wniosek” dla drugiego pracodawcy.

## Przenoszenie danych

Osoby rozpoznajemy po numerze PESEL, a gdy go nie ma, po imieniu, nazwisku i dacie urodzenia. Plik od drugiego rodzica dołącza się jako jego profil. Przed wczytaniem widać, co jest w pliku. Plik można upuścić na stronę, a w telefonie od razu wysłać.

## Języki [U]: polski, angielski, ukraiński

- Tłumaczony jest cały interfejs. Druk i PDF zostają po polsku, bo to urzędowy formularz, a obok pól są przetłumaczone nazwy.
- Język z ustawień przeglądarki; jeśli wśród nich jest polski, to polski **[A]**. Przełącznik w nagłówku i w ustawieniach.
- Kluczem jest polski tekst. Test pilnuje, żeby każdy miał oba tłumaczenia i te same wstawki.
- Imiona cyrylicą dostają ostrzeżenie: druk wypełnia się tak, jak w dokumencie, literami łacińskimi.

## SEO i README

Na końcu **[U]**: opis strony i odpowiedzi na częste pytania w samym HTML, wersje `/en/` i `/uk/`, mapa witryny, README ze zrzutami.
