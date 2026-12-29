# BuildCrew 1.6 • Podgląd stron w Battles

Patch do wersji 1.5 z wykonaną migracją 1.5. Nie wymaga nowych pakietów, kluczy API ani zmian w bazie.

## Instalacja

1. Zatrzymaj serwer i zrób kopię kodu. Rozpakuj ZIP obok package.json i scal katalogi.
2. Jeśli masz własny next.config.ts, zachowaj swoje zmiany. W headers() reguła ogólna ma pomijać również /api/battle-preview, który wysyła własne nagłówki. Własny reverse proxy również musi dopuścić osadzenie tego adresu w tej samej domenie.
3. Uruchom npm run typecheck i npm run dev. Po zmianie next.config.ts konieczny jest restart. Na hostingu wykonaj nowy build i wdrożenie.
4. W edycji premiery dodaj publiczny adres HTTPS produktu. Otwórz istniejący pojedynek. Nie trzeba tworzyć go ponownie. Zmiany w zatwierdzanej premierze pojawią się po publikacji.

## Zachowanie

- Przy braku okładki karta wyświetla działającą stronę w pomniejszonym widoku 1200 × 900. Kliknięcie powiększa stronę w oknie, które można zamknąć krzyżykiem lub klawiszem Esc.
- Gdy jest okładka, pozostaje widoczna jako pierwsza. „Podgląd strony” i „Okładka” przełączają widoki.
- Kliknięcie nazwy domeny otwiera stronę poza BuildCrew. Osobny link nadal prowadzi do premiery.
- Przy braku adresu oraz okładki karta pokazuje nazwę i dostępne technologie. Adres HTTP służy wyłącznie jako link. Adresy IP, localhost, niestandardowe porty i adresy zawierające dane logowania są odrzucane.
- Miniaturę renderuje przeglądarka użytkownika, która łączy się bezpośrednio z serwerem projektu. BuildCrew nie zapisuje zrzutów stron. Uwzględnij ładowanie zewnętrznych witryn w informacji o prywatności. Aby wyłączyć osadzanie, ustaw NEXT_PUBLIC_BATTLE_PREVIEWS=off przed ponownym buildem.
- Witryny blokujące osadzanie mogą wyświetlić puste pole lub komunikat przeglądarki. W takim przypadku użyj linku do domeny, a jako autor dodaj okładkę. Witryny wymagające logowania, zapisu danych lub pełnego dostępu do funkcji przeglądarki mogą działać w ograniczonym zakresie.
