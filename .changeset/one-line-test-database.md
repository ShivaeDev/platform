---
"@shivaedev/test-kits": minor
"@shivaedev/test-sql": minor
---

### Added

- `@shivaedev/test-kits`: `appTestDatabase(app)` from `host/appTestDatabase.ts` gives an app's story kits their database: the app's own migrations and column names, a copy per story and the skip without `TEST_DATABASE_URL`. Export it once as `postgres` and write `...postgres` in each kit in place of `around`, `layer` and `runIf`. A kit that takes them one by one reads `postgres.layer` and `postgres.runIf`.

### Breaking

- `@shivaedev/test-sql`: `initialize` of `makePostgresTestLayer` is always a function of the database's URL. Write `initialize: () => effect` where you passed an Effect. An app that starts from an `AppDescription` deletes the option and takes `appTestDatabase(app)`.
