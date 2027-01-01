# Hosting krok po kroku

Strona to zwykłe pliki statyczne. Domyślnie stoi na GitHub Pages i nic nie kosztuje.

## 1. Własna kopia na GitHub Pages (0 zł)

1. Wejdź na stronę repozytorium i kliknij **Fork** (albo wyślij kod do własnego **publicznego** repozytorium).
2. **Settings → Pages → Build and deployment → Source:** wybierz **GitHub Actions**.
3. W zakładce **Actions** włącz przepływy, jeśli GitHub o to zapyta. W forku włącz osobno **Sprawdzenie druku ZUS, ustaw, listy banków i rejestrów**.
4. **Settings → General → Features:** zaznacz **Issues**. Forki mają je zwykle wyłączone, a tam trafia alarm o zmianie druku.
5. **Actions → Testy i publikacja → Run workflow**, gałąź `main`. Trwa kilka minut.
6. Strona jest pod `https://<konto>.github.io/<repozytorium>/`.
7. Własna domena (opcjonalnie): **Settings → Pages → Custom domain** i rekord CNAME na `<konto>.github.io`.

## Wydania

Strona zmienia się tylko z nowym numerem wersji:

1. Podbij `version` w `package.json`: `npm version minor --no-git-tag-version` (nowa funkcja) albo `patch` (same poprawki).
2. Dopisz na górze `CHANGELOG.md` wpis z tym numerem i datą, językiem użytkownika strony.
3. Scal do `main`. Po testach GitHub publikuje stronę, zakłada tag i wydanie z opisem z `CHANGELOG.md`.

Zmiana bez nowego numeru przechodzi testy, ale strony nie rusza. Numer bez wpisu zatrzymuje testy. Numer, który ma już tag, nie publikuje się drugi raz, także w kopii repozytorium: wtedy podbij wersję. Automaty z punktu 2 same podbijają ostatnią cyfrę i dopisują wpis.

**Prywatność na wspólnym adresie:** przeglądarka trzyma dane osobno dla każdego adresu, a wszystkie strony `<konto>.github.io` mają ten sam. Inny projekt opublikowany z tego samego konta mógłby więc odczytać dane z Z-15. Jeśli publikujesz tam cudzy lub niepewny kod, użyj własnej domeny.

**Zanim wyślesz kod:** `npm run guards` sprawdza, czy w repozytorium nie ma numeru PESEL ani konta. Swoje dane trzymaj wyłącznie w katalogu `prywatne/`, którego git nie widzi.

### Zgłoszenia błędów

Link **Zgłoś błąd** prowadzi do formularza Google autora, a w kopii repozytorium do jej zgłoszeń na GitHubie. Własny formularz, który zakłada zadania: [zgloszenia.md](zgloszenia.md).

### Wiki

Strony wiki powstają z `docs/wiki` przy każdej zmianie w `main`. Raz trzeba założyć pierwszą stronę ręcznie: zakładka **Wiki → Create the first page**, zapisz cokolwiek, a potem **Actions → Testy i publikacja → Run workflow**.

## 2. Pilnowanie druku ZUS

Przepływ **Sprawdzenie druku ZUS, ustaw, listy banków i rejestrów** działa w każdy poniedziałek rano. Sprawdzono 30.12.2026: ZUS pozwala pobierać druk z serwerów GitHuba.

- **Bez zmian:** raz w miesiącu zapisuje datę sprawdzenia. Widać ją na dole strony. Ten commit chroni też harmonogram, bo GitHub wyłącza go w publicznych repozytoriach po 60 dniach bez aktywności.
- **Druk zmieniony albo niedostępny:** zakłada zgłoszenie w zakładce **Issues** z listą różnic. GitHub wysyła o tym mail, jeśli obserwujesz repozytorium (**Watch → All activity**).

### Lista banków

To samo zadanie pobiera z NBP wykaz numerów rozliczeniowych, z którego strona odczytuje nazwę banku po numerze konta.

- **Zmiana w wykazie:** aktualizuje `src/domain/banks.json`, dopisuje wpis do listy zmian i wydaje nową wersję, ale dopiero po przejściu testów.
- **Coś się nie zgadza** (urwany plik, brak znanych banków, zmiana ponad 10% numerów): niczego nie podmienia i zakłada zgłoszenie w **Issues**.
- Ręcznie: `node scripts/check-banks.mjs`.

