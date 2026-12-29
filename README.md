# BuildCrew Runtime Bugfix Patch

Patch jest przygotowany pod błędy widoczne w logach aktualnego BuildCrew.

## Naprawia

1. `Encountered two children with the same key`
   - `filter.options` jest deduplikowane po `option.value`
   - znika zarówno warning Reacta, jak i powielone opcje w selectach.

2. 404 po kliknięciu "Dodaj projekt"
   - poprawia znane stare/błędne ścieżki:
     - `/premiery/new` -> `/launches/new`
     - `/launches/create` / `/launches/add` -> `/launches/new`
     - `/projekty/new` -> `/projects/new`
     - `/projects/create` / `/projects/add` -> `/projects/new`
   - dodaje kompatybilne redirect routes, więc stare linki/bookmarki nie kończą się 404.
   - zachowuje rozdział:
     - `/projects/new` = wewnętrzny projekt BuildCrew
     - `/launches/new` = publiczna Premiera / pokazanie projektu

3. 404 `/builders/<uuid>`
   - `/builders/[id]` działa jako legacy route
   - pobiera username po userId i kieruje do kanonicznego `/u/[username]`.

4. lawina `GET /api/avatar/<username> 404`
   - jeśli route ma standardowy 404, brak zdjęcia zwraca lekki SVG z inicjałami zamiast HTTP 404
   - ustawia cache dla publicznego avatara/fallbacku
   - nie dotyka uploadu ani moderacji zdjęć.

5. dodaje `scripts/check-runtime-hotfix.mjs`
   - szybka statyczna kontrola po nałożeniu patcha.

## Bezpieczeństwo

- Patch NIE czyta ani NIE kopiuje sekretów do ZIP-a.
- `.env` i `.env.local` nie są modyfikowane.
- Brak zmian `src/db/schema.ts`.
- Brak migracji DB.
- Przed nadpisaniem istniejących plików tworzony jest backup:
  `.buildcrew-hotfix-backups/<timestamp>/`

## Instalacja

Rozpakuj ZIP gdziekolwiek, potem w PowerShell:

```powershell
cd E:\buildcrew-collaboration-platform-development

node "C:\SCIEZKA\DO\ROZPAKOWANEGO\PATCHA\apply-buildcrew-hotfix.mjs" .

npm run typecheck
node scripts\check-runtime-hotfix.mjs
npm run build
npm run dev
```

Możesz też skopiować folder patcha do katalogu projektu i wykonać:

```powershell
node .\buildcrew-runtime-bugfix-patch\apply-buildcrew-hotfix.mjs .
```

## Baza

Dla tego patcha **nie uruchamiaj** `npm run db:push`.

Jeżeli `npm run typecheck` albo `npm run build` pokaże nowy błąd, wklej cały wynik — to będzie już błąd spoza zestawu widocznego w przesłanych logach.
