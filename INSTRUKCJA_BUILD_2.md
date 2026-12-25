# Buildcreww 2.0

Patch do przesłanego archiwum buildcrew-main (1).zip. Zawiera zmienione i nowe pliki, migrację oraz testy. Zachowuje dotychczasowe logowanie, bazę PostgreSQL, powiadomienia i system wiadomości. Nie dodaje operatora płatności.

## Instalacja na istniejącym projekcie

1. Zapisz bieżącą wersję w Git i wykonaj kopię bazy lub użyj testowej gałęzi Neon. Jeśli po przesłaniu archiwum edytowałeś te same pliki, porównaj je przed nadpisaniem.
2. Rozpakuj zawartość ZIP w katalogu z package.json. Połącz katalogi src i scripts, zastępując tylko pliki z paczki. Pozostaw pozostałe pliki projektu i .env.local.
3. W edytorze SQL bazy używanej przez aplikację wykonaj cały BUILD_2.sql przed uruchomieniem nowego kodu. Migracja jest transakcyjna i można ją powtórzyć. Dodaje trzy kolumny oraz tabele crew_actions, crew_duels i crew_covers. Nie usuwa istniejących danych. Nie uruchamiaj seedów na produkcji.
4. W katalogu z package.json uruchom poniższe polecenia. Jeśli masz już zainstalowane zależności z przesłanego projektu, możesz pominąć npm ci. Użyj Node 22 lub 24 oraz istniejącej konfiguracji DATABASE_URL.

```powershell
npm ci
npm run typecheck
node --import tsx --test scripts/crew-v2.test.mjs
npm run build -- --webpack
npm run dev
```

5. Otwórz http://localhost:3000/dashboard po zalogowaniu. Przed wysłaniem kodu na hosting sprawdź, czy produkcyjna baza też ma migrację. W razie wycofania przywróć poprzedni kod. Kolumny mają wartości domyślne lub są opcjonalne, więc można pozostawić je w bazie.

## Gdzie znaleźć zmiany

- W profilu uzupełnij stawkę minimalną, akceptowane formy współpracy i krótkie ogłoszenie. Puste pole ogłoszenia usuwa je z filtra „Szukam projektu”. Średni czas odpowiedzi pojawia się po pięciu odpowiedziach w ciągu 90 dni.
- W kreatorze dodaj grafikę i role. Każda rola ma własny tryb wynagrodzenia, zakres i czas. Przy jednej kwocie zostaw górną granicę pustą. Przy udziałach i podziale przychodów wpisz procent. Stawki pieniężne są w PLN. Zadanie jednorazowe dodaj jako rolę „Za zadanie”. Zasady rozliczenia i umowę uzgadniacie poza serwisem.
- W istniejącym projekcie jego właściciel zmieni stawkę w sekcji „Role”. Starsze role bez wpisanej stawki pokazują „Do ustalenia”. Aktywne rekrutacje wygasają po 30 dniach od migracji, publikacji albo ostatniego potwierdzenia. Wznów je w „Moje projekty”. Projekt i historia pozostają dostępne. Wygaszenie działa przy odczycie, bez crona.
- Dopasowania pokazują najlepszą otwartą rolę. Wzajemne zainteresowanie osób dodaje kontakt i odblokowuje rozmowę. Zgłoszenie do projektu wymaga osobnego potwierdzenia na stronie roli. Historia ostatnio oglądanych projektów jest lokalna dla przeglądarki.
- W „Moje projekty” kliknij „Uzupełnij zespół” lub otwórz zgłoszenia. Na tablicy możesz przeciągać zgłoszenia między trzema pierwszymi etapami albo użyć listy i przycisku „Zapisz”. Decyzje o przyjęciu i odrzuceniu zostają na kartach poniżej. Notatki są prywatne dla właściciela.
- Strona projektu ma nawigację po sekcjach, okładkę i galerię z powiązanych premier. Dyskusja pozwala każdemu użytkownikowi zostawić jeden edytowalny komentarz. Wideo można udostępnić przez link do demo. Brak automatycznego pobierania zrzutów z zewnętrznych stron.
- Battles pobiera zatwierdzone premiery. Widok wymaga dwóch dostępnych premier innych autorów niż głosujący. Jedno konto może oddać jeden głos na parę. Elo startuje od 1000, współczynnik K wynosi 32. Projekt tygodnia wyznaczają wygrane od poniedziałku według czasu serwera. Ranking jest obliczany z historii głosów przy otwarciu widoku.
- Na telefonie pięć głównych skrótów jest u dołu, pozostałe opcje pod przyciskiem z trzema kropkami u góry.
