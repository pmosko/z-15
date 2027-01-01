# Nowy wzór druku

Raz w tygodniu automat pobiera druk ze strony ZUS i porównuje go z tym w repozytorium. Gdy coś się różni, zakłada zgłoszenie w [Issues](https://github.com/pmosko/z-15/issues) z listą zmienionych pól. Do czasu poprawki strona wypełnia dotychczasowy druk.

## Co zrobić

1. Przeczytaj zgłoszenie i nowy druk. Sprawdź, czy zmienił się tylko wygląd, czy też pytania albo limity.
2. Zapisz nowy plik „do wypełnienia i wydruku” jako `src/assets/z15.pdf`.
3. Popraw położenie i nazwy pól w `src/pdf/pola-z15.json`. **Nie ufaj nazwom z druku:** na stronie 2 pole `Nazwisko` to stopień pokrewieństwa. Znaczenie pól opisuje [notatka o druku](https://github.com/pmosko/z-15/blob/main/docs/badania/druk.md).
4. Odczytaj na nowo ramki pól: `python3 scripts/kratki.py` (wymaga `pip install pdfplumber`).
5. Odśwież obrazy stron: `npm run form-pages` (wymaga `poppler-utils`).
6. Popraw zaznaczenia części druku w `src/ui/bands.ts`, jeśli coś się przesunęło.
7. W `public/szablon.json` wpisz nowy skrót `sha256`, numer druku i daty.
8. Gdy zmieniły się pytania, dopisz scenariusze do [katalogu](https://github.com/pmosko/z-15/blob/main/docs/scenariusze.md) i testy z ich numerami.
9. Uruchom `npm run check`, obejrzyj gotowy PDF i przejdź [testy ręczne](https://github.com/pmosko/z-15/blob/main/docs/testy-reczne.md).
10. Podbij wersję i dopisz wpis do [listy zmian](https://github.com/pmosko/z-15/blob/main/CHANGELOG.md). Strona opublikuje się sama po testach.

## Gdy zmienią się przepisy, a druk nie

Ten sam automat pyta co tydzień API Sejmu o nowelizacje i zakłada zgłoszenie, gdy pojawi się nowa, a potem 30 dni przed jej wejściem w życie. Przeczytaną zmianę dopisz do `scripts/laws.json`.

Limity są w jednym miejscu, `LIMITS` w `src/domain/ledger.ts`, a granice wieku w `AGE` w `src/domain/care.ts`. Korzystają z nich licznik, ostrzeżenia i odpowiedzi w pomocy. Testy wskażą strony wiki z limitami, które trzeba poprawić. Liczby wpisane w zdania (szukaj „14”, „30” i „60” w `src/ui`, `src/validators` i `src/i18n`) oraz opisy na stronie „Skąd ostrzeżenia” przejrzyj samodzielnie.
