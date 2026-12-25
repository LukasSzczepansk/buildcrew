# BuildCrew 1.3 | Start i nawigacja

To aktualizacja projektu z nałożonymi patchami 1.0, 1.1 i 1.2 oraz ich migracjami. Nie dodaje zależności.

## Instalacja w VS Code

1. Zatrzymaj serwer i zrób kopię kodu oraz PostgreSQL. Jeżeli zmieniałeś te same pliki od 1.2, porównaj je przed zastąpieniem.
2. Wypakuj zawartość ZIP do katalogu z package.json. Scal src, database i scripts. Zachowaj swoje .env i .env.local.
3. Sprawdź DATABASE_URL. Zmienna z terminala ma pierwszeństwo przed .env.local, a następnie .env. Najpierw uruchom na kopii bazy.
4. Uruchom w PowerShellu kolejno poniższe polecenia. W razie błędu zatrzymaj się na danym kroku.

~~~powershell
node .\scripts\feed-13.mjs
npm run typecheck
npm run dev
~~~

Otwórz http://localhost:3000/feed po zalogowaniu. Przed wdrożeniem sprawdź npm run build po wyłączeniu serwera dev. Uruchom migrację dla docelowej bazy przed włączeniem nowego kodu. Migracja działa w transakcji i można ją ponawiać. Dodaje do social_posts kolumny poll_options, media_type, media_data i tworzy social_votes. Nie wymaga db:push.

## Co się zmieniło

- Start prowadzi do /feed. Stary adres /dashboard przekierowuje na Start. Rekomendacje, skróty i stan konta są w /discover. Goście nadal mają publiczną stronę główną.
- Menu można zwijać. Przycisk Dodaj otwiera wybór wpisu, projektu lub premiery. Zapisane prowadzą do wpisów, Studia oraz premier. Ustawienia są w profilu.
- Ctrl+K lub Cmd+K otwiera wybór podstron i wyszukiwanie w osobach, projektach, premierach lub treści wpisów. Wpisy wyszukiwane są według fragmentu tekstu. Ostatnie cztery projekty są przechowywane lokalnie osobno dla każdego konta.
- Dla Ciebie podnosi pozycję treści, które pasują do umiejętności i zainteresowań w profilu. Przy pustym profilu decyduje czas. Obserwowane korzystają z obserwowanych osób i projektów. Najnowsze sortują po dacie. Lista obejmuje do 44 ostatnich pozycji. Prawa kolumna z rekomendacjami pojawia się na szerokim ekranie.
- Wpis, rekrutacja, pomoc, aktualizacja projektu, prezentacja pracy, ankieta, szukanie testerów i osiągnięcie są dostępne po kliknięciu w pole tworzenia. Zachowano starsze kategorie. Rekrutację publikuje właściciel projektu z dodaną rolą. Ogłoszenie dla testerów wygasa po 30 dniach.
- Ankieta przyjmuje 2–5 różnych opcji. Zalogowany użytkownik ma jeden głos i może go zmienić. Wyniki innych osób są aktualne przy odświeżeniu.
- Wpisy i załączniki są publiczne, także pod linkiem do wpisu. Jedno zdjęcie JPG, PNG lub WebP (wejściowo do 10 MB) jest zmniejszane w przeglądarce do 1600 px i kodowane w WebP. Film MP4 lub WebM nie jest konwertowany. Limit po przygotowaniu wynosi 3 000 000 bajtów. Obsługa kodeka zależy od przeglądarki. Dane są przechowywane w PostgreSQL jako Base64, co zwiększa rozmiar o około jedną trzecią. Przy większym ruchu warto przenieść media do osobnego magazynu.
- Nowe kolory, typografia, przyciski i odstępy obejmują wspólne komponenty. Przebudowa widoków koncentruje się na aktualnościach, nawigacji, kartach ludzi i projektów, pulpicie oraz katalogu premier. Dostępne są wersje PL i EN oraz jasny i ciemny motyw.
