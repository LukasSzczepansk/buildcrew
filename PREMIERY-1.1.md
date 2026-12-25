# BuildCrew 1.1 | Premiery

Paczka aktualizuje BuildCrew Studio 1.0 z poprzedniego ZIP-a. Nie jest pełną kopią projektu. Jeśli zaczynasz od buildcrewww.zip, najpierw nałóż patch 1.0 wraz z jego migracją. Wymagane są istniejące tabele aplikacji i połączenie z PostgreSQL.

## Instalacja w VS Code i PowerShellu

1. Zatrzymaj serwer przez Ctrl+C. Zrób kopię kodu i bazy. Jeśli rozwijałeś kod od 1.0, porównaj zmienione pliki przed ich podmianą.
2. Wypakuj zawartość ZIP bezpośrednio do folderu z package.json. Scal src, scripts i database, zastąp odpowiednie pliki. Zachowaj swoje .env i .env.local.
3. Najpierw przetestuj na kopii bazy. Sprawdź DATABASE_URL. Pierwszeństwo ma zmienna z terminala, następnie .env.local, potem .env. Patch nie dodaje zależności. Jeśli brakuje node_modules, uruchom npm ci.
4. Uruchom kolejno polecenia. Jeśli któryś krok zwróci błąd, sprawdź komunikat przed przejściem dalej.

```powershell
node .\scripts\launches-migrate.mjs
node .\scripts\launches-check.mjs
npm run typecheck
npm run dev
```

5. Otwórz http://localhost:3000/launches oraz http://localhost:3000/launches/mine. Po testach zatrzymaj dev i sprawdź npm run build. Przed przełączeniem produkcji uruchom migrację i kontrolę również dla właściwej bazy docelowej.

Migracja 20261219_launches.sql działa w transakcji i można ją powtórzyć. Dodaje tabelę launch_signals, kolumny oraz indeksy. Dla wcześniejszych zaakceptowanych produktów używa daty moderacji lub utworzenia. Nie trzeba uruchamiać db:push. Starych deklaracji dotyczących pakietów nie kasujemy. Aplikacja nie odczytuje ich ani nie zapisuje nowych. Stare odnośniki do pakietów wracają do Studia.

## Jak korzystać

- Publiczny katalog ma trzy widoki, wyszukiwarkę, 18 kategorii i filtry. Cena określa model produktu autora. BuildCrew nie pobiera opłat.
- Ranking dzienny, tygodniowy i miesięczny uwzględnia czas Europe/Warsaw oraz datę pierwszej publikacji. TOP 3 pojawia się na pierwszej stronie tygodnia i miesiąca, gdy przynajmniej trzy premiery mają głosy. Przy remisie decydują kolejno nowsza data publikacji i identyfikator.
- Trending zlicza z ostatnich siedmiu dni po 5 punktów za głos, 3 za unikalnego komentującego, 4 za zapisanie lub obserwowanie, 2 za kliknięcie i 0,1 za odwiedzającego. Suma jest dzielona przez (1 + wiek w dniach) do potęgi 0,7. Pomijane są działania autora.
- Obserwacje i zapisania są powiązane z kontem. Zatwierdzona aktualizacja generuje powiadomienie w aplikacji dla obserwujących. Statystyki odwiedzin i kliknięć liczą unikalne zalogowane konta ze zgodą analityczną od wersji 1.1. Brak licznika anonimowych odwiedzin. Sygnały nie mają automatycznego terminu wygaśnięcia.
- Sześć etapów kreatora. Szkic tekstowy zostaje w przeglądarce na bieżącym urządzeniu. Pliki dodaj ponownie po odświeżeniu. Logo jest osobne. Pierwszy z maksymalnie 8 zrzutów staje się okładką. Nowo dodany zestaw zastępuje poprzednią galerię przy akceptacji. Wysyłaj JPG, PNG lub WebP do 10 MB na plik źródłowy. Po kompresji obowiązuje limit 475 KB na obraz i około 3,4 MB na galerię. Film to odnośnik do YouTube.
- Nowa premiera czeka na decyzję w /admin. Edycja zatwierdzonego produktu tworzy osobny wpis do sprawdzenia. Autor widzi go w Moich premierach. Odrzucenie zmiany zachowuje wcześniejszy produkt. Akceptacja zastępuje jego treść i zachowuje oryginalny adres, głosy, dyskusję i datę publikacji.
- Kolejne etapy planu, w tym Coming Soon, changelog, roadmapy, automatyczne nagrody, eksport CSV i wykresy historyczne, pozostają poza patchem 1.1.

## Kontrola i cofnięcie

Sprawdź publikację na koncie autora, zatwierdzenie w panelu administratora i głosowanie z drugiego konta. Skrypt launches-check.mjs tylko odczytuje schemat i zbiorcze liczniki. W razie wycofania najpierw rozpatrz lub usuń oczekujące wersje zmian przez panel autora. Kod 1.0 nie rozpoznaje kopii do moderacji. Przywróć kopię kodu i w razie potrzeby stan testowej bazy sprzed wdrożenia. Nie nadpisuj nowszych danych produkcyjnych starszą kopią bez ich uzgodnienia.
