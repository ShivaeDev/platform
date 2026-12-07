---
"@shivaedev/sql": minor
---

### Added

- `sqlScript(text)` from `@shivaedev/sql/sqlScript.ts` runs SQL text that holds several statements as one migration step. Effect's PostgreSQL driver refuses multiple statements in one query, so `sqlScript` sends the text as a single `DO` block that `EXECUTE`s it on the migration's transaction connection. The statements apply together or not at all.
- `loadMigrationsIn` names the files that share an id when it fails with `MigrationError` (`kind: "Duplicates"`), where Effect's Migrator names only the id.
