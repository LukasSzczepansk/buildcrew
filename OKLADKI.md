# Buildcreww | Wymiany 1.2

Rozpakuj w katalogu projektu z Wymianami 1.1 i zastąp pliki. Zachowaj własny .env.local. Nie ma nowych zależności.

1. Sprawdź DATABASE_URL. Uruchom node scripts/setup-testuj.mjs albo istniejący WYMIANY.bat. Skrypt tworzy tabelę test_covers i zachowuje dotychczasowe wpisy. Można go uruchomić ponownie.
2. Uruchom npm run build i wdróż zmiany. Przy wysyłaniu do Git dodaj tylko pliki z paczki, pomijając ewentualny zagnieżdżony katalog buildcrew-github.
3. Dla wcześniejszych wpisów wybierz Wymiany → Moje projekty → Zarządzaj → Dodaj okładkę. Użyj przycisku „Pobierz ze strony” albo wybierz własny plik i zapisz zdjęcie.
4. Przy publikowaniu nowego testu własny plik ma pierwszeństwo. Jeśli zaznaczona jest opcja automatyczna, aplikacja spróbuje odczytać publiczną grafikę og:image lub twitter:image przez HTTPS. Nie tworzy zrzutu ekranu. Gdy import się nie uda, nowy test zapisze się bez zdjęcia, a próba odświeżenia istniejącej okładki nie usunie poprzedniego pliku.

Formaty JPG, PNG i WebP do 3 MB i 16 MP. Zalecane proporcje 1200 × 630. Obrazy są konwertowane na WebP. Właściciel może je zmieniać i usuwać.

Odkrywaj pokazuje również własne wpisy z wolnymi miejscami. Gdy wszystkie miejsca są zajęte lub nabór zamknięty, test nadal znajdziesz w Moich projektach. Testy nie wymagają zatwierdzenia przez administratora.
