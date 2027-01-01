# Nowy wygląd Buildcreww

Zmienia tylko warstwę wizualną. Bez migracji bazy, bez nowych zależności i zmiennych środowiskowych.

## Instalacja

1. Zrób kopię projektu albo commit.
2. Skopiuj pliki do katalogu z package.json i nadpisz istniejące. Jeśli masz nowsze lokalne zmiany w tych samych plikach, scal je ręcznie.
3. Usuń folder `.next`. Bez tego serwer deweloperski może pokazywać stare kolory.
4. Uruchom `npm run typecheck` i `npm run dev`.

## Gdzie co zmienić

- Kolory, zaokrąglenia i czcionki: początek `src/app/globals.css`, zmienne `--bc-*`.
- Logo: `src/components/brand.tsx`.
- Klocki projektów i wolnych miejsc: `src/components/blocks.tsx`.
- Drabinka w nagłówku Mistrzostw: `src/app/cup/bracket-art.tsx`.
- Czcionki Gabarito i Onest leżą w `src/fonts` razem z licencjami OFL.
