# Buildcreww | Wymiany 1:1

## Instalacja na wersji Buildcreww_Testuj_FULL

1. Rozpakuj zawartość patcha w katalogu, w którym jest package.json. Zastąp pliki o tych samych nazwach. Zachowaj .env.local.
2. Jeśli w projekcie nie ma node_modules, uruchom npm ci.
3. Sprawdź DATABASE_URL. Przed wdrożeniem kodu uruchom node scripts/setup-testuj.mjs. W systemie Windows możesz zamiast tego uruchomić WYMIANY.bat. Skrypt wymaga istniejącej bazy Buildcreww, tworzy brakujące tabele testów i wymian, zachowuje wcześniejsze opinie i projekty. Można uruchomić go ponownie. Nie wymaga db:push.
4. Uruchom npm run dev lub wdróż zaktualizowany projekt na Vercel. W menu wybierz Wymiany. Adres /testuj pozostał bez zmian.

## Przebieg wymiany

- Wybierz „Dodaj test”, podaj publiczny adres, wersję, liczbę opinii i instrukcje. Możesz użyć własnego projektu albo wpisać osobną nazwę. Do wyboru masz zakres testu i maksymalnie 5 pytań.
- W „Odkrywaj” otwórz cudzy projekt i wybierz własny. Możesz też wysłać dobrowolną opinię, widoczną od razu bez wzajemnego testu.
- W „Moje wymiany” odbiorca akceptuje lub odrzuca propozycję. Nadawca może ją wycofać. Wysłanie samej propozycji nie rezerwuje miejsca.
- Akceptacja rezerwuje po jednym miejscu i uruchamia termin 48 godzin. Zamknięcie naboru nie przerywa przyjętych wymian. Czat działa w ramach wymiany, nie wymaga znajomości. Nowe wiadomości są sygnalizowane powiadomieniami. Odśwież widok, by pobrać najnowsze wpisy. Widocznych jest 100 ostatnich wiadomości.
- Pierwsza opinia ze zrzutem ekranu pozostaje prywatna. Obie strony uzyskują dostęp po wysłaniu drugiej opinii. Zrzut do 3 MB i 16 MP w formacie JPG, PNG lub WebP zostanie zapisany jako WebP. Nagranie możesz udostępnić linkiem HTTPS. Sprawdź uprawnienia do nagrania i ukryj dane prywatne.
- Po terminie niedokończona wymiana wygasa. Miejsca zwalniają się automatycznie. System nie udostępnia jednostronnej opinii, a jej treść usuwa partiami przy kolejnych operacjach. Niedotrzymany termin liczy się wyłącznie osobie, która nie wysłała opinii.
- W profilu widać ukończone wymiany, niedotrzymane terminy i liczbę przydatnych opinii. Wcześniejsze salda pozostały w bazie jako dane historyczne. Aplikacja nie używa kredytów ani płatności.
