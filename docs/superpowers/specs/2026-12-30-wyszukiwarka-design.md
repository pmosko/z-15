# Szukanie pracodawcy i adresu – projekt

Pierwsza część etapu 2. **[U]** decyzja użytkownika, **[P]** propozycja autora. Wygląd i grupy pól jak w `2026-12-30-nowy-wyglad-design.md`.

## Po co

Nazwę firmy i adres trzeba dziś przepisywać ręcznie. Użytkownik wpisywał je i oczekiwał podpowiedzi.

**Granice:** wpisanie ręczne działa zawsze, także bez internetu i gdy rejestr milczy. Wynik niczego nie nadpisuje bez wyboru z listy. Bez profili i kilku pracodawców: to osobny projekt.

## Podejścia

| | Kiedy wychodzi zapytanie | Dlaczego tak albo nie |
|---|---|---|
| A | po kliknięciu | najostrożniej, ale niewygodnie przy ulicy |
| B | w trakcie pisania, od razu | fragment adresu wychodzi, zanim ktoś się zorientuje |
| **C [U]** | w trakcie pisania, po jednorazowym włączeniu | wygodnie i za zgodą |

Z wariantu B bierzemy rzadkie wysyłanie **[U]**: zapytanie idzie dopiero po przerwie w pisaniu. Pracodawca: przycisk „Szukaj”.

## Adres

```
Adres i telefon
 [ ] Podpowiadaj adresy     Wpisana miejscowość, ulica i numer trafią
                            do państwowego rejestru adresów (GUGiK).
 Miejscowość [Tychy      ]  Ulica [edu            ]
                                  ┌ Edukacji, Tychy ┐
 Numer domu  [7] Lokal [ ]        └─────────────────┘
 Kod pocztowy [43-100]  ← z rejestru
```

- Przełącznik jest domyślnie wyłączony. Wybór zapisuje się pod `z15.podpowiedzi`, poza plikiem eksportu; „Usuń wszystko” go kasuje. Wyłączenie działa od razu i przerywa trwające zapytanie.
- **Kolejność pól [P]:** miejscowość idzie przed ulicą, bo rejestr szuka ulicy w miejscowości. Druk zostaje bez zmian.
- **Miejscowość:** rejestr zna tylko pełne nazwy, więc sprawdza ją po wyjściu z pola. Przy kilku o tej samej nazwie pokazuje wybór z gminą i województwem. Wybór ogranicza dalsze szukanie.
- **Ulica:** od 3 liter, 600 ms po ostatnim klawiszu, najwyżej 8 podpowiedzi. Nowe zapytanie przerywa poprzednie, a to samo pytanie w jednej wizycie nie idzie drugi raz.
- **Kod pocztowy:** po podaniu numeru domu wpisuje się sam, gdy pole jest puste. Gdy jest w nim coś innego, pojawia się propozycja „W rejestrze: 43-100 · Wstaw”. Miejscowość bez ulic: wystarczy numer.
- **Nie wysyłamy** numeru lokalu, telefonu ani niczego spoza tych trzech pól. Przy państwie innym niż Polska podpowiedzi się nie pokazują.

## Pracodawca

- Pole „Znajdź pracodawcę” z podpowiedzią „Nazwa albo NIP” i przyciskiem „Szukaj”, nad ręcznymi polami. Pod nim: „Wpisany tekst trafi do publicznych rejestrów firm”.
- **Dziesięć cyfr z poprawną sumą kontrolną:** wykaz podatników VAT. Wynik daje nazwę i NIP.
- **Tekst:** GLEIF, najwyżej 10 firm z miejscowością. Po wyborze KRS daje NIP. Gdy firmy nie ma w KRS albo KRS nie odpowiada, wpisuje się sama nazwa i widać prośbę o NIP.
- Nic nie znaleziono: „Wpisz całe słowa z nazwy albo NIP z paska wypłaty”.
- Przy poprawianiu wniosku wynik zmienia tylko ten wniosek, jak dziś.

## Prywatność i bezpieczeństwo

- Polityka strony (`connect-src`) dostaje dokładnie cztery adresy: `services.gugik.gov.pl`, `api.gleif.org`, `api-krs.ms.gov.pl`, `wykazpodatnikowvat.mf.gov.pl`.
- Zapytania idą bez ciasteczek i bez adresu strony. Rejestr widzi wpisany tekst i adres IP.
- Odpowiedź z rejestru jest zwykłym tekstem: przycinamy ją, nigdy nie wstawiamy jako HTML, a NIP i kod sprawdzamy przed wpisaniem.
- Opisy „Nic nie wysyłamy” na starcie, w stopce, w „Jak to działa” i w README zmieniają się na: „Dane zostają w tej przeglądarce. Wyjątek: szukanie firmy i podpowiedzi adresów, jeśli ich użyjesz”.

## Gdy coś nie działa

Limit czasu 8 s. Brak internetu, błąd, przekroczony limit (wykaz VAT: 100 pytań na dobę) albo dziwna odpowiedź dają jeden spokojny komunikat przy polu i nie ruszają tego, co wpisano.

## Dostępność

Lista podpowiedzi działa strzałkami, Enterem i Esc, a czytnik ekranu słyszy ich liczbę. Na telefonie pozycje mają co najmniej 44 px.

## Testy

Rejestry są podstawione, testy nigdy ich nie pytają.

1. Bez zgody i bez „Szukaj” cała ścieżka nie wysyła niczego na zewnątrz (dzisiejszy H-11).
2. Po włączeniu: do GUGiK idą tylko miejscowość, ulica i numer; jedno zapytanie po szybkim wpisaniu słowa; spóźniona odpowiedź nie zmienia nowszego tekstu.
3. Kod pocztowy nie nadpisuje wpisanego.
4. Firma po nazwie i po NIP; brak w KRS; przy „Popraw” dane zostają nietknięte.
5. Błąd, limit czasu, zły JSON, odpowiedź z kodem HTML.
6. Klawiatura i telefon.
7. Osobny skrypt pyta prawdziwe rejestry o znane przykłady; dołącza do cotygodniowego zadania i zakłada zgłoszenie, gdy odpowiedź zmieni kształt **[P]**.

## Zostawione wykonawcy

Nazwy plików, drobne teksty, wygląd listy.
