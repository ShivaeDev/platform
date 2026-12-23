---
"@shivaedev/sql": patch
"@shivaedev/test-sql": patch
---

### Changed

- `@shivaedev/sql`: `migratePostgres` waits five seconds for a lock when you give no `lockTimeout`, as `migrateApp` always did.
- `@shivaedev/test-sql`: `migrationSteps` and `makePostgresTestLayer` need no `lockTimeout`, so a backfill story passes the `migrations` of the app's modules as they are.
