---
"@shivaedev/sql": patch
---

### Changed

- `@shivaedev/sql`: `insertMany`, `insertManyOrIgnore` and `upsertMany` ask the database nothing when they get no rows. They used to begin and commit a transaction, or set and release a savepoint inside one. In Tally's tests that was one statement in 13.
