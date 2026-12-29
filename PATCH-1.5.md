# BuildCrew 1.5 • Pojedynki premier

Aktualizacja wymaga wersji 1.4 i jej migracji. Zatrzymaj aplikację, wykonaj kopię kodu i bazy. Rozpakuj ZIP obok package.json i scal katalogi, nadpisując wskazane pliki. Jeśli masz własne zmiany w next.config.ts, zachowaj je przy scalaniu reguł redirects.

Sprawdź DATABASE_URL (terminal, .env.local, .env, w tej kolejności). Uruchom najpierw na kopii bazy. Po każdym poleceniu sprawdź wynik.

```powershell
node .\scripts\modules-15.mjs
npm run typecheck
npm run dev
```

Skrypt wymaga praw do modyfikacji bc_duels oraz tworzenia widoków i indeksów. Dodaje trzy kolumny, indeks unikalny i dwa widoki SQL. Nie usuwa dotychczasowych danych. Przed wdrożeniem produkcyjnym zatrzymaj serwer deweloperski, sprawdź npm run build i uruchom migrację na docelowej bazie przed zmianą wersji aplikacji.

## Battles

1. Wejdź na stronę opublikowanej premiery i wybierz „Porównaj w Battles” lub przejdź do /battles.
2. Wybierz dwie premiery różnych autorów. Potrzebujesz co najmniej dwóch zatwierdzonych, już opublikowanych premier. Zapowiedzi, wersje robocze i zawieszone konta nie uczestniczą. Dwie premiery tego samego powiązanego projektu nie mogą ze sobą rywalizować.
3. „Otwórz pojedynek” rozpoczyna 24 godziny głosowania. Każdy zweryfikowany użytkownik z ukończonym profilem może zestawić publiczne premiery bez zapraszania autorów. Ta sama para, także w odwrotnej kolejności, otwiera istniejący pojedynek. Nie ma rewanżów.
4. Autorzy nie głosują w swoim pojedynku. Pozostali mają po jednym głosie. Głosy z Battles nie zmieniają wyników Premier. Po głosie lub zakończeniu dostępne są wyniki i komentarze. Ranking liczy wygrane premier przy co najmniej trzech głosach.
5. Nazwy, opisy i okładki są pobierane z bieżących premier. Wycofanie z publikacji ukrywa powiązany pojedynek. Trwałe usunięcie premiery usuwa też powiązane pojedynki i głosy przez klucze obce.

Poprzednie pojedynki graficzne pozostają w bazie poza nową listą i rankingiem. Nie ma już formularza przesyłania osobnych grafik. Powrót do kodu 1.4 najlepiej wykonać z kopią bazy sprzed migracji.

## Nawigacja

Z menu zniknęły Hackathony, Pomysły, Oferty i skróty do dopasowań oraz doboru zespołu. Na stronie startowej Battles i Bounties zastąpiły Sprint oraz Hackathony. Stare publiczne adresy hackathonów i sprintu przekierowują do projektów, a /jobs do Bounties, gdy moduł jest włączony. Zachowane są dane, kod archiwalnych funkcji i bezpośrednie adresy administracyjne.