### Rejestry firm i adresów

To samo zadanie pyta GUGiK, GLEIF, KRS i wykaz VAT o znane przykłady. Gdy któryś odpowiada inaczej albo przestaje wpuszczać zapytania ze stron, zakłada zgłoszenie. GUGiK nie odpowiada serwerom GitHuba, więc jego trzeba sprawdzić samemu, z komputera w Polsce: `node scripts/check-registers.mjs`.

### Zmiany w ustawach

To samo zadanie pyta API Sejmu o ustawę zasiłkową, rozporządzenie o dokumentach i Kodeks cywilny. Listę aktów i notatki o przeczytanych zmianach trzyma `scripts/laws.json`.

- **Nowa nowelizacja, tekst jednolity, rozporządzenie albo wyrok TK:** zakłada zgłoszenie z datą, linkiem i listą odpowiedzi, które powołują się na ten akt.
- **30 dni przed wejściem w życie:** zakłada drugie zgłoszenie, z notatką z `laws.json`.
- Limitów ani tekstów sam nie zmienia. Zmian w praktyce ZUS nie widzi.
- Ręcznie: `node scripts/check-laws.mjs`.

### Gdy ZUS zmieni druk

1. Pobierz nowy plik „do wypełnienia i wydruku” ze strony ZUS i zapisz go jako `src/assets/z15.pdf`.
2. Jeśli zgłoszenie wymienia zmienione pola, popraw `src/pdf/pola-z15.json` (nazwa, położenie). Nie ufaj nazwom pól: na stronie 2 `Nazwisko` to stopień pokrewieństwa.
3. Odczytaj na nowo ramki pól: `python3 scripts/kratki.py` (wymaga `pip install pdfplumber`).
4. Odśwież obrazy stron do podglądu: `npm run form-pages` (wymaga `poppler-utils`). Jeśli coś się przesunęło, popraw zaznaczenia części w `src/ui/bands.ts`.
5. W `public/szablon.json` wpisz nowy `sha256`, numer druku oraz `approvedAt` i `lastCheckedAt`.
6. `npm run check`, potem obejrzyj wygenerowany PDF i przejdź `docs/testy-reczne.md`.

## 3. Plan awaryjny: n8n

Potrzebny tylko wtedy, gdy ZUS zacznie blokować GitHuba. n8n pobiera wyłącznie publiczny druk, żadnych danych z wniosków.

1. W n8n: **Workflows → Import from File** i wybierz `n8n/z15-druk.json`.
2. W węźle **Szablon** wpisz adres swojej strony z końcówką `/szablon.json`.
3. W węźle **Powiadomienie** wybierz swoje dane SMTP oraz adres nadawcy i odbiorcy.
4. Kliknij **Execute workflow**. Przy zgodnym druku mail nie przychodzi.
5. Test alarmu: w węźle **Porównanie** zmień na chwilę `sha !== wzor.sha256` na `true`, uruchom, sprawdź mail i cofnij zmianę.
6. Włącz przepływ przełącznikiem **Active** i wyłącz harmonogram na GitHubie (**Actions → Sprawdzenie druku ZUS → Disable workflow**).

7. Żeby dostać mail także przy nieudanym pobraniu, ustaw w **Workflow settings → Error workflow** swój przepływ powiadamiający o błędach.

Wymaga n8n z dostępem do modułu `crypto` w węźle Code: zmienna `NODE_FUNCTION_ALLOW_BUILTIN=crypto`.

## 4. Własny serwer, np. mikr.us

1. Na komputerze: `npm ci && npm run build`. Gotowa strona jest w katalogu `dist`.
2. Wyślij ją: `rsync -a --delete dist/ uzytkownik@serwer:/var/www/z15/`.
3. nginx:

   ```nginx
   server {
     listen 80;
     server_name z15.example.pl;
     root /var/www/z15;
     location / { try_files $uri $uri/ =404; }
     location = /sw.js { add_header Cache-Control "no-cache"; }
   }
   ```

4. Włącz HTTPS (np. `certbot --nginx` albo subdomena mikr.us z HTTPS). Bez HTTPS przeglądarka nie pozwoli szyfrować eksportu ani działać offline.
