---
"@shivaedev/test-sql": minor
---

### Breaking

- `migrationUpgrade`, `assertModelColumns` and `ModelColumnMismatch` are gone. Use `migrationSteps` to seed rows in an old schema and migrate them, and compare `tableColumns(table)` with the columns you expect.
- `waitForHeldLock` is gone. Use `waitForBlockedSessions` to wait for a session behind a lock, or `observeUntil` with a query on `pg_locks`.
- `migrateTo` of `migrationSteps` no longer looks for two migrations with one id and name. Effect's `Migrator` still refuses a loader that repeats an id.
