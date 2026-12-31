# Pomoc z wyszukiwaniem, FAQ i wiki: projekt

**[U]** decyzja użytkownika, **[A]** decyzja projektowa do zatwierdzenia.

## Po co

- Rodzic ma pytanie w trakcie wniosku („przedszkole zamknięte, a córka ma 9 lat”) i dostaje krótką odpowiedź bez wychodzenia ze strony.
- Ostrzeżenie mówi, co jest nie tak. Pomoc mówi, dlaczego i co z tym zrobić.
- Ktoś z zewnątrz rozumie z wiki, skąd biorą się wyniki, i umie pomóc w projekcie.

**Nie robimy:** czatu, porad prawnych, wyszukiwania przez internet, konta, statystyk tego, czego ludzie szukają.

## Podejścia

| | Pomysł | Ocena |
|---|---|---|
| **1 [A]** | Jedna baza pytań w repozytorium. Z niej powstaje wyszukiwarka w aplikacji i FAQ w poradniku | jedna treść, działa offline i w trzech językach, zgodność z regułami pilnują testy |
| 2 | FAQ w poradniku, scenariusze w aplikacji i osobna wiki, każde pisane oddzielnie | szybciej na start, ale odpowiedzi rozjadą się przy pierwszej zmianie przepisów |
| 3 | Wszystko w wiki, a aplikacja do niej odsyła | nie działa offline, wyprowadza ze strony w trakcie wniosku, GitHub nie jest dla rodziców |

FAQ i baza scenariuszy to więc **jedna rzecz** pokazana w dwóch miejscach. Wiki jest osobno, bo ma innego czytelnika.

## 1. Baza pytań

33 pozycje na start, w ośmiu tematach. Po polsku, angielsku i ukraińsku. Każda ma:

- pytanie słowami rodzica i odpowiedź do 60 słów, z wnioskiem w pierwszym zdaniu
- słowa, którymi ktoś może szukać („przedszkole”, „żłobek”, „zamknięte”, „L4”)
- numery scenariuszy z `docs/scenariusze.md`; źródło, np. „art. 33 ustawy zasiłkowej”; datę sprawdzenia
- kody ostrzeżeń, które wyjaśnia
- pewność: gdy scenariusz ma w katalogu ◐ albo ?, odpowiedź mówi wprost, że to przyjęte rozumienie, i radzi zapytać kadry

| Temat | Pytania |
|---|---|
| Kto i kiedy | chore dziecko do 14 lat · chore od 14 lat · zdrowe, a placówka zamknięta · zdrowe od 8 lat · dziecko z orzeczeniem · chora niania lub drugi rodzic w szpitalu · urodziny w trakcie opieki |
| Ile dni | limit rodziny · weekendy i święta · dwoje chorych dzieci naraz · przekroczony limit · przełom roku |
| Drugi rodzic i domownicy | ktoś w domu może się zająć dzieckiem · oboje rodzice biorą dni · rodzice nie mieszkają razem · nie znam drugiego rodzica · małżonek nie jest rodzicem dziecka · dni babci lub innej osoby |
| Praca | zmiana pracodawcy w tym roku · dwóch pracodawców naraz |
| Zwolnienie i załączniki | czy drukować e-ZLA · numer zwolnienia · co dołączyć |
| Daty | kiedy najpóźniej · wniosek przed końcem opieki · dziecko wyzdrowiało wcześniej |
| Podpis i oddanie | papier czy elektronicznie · komu oddać · poprawka po złożeniu |
| Ta strona | gdzie są dane · przeniesienie na telefon · kiedy trzeba pełnego druku ZUS · czy nadal jest Z-15A |

Limity i granice wieku odpowiedź bierze ze stałych aplikacji, a nie z przepisanego tekstu. Po zmianie prawa odpowiedź i licznik zmienią się razem.

## 2. Wyszukiwanie w „Jak to działa”

