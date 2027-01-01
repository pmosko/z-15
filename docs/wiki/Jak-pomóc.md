# Jak pomóc

## Bez programowania

- **Zgłoś błąd** linkiem na dole strony (formularz bez zakładania konta, czyta go tylko autor) albo w [Issues](https://github.com/pmosko/z-15/issues): co klikasz, co widzisz, co powinno być. Podaj wersję ze stopki strony.
- **Popraw tłumaczenie.** Ukraińskiego nie sprawdzał jeszcze nikt, dla kogo to język ojczysty. Teksty są w `src/i18n/uk.ts` i `src/help/uk.ts`, angielskie obok.
- **Napisz, czego brakuje w pomocy**, najlepiej z odpowiedzią kadr albo ZUS.

**Nigdy nie wklejaj prawdziwych danych.** Zgłoszenia w Issues są publiczne. Na zrzutach ekranu zasłoń nazwiska, PESEL, adres i konto.

## Z programowaniem

Potrzebny jest Node 22. To TypeScript bez frameworka, Vite i pdf-lib.

```
npm ci
npm run dev      # podgląd
npm test         # testy reguł i tekstów
npm run check    # wszystko, razem z testami w przeglądarce
```

| Katalog | Co w nim jest |
|---|---|
| `src/domain` | reguły liczenia, bez ekranu |
| `src/validators` | ostrzeżenia |
| `src/pdf` | wypełnianie druku |
| `src/ui` | ekrany |
| `src/help` | pytania i odpowiedzi oraz wyszukiwanie |
| `src/store` | zapis w przeglądarce, kopia, szyfrowanie |
| `src/lookup` | pytania do publicznych rejestrów |
| `src/i18n` | tłumaczenia; kluczem jest polski tekst |
| `scripts` | automaty, strażnicy i generator poradnika |
| `tests` | testy jednostkowe i w przeglądarce |

## Licencja

Kod jest na [EUPL 1.2](https://github.com/pmosko/z-15/blob/main/LICENSE). Poprawki przyjmujemy na tej samej licencji. Czcionki (OFL) i druk ZUS są poza nią.

## Zasady

1. Zmiana zachowania zaczyna się od testu. Nowa sytuacja dostaje numer w [katalogu scenariuszy](https://github.com/pmosko/z-15/blob/main/docs/scenariusze.md).
2. Ostrzeżenia nigdy nie blokują pobrania PDF.
3. Nic nowego nie wychodzi z przeglądarki.
4. W testach są tylko zmyślone osoby. Sprawdza to `npm run guards`.
5. Po zmianie w `src/help` uruchom `npm run guides`, żeby poradnik miał te same odpowiedzi.
6. Zmiana widoczna na stronie dostaje nowy numer wersji i wpis w [liście zmian](https://github.com/pmosko/z-15/blob/main/CHANGELOG.md).
