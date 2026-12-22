---
"@shivaedev/sql": minor
---

### Breaking

- `updateColumns` of `upsert` and `upsertMany` takes column names only. The modes `add` and `keepOnNull` are gone. Write a counter that adds on conflict as a native `insert … on conflict do update` statement and announce the rows with `changes` from `@shivaedev/sql/changes.ts`.
