---
"@shivaedev/test-sql": minor
---

### Breaking

- `@shivaedev/test-sql`: `postgresTestUrl(name).url` is now a `Redacted<string>` that is always present. An unset URL gives `configured: false` and a placeholder URL that skipped stories never connect to. Migrate by passing `testDatabase.url` straight to `makePostgresTestLayer`, `emptyPostgres` or `PgClient`, and delete your own `Redacted.make(testDatabase.url ?? "postgresql://…")`. Read the plain string with `Redacted.value(testDatabase.url)` where a tool needs it.
