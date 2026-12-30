# Z-15 w minutę

Strona, która wypełnia druk ZUS Z-15 (wniosek o zasiłek opiekuńczy) na dziecko z zapamiętanych danych. Wybierasz dziecko i dni, sprawdzasz druk na ekranie, pobierasz PDF.

**Strona: <https://pmosko.github.io/z-15/>**

- **Prywatnie:** dane zostają w przeglądarce. Nie ma analityki ani konta. Wyjątek: szukanie firmy (po kliknięciu) i podpowiedzi adresów (po włączeniu) pytają publiczne rejestry, wysyłając tylko wpisany tekst.
- **Klikany druk:** widzisz gotowy wniosek i zmieniasz każde pole wprost na nim.
- **Licznik dni:** pilnuje rocznego limitu rodziny i podpowiada, czy drugi rodzic brał zasiłek w tym roku.
- **Ostrzeżenia zamiast blokad:** podpowiada, co może być nie tak, ale PDF zawsze powstaje.
- **Przenoszenie:** zaszyfrowany plik na telefon lub drugi komputer.

Nieoficjalne narzędzie, niezwiązane z ZUS. Nie jest poradą prawną: sprawdź wniosek przed podpisaniem.

**Czego jeszcze nie umie:** opieka nad kimś innym niż dziecko.

## Praca z kodem

```
npm ci
npm run dev      # podgląd
npm run check    # typy, testy, strażnicy, budowanie, testy w przeglądarce
```

Opis: [projekt](docs/superpowers/specs/2026-12-30-z15-generator-design.md) · [scenariusze](docs/scenariusze.md) · [hosting](docs/hosting.md) · [testy ręczne](docs/testy-reczne.md)

Czcionki Liberation Sans i Figtree: licencja OFL (`src/assets/OFL.txt`, `src/assets/figtree/OFL.txt`). Druk Z-15 pochodzi ze strony ZUS.
