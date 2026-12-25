# BuildCrew 1.4 • Odkrywaj, Battles i Bounties

To aktualizacja BuildCrew 1.3 Clean UI. Zawiera wyłącznie zmienione i nowe pliki.

## Instalacja w PowerShell

1. Zatrzymaj serwer. Zapisz lokalne zmiany w Git i wykonaj kopię bazy. Najpierw przetestuj patch na kopii bazy z wykonanymi migracjami do wersji 1.3.
2. Rozpakuj ZIP do katalogu z package.json. Scal katalogi src, scripts i database, zastępując pliki o tych samych nazwach. Nie usuwaj pozostałych plików.
3. Sprawdź DATABASE_URL. Skrypt użyje najpierw zmiennej z terminala, następnie .env.local i na końcu .env. W świeżej kopii projektu wykonaj npm ci z zależnościami opcjonalnymi. Obróbka obrazów wymaga sharp dostępnego w instalacji Next.js z wersji 1.3.
4. Uruchom kolejno poniższe polecenia. Jeśli polecenie zgłosi błąd, przerwij instalację i sprawdź konfigurację.

```powershell
node .\scripts\modules-14.mjs
npm run typecheck
npm run dev
```

Skrypt tworzy sześć tabel i indeksy w transakcji. Można uruchomić go ponownie. Oczekiwany komunikat to „BuildCrew 1.4 OK”. Otwórz http://localhost:3000/discover i zaloguj się. Przed wdrożeniem zatrzymaj serwer deweloperski i wykonaj npm run build. Na docelowej bazie wykonaj migrację przed udostępnieniem nowej wersji.

## Jak sprawdzić zmiany

- /discover — przełącz moduły, zwiń panel, odśwież stronę i sprawdź zapis ustawienia. Wyszukiwanie otworzysz przez Ctrl + K. Na telefonie dodatkowe opcje są pod Menu.
- /battles — z pierwszego zweryfikowanego konta dodaj wyzwanie i pracę, z drugiego dołącz z własną pracą. Trzecie konto służy do głosowania. Autorzy nie głosują. Pierwsza praca jest ukryta przed rywalem do chwili dołączenia. Po dołączeniu obie prace są widoczne dla społeczności. Nie umieszczaj podpisów na grafikach, jeśli zależy Ci na anonimowości.
- Format określa rodzaj pracy. Temat i kryteria porównania wpisuje autor. Głosowanie trwa 1, 6, 24, 48 lub 72 godziny od dołączenia rywala. Ranking liczy wygrane zakończonych pojedynków z minimum trzema głosami. Remis nie daje wygranej.
- /bounties — wystaw zadanie, wyślij zgłoszenie z drugiego konta, wybierz wykonawcę, przekaż rezultat i sprawdź poprawki oraz odbiór. Szybkie zadania zajmują do 30 minut. Zgłoszenia i przekazany rezultat nie są publiczne. Kwota w PLN jest deklaracją zleceniodawcy. Strony rozliczają się samodzielnie. Akceptacja pracy nie potwierdza płatności.

## Utrzymanie

Obrazy JPG, PNG i WebP do 4 MB, minimum 100 px na każdym boku, do 24 megapikseli. Serwer generuje WebP o dłuższym boku do 1800 px i rozmiarze poniżej 2,2 MB. Obrazy są zapisane w PostgreSQL jako Base64. Monitoruj miejsce w bazie, szczególnie na darmowym planie. Przy większym ruchu warto przenieść pliki do magazynu obiektowego.

Oba moduły są domyślnie włączone. Aby ukryć wybrany moduł, ustaw NEXT_PUBLIC_BATTLES=off lub NEXT_PUBLIC_BOUNTIES=off i ponownie zbuduj aplikację. W razie potrzeby przywróć kod 1.3 z kopii. Dodatkowe tabele można pozostawić, aby zachować prace i zgłoszenia.
