# Manifest zmian

## Nowe pliki

- `src/lib/collaboration-types.ts` — typy, opisy PL/EN i helpery.
- `src/components/collaboration/collaboration-type-badge.tsx` — wspólny badge typu współpracy.
- `database/migrations/20260901_collaboration_types.sql` — nowe kolumny, indeks i bezpieczny backfill.

## Modyfikowane obszary

- `src/db/schema.ts`
- `src/lib/validations.ts`
- `src/server/actions/profile.ts`
- onboarding użytkownika
- edycja profilu
- tworzenie projektu
- edycja ustawień istniejącego projektu
- server actions projektów
- discovery projektów
- karty i strony projektów
- publiczna strona projektu
- discovery ludzi
- karty i profile ludzi
- publiczny profil `/u/[username]`
- matching projekt↔osoba
- matching osoba↔osoba

## Model danych

### Profile

`collaboration_preferences text[] NOT NULL DEFAULT '{}'`

### Projects

`collaboration_type text NULL`

`compensation_details text NULL`

`collaboration_type` pozostaje nullable dla starych, niejednoznacznych rekordów. Nowy formularz projektu wymaga wyboru typu.
