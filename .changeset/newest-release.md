---
"@shivaedev/server": patch
"@shivaedev/sql": minor
"@shivaedev/test-sql": minor
---

### Breaking

- `@shivaedev/sql`: `migratePostgres`, `assertPostgresMigrations` and `pendingPostgresMigrations` take no `release` any more, and `postgresRelease.ts` and `makeWorkerRelease.ts` are gone. Delete the option. `release` in the `migrations` of the app host and the worker host stays as it is. A program that calls `coordinateWorkerRelease` without that host adds `workerTable()` from `@shivaedev/sql/workerTable.ts` to the `components` of its `migratePostgres`.
- `@shivaedev/test-sql`: the `migrations` of a test layer and of `migrationSteps` take no `release` any more. Delete it.

### Fixed

- `@shivaedev/server`: a release that migrates the database and then never starts its worker, or whose worker fails, no longer keeps the jobs of the running release paused. The queues belong to the release whose running worker started last, and not to the one that migrated last. A worker with an id that the migration did not have no longer waits for good, and going back to an older release needs no migration. Run `pnpm migrate` once with this version, as every deployment does: a worker that finds the old table waits and names the missing column.
