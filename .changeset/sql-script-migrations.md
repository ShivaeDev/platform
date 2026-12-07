---
"@shivaedev/sql": minor
---

### Added

- `sqlScript(text)` from `@shivaedev/sql/sqlScript.ts` runs SQL text that holds several statements as one migration step. Effect's PostgreSQL driver refuses multiple statements in one query, so `sqlScript` sends the text as a single `DO` block that `EXECUTE`s it on the migration's transaction connection. The statements apply together or not at all.
- `loadMigrationsIn` discovers numbered `.sql` files beside the TypeScript migrations, such as `0008_seed_roles.sql`, and runs each through `sqlScript` in the same id order. A `.ts` and a `.sql` that share a number fail the run with `MigrationError` (`kind: "Duplicates"`) naming both files, and `MIGRATION_FILE_PATTERN` accepts the `.sql` extension, so `create-app` packs a template that holds one.
