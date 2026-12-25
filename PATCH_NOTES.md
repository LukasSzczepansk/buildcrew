# Co było podstawą patcha

W przesłanych logach:
- `/builders` dochodziło do ~26 s,
- występowały dziesiątki/setki 404 `/api/avatar/<username>`,
- `/builders/<uuid>` zwracało 404,
- React zgłaszał duplicate keys dla m.in. `User Research`, `UX Research`, `Growth`, `SEO`, `Analytics`,
- osobny stack trace wskazał `src/components/filters/filter-bar.tsx` i `key={option.value}`,
- istniejący build projektu potwierdza route'y `/projects/new`, `/launches/new`, `/u/[username]`, `/builders/[id]`.

Patch celowo nie robi agresywnego refaktoru zapytań `/builders` bez aktualnego pełnego kodu źródłowego. Usunięcie nieudanych requestów avatarów i duplikatów ograniczy część kosztu, ale jeśli sam server render nadal będzie trwał kilka–kilkanaście sekund, następny krok to profilowanie zapytania SQL/N+1 w aktualnym `src/server/data/*`.
