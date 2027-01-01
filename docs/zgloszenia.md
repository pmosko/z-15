# Zgłoszenia błędów przez formularz Google

Link **Zgłoś błąd** na dole strony prowadzi do formularza Google. Nie wymaga konta, nic nie kosztuje, a każde zgłoszenie staje się zadaniem w Twoich Google Tasks, na liście „Z-15: zgłoszenia”, i przychodzi też e-mailem. W kopii repozytorium bez tej konfiguracji link prowadzi do zgłoszeń na GitHubie.

## Założenie (raz, około 5 minut)

1. Wejdź na [script.google.com](https://script.google.com) i kliknij **Nowy projekt**.
2. Usuń przykładowy kod i wklej całą zawartość [`scripts/zgloszenia.gs`](../scripts/zgloszenia.gs).
3. Po lewej, obok **Usługi**, kliknij **+**, wybierz **Tasks API** (pojawi się jako „Tasks”) i **Dodaj**.
4. Na górze wybierz funkcję `zalozFormularz` i kliknij **Uruchom**.
5. Google zapyta o zgodę na formularze, zadania, wyzwalacze, wysyłanie e-maili i odczyt Twojego adresu (tam idą powiadomienia). Zobaczysz ostrzeżenie, że aplikacja nie jest zweryfikowana, bo to Twój własny skrypt: **Zaawansowane → Przejdź do projektu**.
6. Przyjdzie e-mail „Z-15: powiadomienia działają”. W dzienniku na dole pojawi się link ze słowem `WERSJA`. Wpisz go w `src/ui/report.ts` jako `FORM` (we własnej kopii zmień też nazwę repozytorium linię niżej i `GITHUB` na początku skryptu) i wydaj nową wersję strony.
7. Otwórz link w oknie prywatnym. Jeśli prosi o logowanie, w formularzu kliknij **Opublikowano → Zarządzaj** i ustaw odpowiadających na **Każda osoba mająca link**. Wyślij próbne zgłoszenie i sprawdź listę zadań.

## Gdy skrypt się zmieni

Wklej nową zawartość `scripts/zgloszenia.gs` do tego samego projektu, zapisz i jeszcze raz uruchom `zalozFormularz`. Formularz i link zostają te same, zmienia się tylko opis. Google może poprosić o nową zgodę.

## Obsługa zgłoszenia

1. Przychodzi e-mail, a na liście czeka zadanie z tą samą treścią.
2. Drobiazg albo spam: odhacz zadanie.
3. Błąd do poprawienia: kliknij **Przenieś na GitHub**. Otworzy się wypełnione zgłoszenie. Przeczytaj je, bo będzie publiczne, usuń to, co prywatne, i wyślij. Kontaktu tam nie ma.
4. Jeśli ktoś podał e-mail, **Odpowiedz** otwiera wiadomość do niego.
5. Poprawka z dopiskiem `Fixes #numer` zamknie zgłoszenie przy scaleniu. Wtedy odhacz zadanie.

## Co się dzieje z treścią

- Zgłoszenie widzisz tylko Ty. Formularz nie zbiera adresów e-mail; kontakt jest nieobowiązkowy.
- Strona dopisuje do linku wersję, adres ekranu i język. Nic z wniosku.
- Ciągi 11 i 26 cyfr (PESEL, konto) skrypt zastępuje dopiskiem, zanim powstanie zadanie i e-mail. Nazwisk i adresów nie rozpozna.
- Po utworzeniu zadania skrypt usuwa odpowiedź z formularza. Gdy zadanie się nie uda, odpowiedź zostaje, a Google wyśle Ci e-mail o błędzie.