```
Jak to działa
┌──────────────────────────────────────────────┐
│ Czego szukasz?   [ przedszkole 9 lat       × ]│
└──────────────────────────────────────────────┘
 Kto i kiedy · Ile dni · Drugi rodzic · Praca · …

 ▸ Zdrowe dziecko ma 8 lat lub więcej
 ▾ Zamknęli przedszkole, a dziecko jest zdrowe
     Tak, zasiłek przysługuje, jeśli dziecko nie ma jeszcze 8 lat. …
     Podstawa: art. 32 ustawy zasiłkowej · sprawdzone 31.12.2026
```

- Szuka od razu przy pisaniu, w przeglądarce. **Wpisany tekst nigdzie nie wychodzi i nie trafia do adresu strony.**
- Znajduje mimo braku polskich znaków, innej końcówki słowa i literówki w dłuższym słowie.
- Bez wpisanego tekstu widać tematy, a pod nimi pytania. Tematy to nagłówki, nie filtry **[A]**.
- Brak wyniku: „Nie mam na to odpowiedzi. Zapytaj kadry albo ZUS” i link do strony ZUS. Bez zgadywania.
- Każde pytanie ma własny adres, np. `#/pomoc/zamkniete-przedszkole`, więc da się je wysłać.
- Obecne części „Jak to działa” zostają pod wyszukiwarką. Te, które powtarzają odpowiedź z bazy, znikają.

## 3. „Dlaczego?” przy ostrzeżeniu

Przy ostrzeżeniu, które ma odpowiedź w bazie, jest przycisk „Dlaczego?”. Otwiera okienko z odpowiedzią na miejscu, więc nikt nie wychodzi z wniosku. Ostrzeżenia oczywiste, np. „data końca przed początkiem”, przycisku nie dostają.

## 4. FAQ w poradniku

Strony `poradnik/`, `en/` i `uk/` biorą z tej samej bazy 10 pytań oznaczonych jako najczęstsze. Dziś są pisane osobno. Zostają zwykłym HTML, bo czytają je wyszukiwarki.

## 5. Wiki

Dla osób, które chcą zrozumieć albo rozwijać projekt. Po polsku, z krótką stroną po angielsku **[A]**. Sześć stron:

1. **Start**: co to jest, komu służy, gdzie co znaleźć
2. **Jak liczymy dni**: wiersze a, b, c, limity, przełom roku, przykłady
3. **Skąd ostrzeżenia**: lista z przyczyną i źródłem
4. **Dane i prywatność**: co zostaje, co i dokąd wychodzi, jak działa plik i link
5. **Nowy wzór druku**: co zrobić krok po kroku, gdy ZUS zmieni Z-15
6. **Jak pomóc**: uruchomienie, testy, tłumaczenia, zakaz prawdziwych danych

Źródło leży w `docs/wiki/` i przechodzi zwykłe testy. Po publikacji strony GitHub Actions kopiuje je do wiki. Zmiany wpisane ręcznie w wiki zostaną nadpisane, a każda strona o tym mówi. **Raz trzeba zrobić coś ręcznie:** pierwszą stronę wiki zakłada się przyciskiem na GitHubie i robi to właściciel repozytorium.

## Co pilnuje jakości

- każda pozycja ma komplet trzech języków, istniejące scenariusze i źródło; każdy kod ostrzeżenia prowadzi do istniejącej pozycji
- 40 zapytań takich, jakie wpisałby rodzic, z oczekiwaną odpowiedzią na pierwszym miejscu lub w pierwszej trójce
- strony poradnika i wiki są zgodne ze źródłem, inaczej CI nie przejdzie
- treść po polsku sprawdza przed publikacją osobny recenzent z tekstem ustawy; ukraińskiej nadal nie czytał native speaker

## Kolejność

Trzy części, każdą można opublikować osobno: **A** baza i wyszukiwanie, **B** „Dlaczego?” i poradnik, **C** wiki.

## Poza tym projektem

Zostają sprawdzenia, których nie zrobię sam: skan kodu QR telefonem, PDF w Adobe Readerze i na wydruku, podpis w mObywatelu, czytnik ekranu, ukraiński u native speakera, zgłoszenie strony w Google Search Console. Lista jest w `docs/testy-reczne.md`.
