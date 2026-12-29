# BuildCrew Studio 1.0

Patch do przesłanego buildcrewww.zip. Zawiera zmienione i nowe pliki. Zachowaj swoje .env i .env.local. Nie ma nowych zależności w package.json.

## Windows / VS Code

1. Zatrzymaj serwer (Ctrl+C). Zrób kopię kodu i bazy. W pierwszej kolejności użyj bazy testowej ze schematem dotychczasowej aplikacji.
2. Wypakuj zawartość ZIP do katalogu z package.json. Scal src, database i scripts. Zastąp pliki o tych samych nazwach. Jeśli masz późniejsze zmiany, porównaj je przed nadpisaniem.
3. Sprawdź DATABASE_URL. Zmienna ustawiona w terminalu ma pierwszeństwo, potem .env.local i .env. Migracja zapisuje dane strukturalne we wskazanej bazie. Wymaga istniejących tabel BuildCrew.
4. W terminalu PowerShell w katalogu projektu uruchom kolejno poniższe polecenia. Po błędzie przerwij i sprawdź komunikat. Pierwszą komendę możesz pominąć, jeśli masz już zainstalowane zależności z tej samej wersji.

```powershell
npm ci
node .\scripts\studio-migrate.mjs
npm run typecheck
node --import tsx .\scripts\studio-test.ts
npm run dev
```

5. Otwórz http://localhost:3000/studio po zalogowaniu i onboardingu. Na telefonie wybierz Więcej, potem Studio i zapisane. Przed wdrożeniem produkcyjnym wykonaj migrację także na docelowej bazie i uruchom npm run build.

## Dane i wycofanie

Migracja database/migrations/20261219_studio.sql działa transakcyjnie, można ją powtórzyć. Nie kasuje projektów i nie uzupełnia stawek starych ogłoszeń. Dodaje dwie tabele, kolumny oraz indeksy. Nie wymaga db:push. Przy wycofaniu przywróć kod z kopii. Dodatkowe kolumny i tabele można zostawić, aby zachować nowe dane. Nie usuwaj kolumn współpracy używanych przez wcześniejsze migracje.

## Co sprawdzić

- Strona startowa i publiczne wyszukiwanie projektów. Udostępniona rola prowadzi przez next do konkretnego formularza.
- Ludzie. Filtry SQL, 24 osoby na stronę, dopasowanie dokładne w obrębie strony po wstępnym sortowaniu SQL. Publiczna sekcja nie ładuje całego katalogu. Historia pięciu wyszukiwań i zestaw filtrów są lokalne dla urządzenia i ścieżki.
- Kreator. Osiem szybkich wyborów typu i technologii, warunki współpracy, wymóg kwoty przy PAID i JOB. Istniejący kreator nadal ma pięć etapów i lokalny szkic.
- Dopasowanie projektu. Wagi 25/20/15/15/10/5/5/5 dla roli, kompetencji, czasu, celu, doświadczenia, zainteresowań, języka i aktywności. Brak danych może obniżyć wynik. Dopasowanie osób używa odrębnego algorytmu.
- Rekrutacja. Właściciel widzi trzy robocze etapy i notatki. Decyzje pozostają w kartach poniżej. Kandydat widzi własne zgłoszenia w Studio. Po przyjęciu inne oczekujące zgłoszenia tej osoby do tego projektu są zamykane jako odrzucone.
- Licznik potwierdzenia rekrutacji startuje przy migracji dla dotychczasowych projektów. Po 7 dniach widać przypomnienie w aplikacji, po 14 spada priorytet, po 21 pojawia się ostrzeżenie, po 30 ogłoszenie wypada z wyszukiwania i nie przyjmuje nowych zgłoszeń, po 60 pojawia się etykieta archiwum. Potwierdzenie w Moich projektach lub na stronie projektu przywraca widoczność. Stan wyliczany z daty, bez usuwania danych i zmiany statusu samego projektu.
- Studio. Zapisane pozycje, historia aplikacji, odkrywanie osób, wzajemne zainteresowanie, dobór ekipy według słów kluczowych, Weekend Build, wymiana umiejętności, ogłoszenia i Feedback Hub. Jedno aktywne ogłoszenie na konto w każdej kategorii. Odpowiedź w Feedback Hub widzą jej autor i adresat. Usunięcie prośby usuwa też odpowiedzi.
- Oceny 1-5 w sześciu kategoriach. Jedna ocena na osobę i projekt między właścicielem i potwierdzonym współpracownikiem. Wyniki po obu ocenach lub 14 dniach. Dotychczasowe rekomendacje działają osobno.
- Portfolio do druku lub zapisu PDF z przeglądarki. Ranking premier miesiąca. Statystyki odwiedzających obejmują zalogowane konta ze zgodą analityczną, ostatnie 30 dni. Studio zapisuje datę ostatniej wizyty, bez automatycznego usuwania starszych rekordów.
- Pakiety to test zainteresowania. Administrator widzi liczbę deklaracji. Nie ma pobierania pieniędzy, odblokowywania Pro, promowania ofert ani obsługi płatności.

## Pozostałe prace z planu 1.0-2.0

To pierwsza paczka. Nie wdraża całej roadmapy. Do kolejnych wersji pozostają pełne konta Business, płatne plany i realizacja promocji, przeciąganie kandydatów i kalendarz rozmów, pełna personalizacja profilu i ukrywanie aktywności, dodatkowe odznaki i wskaźniki odpowiedzi, powiadomienia o dostępności, wyzwania połączone ze sprintami, ankiety, punkty za feedback, zaawansowane statystyki premier, Project Rescue, Wrapped, Mentor Mode i część pozostałych pomysłów. Generator składu jest regułowy. Brak testu na produkcyjnym Neon, testu wysyłki maili i testu obciążenia. Przed publicznym uruchomieniem sprawdź zasady moderacji oraz opis przechowywania danych i analityki w swojej polityce prywatności.
