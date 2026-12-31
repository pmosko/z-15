# Dane i prywatność

## Co gdzie jest

| Dane | Miejsce | Do kiedy |
|---|---|---|
| osoby, pracodawcy, historia wniosków | pamięć przeglądarki (`localStorage`) | aż je usuniesz albo wyczyści je przeglądarka |
| zaczęty wniosek | pamięć karty (`sessionStorage`) | do zamknięcia karty |
| gotowy PDF | Twoje pobrane pliki | strona go nie przechowuje |

Nie ma konta, serwera z danymi, ciasteczek ani statystyk. Dane w przeglądarce **nie są zaszyfrowane**. Na wspólnym komputerze użyj osobnego profilu przeglądarki albo usuń dane po pracy: Dane, Kopia i przenoszenie, „Usuń wszystko”.

## Co wychodzi z przeglądarki

| Kiedy | Dokąd | Co |
|---|---|---|
| wpisujesz swój adres | GUGiK (państwowy rejestr adresów) | miejscowość, ulica, numer domu |
| klikasz „Szukaj” przy pracodawcy | GLEIF, KRS, wykaz podatników VAT | wpisana nazwa lub NIP, a po wyborze firmy jej numer KRS |
| klikasz „Zgłoś błąd” | formularz Google | wersja strony, nazwa ekranu i język; resztę wpisujesz samodzielnie |
| otwierasz stronę | GitHub Pages | zwykłe zapytanie o pliki, bez danych z wniosku |

Podpowiedzi adresów wyłączysz w Ustawieniach. Każdy z tych serwerów widzi adres IP, jak przy każdej stronie. Twoje imię, nazwisko, PESEL, numer konta i dane dziecka nigdy nie wychodzą. Jeśli pracodawcą jest osoba i szukasz jej po nazwisku, rejestry dostaną to, co wpiszesz w wyszukiwarkę.

Pilnują tego trzy rzeczy: reguła wpisana w stronę (CSP), która dopuszcza tylko te cztery rejestry, testy podglądające ruch w sieci i otwarty kod.

## Plik, link i kod QR

Wszystkie trzy sposoby używają tego samego szyfrowania: AES-256-GCM z kluczem z hasła (PBKDF2-SHA-256, 600 tysięcy powtórzeń). Hasło ma co najmniej 12 znaków. Nie ma go w pliku, w linku ani w kodzie i nikt go nie odzyska.

Dane w linku znajdują się po znaku `#`. Przeglądarka nie wysyła tej części adresu do serwera, a strona od razu usuwa ją z paska adresu. Link może jednak zostać w komunikatorze, którym go wyślesz, dlatego hasło podaj inną drogą.

## Znane ograniczenie

Przeglądarka trzyma dane osobno dla każdego adresu, a wszystkie strony `pmosko.github.io` mają ten sam. Inna strona opublikowana z tego samego konta mogłaby więc je odczytać. Kto zakłada własną kopię, może użyć własnej domeny. Opis jest w [instrukcji hostingu](https://github.com/pmosko/z-15/blob/main/docs/hosting.md).
