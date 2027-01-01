# Z-15 w minutę

Dziecko chore, a kadry czekają na wniosek? Ta strona wypełnia druk ZUS **Z-15** (wniosek o zasiłek opiekuńczy) na dziecko albo inną chorą osobę z rodziny. Za pierwszym razem odpowiadasz na kilka pytań, potem podajesz już tylko dni.

**Polski** · [English](README.en.md) · [Українська](README.uk.md)

### [Otwórz stronę](https://pmosko.github.io/z-15/) · [Poradnik](https://pmosko.github.io/z-15/poradnik/)

![Pulpit: wybór osoby i dziecka, licznik dni i ostatnie wnioski](docs/obrazy/start.png)

## Możliwości

- **Pytanie po pytaniu.** Za pierwszym razem kreator prowadzi przez wniosek i pomija to, co Cię nie dotyczy. Potem wystarczą dni.
- **Edytowalny druk.** Widzisz wniosek tak, jak się wydrukuje. Kliknij dowolne pole, żeby je zmienić.
- **Nie tylko dzieci.** Wniosek na męża, żonę, rodziców, teściów, dziadków, rodzeństwo, wnuki i dorosłe dzieci.
- **Profile rodziców.** Każde z Was ma własne dane i pracodawcę, a dzieci i wykorzystane dni są wspólne. Dni z wniosku jednego rodzica same trafiają do limitu i na druk drugiego.
- **Licznik dni.** Pilnuje rocznego limitu rodziny i osobnego limitu na inne chore osoby, także gdy pracujesz u dwóch pracodawców.
- **Podpowiedzi.** Nazwa i NIP pracodawcy, ulica, kod pocztowy, nazwa banku, płeć i data z numeru PESEL.
- **Ostrzeżenia zamiast blokad.** Strona mówi, co może być nie tak i dlaczego, ale PDF zawsze powstaje.
- **Odpowiedzi pod ręką.** Wyszukiwarka pytań o zasiłek, z podstawą prawną.
- **Trzy języki.** Polski, angielski i ukraiński. Druk zostaje po polsku.
- **Offline i na telefonie.** Po pierwszym otwarciu działa bez internetu.

![Pytanie kreatora: czy ktoś w domu może się zająć dzieckiem](docs/obrazy/kreator.png)

![Druk z otwartym okienkiem edycji dziecka](docs/obrazy/druk.png)

## Gdzie są moje dane

W Twojej przeglądarce. Nie ma konta, serwera ani analityki. Na telefon albo do drugiego rodzica przeniesiesz je zaszyfrowanym plikiem, linkiem albo kodem QR.

Są dwa wyjątki i oba zależą od Ciebie: szukanie firmy (po kliknięciu „Szukaj”) i podpowiedzi adresów (domyślnie włączone, do wyłączenia w Ustawieniach) wysyłają wpisany tekst do publicznych rejestrów. Nic więcej nie wysyłamy.

## Czego nie robi

Nie wysyła wniosku do ZUS ani do pracodawcy i nie obsługuje dodatkowych 56 dni opieki nad noworodkiem. W takim przypadku potrzebny jest pusty druk ZUS. To nieoficjalne narzędzie, niezwiązane z ZUS, i nie jest poradą prawną. Sprawdź wniosek przed podpisaniem.

## Praca z kodem

TypeScript bez frameworka, Vite, pdf-lib. Potrzebny Node 22.

```
npm ci
npm run dev      # podgląd
npm run check    # typy, testy, strażnicy, budowanie, testy w przeglądarce
```

- Jak działa teraz: [scenariusze](docs/scenariusze.md) i [testy ręczne](docs/testy-reczne.md)
- Projekty z kolejnych etapów, z decyzjami z ich daty: [pierwsza wersja](docs/superpowers/specs/2026-12-30-z15-generator-design.md), [profile i języki](docs/superpowers/specs/2026-12-31-profile-jezyki-design.md), [inne osoby z rodziny](docs/superpowers/specs/2027-01-01-inni-bliscy-design.md), [kreator](docs/superpowers/specs/2027-01-01-kreator-design.md)
- [Hosting](docs/hosting.md)
- [Lista zmian](CHANGELOG.md)
- [Wiki](https://github.com/pmosko/z-15/wiki): jak liczymy dni, skąd ostrzeżenia, co z danymi, jak pomóc

**Tłumaczenia** są w `src/i18n/en.ts` i `src/i18n/uk.ts`. Kluczem jest polski tekst, a test wskaże brakujące. Poprawki od osób, dla których to język ojczysty, są mile widziane.

Raz w tygodniu automat sprawdza, czy ZUS nie zmienił druku, a Sejm ustaw, odświeża listę banków i pyta rejestry firm, czy odpowiadają jak dotąd.

**Licencja:** kod na [EUPL 1.2](LICENSE). Możesz go używać i zmieniać, także zarobkowo, ale zmienioną wersję, którą udostępniasz (również jako stronę), musisz opublikować na tej samej licencji.

Poza tą licencją są czcionki i druk. Czcionki Liberation Sans i Figtree: licencja OFL (`src/assets/OFL.txt`, `src/assets/figtree/OFL.txt`). Druk Z-15 pochodzi ze strony ZUS.
