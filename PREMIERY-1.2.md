# BuildCrew 1.2 | Zapowiedzi i opinie

Aktualizacja wymaga wersji 1.1 z wykonaną migracją. Nie zawiera pełnego projektu ani danych dostępowych. Nie dodaje zależności.

## Instalacja w PowerShellu

1. Zatrzymaj serwer. Zrób kopię kodu i bazy. Jeśli masz lokalne zmiany w tych samych plikach, scal je przed podmianą.
2. Wypakuj zawartość ZIP do katalogu z package.json. Scal src, scripts i database, zastępując odpowiednie pliki.
3. Sprawdź DATABASE_URL. Pierwszeństwo ma terminal, następnie .env.local, potem .env. Przetestuj aktualizację na kopii bazy.
4. Uruchom kolejno poniższe polecenia. Jeśli pojawi się błąd, usuń przyczynę przed przejściem dalej.

~~~powershell
node .\scripts\launches-12.mjs
npm run typecheck
npm run dev
~~~

Otwórz http://localhost:3000/launches?tab=upcoming. Przed wdrożeniem sprawdź npm run build i uruchom migrację dla docelowej bazy. Migracja w transakcji dodaje cztery kolumny. Można ją powtarzać. W razie powrotu do 1.1 zachowaj bazę i przywróć kod z kopii. Wersja 1.1 nie odróżnia zapowiedzi od zwykłych premier, dlatego przed cofnięciem wersji sprawdź przyszłe terminy.

## Jak korzystać

- W pierwszym kroku kreatora zostaw pustą datę, aby wystartować po zatwierdzeniu. Możesz też wybrać dzień od jutra do 365 dni naprzód. Termin jest stały po wysłaniu.
- Po akceptacji zapowiedź staje się publiczna, łącznie z linkami, galerią i wpisem w aktualnościach. Można ją obserwować, zapisać i skomentować. Nie dodawaj poufnych materiałów.
- O 9.00 czasu polskiego w wybranym dniu zapowiedź przechodzi do katalogu i rankingów. Otwartą kartę trzeba odświeżyć. Jeśli moderacja zakończy się później, start następuje w momencie akceptacji. Nie potrzeba zadania cron.
- W edycji zatwierdzonego produktu dodaj opcjonalną notkę do 500 znaków. Po akceptacji pojawi się w historii zmian. Brak notki pomija wpis. Historia nie odtwarza starszych edycji z 1.1.
- W dyskusji wybierz komentarz, pytanie, pomysł lub błąd. Twórca może zamykać i ponownie otwierać zgłoszenia. Filtry działają w obrębie wczytanej dyskusji, do 120 komentarzy razem z odpowiedziami.
- W zakładce Moje premiery wykres pokazuje zachowane głosy i komentarze wraz z odpowiedziami z ostatnich siedmiu dni, według czasu polskiego. Usunięcie komentarza albo cofnięcie głosu zmienia wynik.
