---
"@shivaedev/jobs": minor
---

### Breaking

- `@shivaedev/jobs`: `pgBossLayer` takes only `connectionString`, `max` and `schema`. Delete `migrate` and `stop` from every call. An app whose `jobsLayer.ts` only passed these on deletes that file and calls `pgBossLayer({ connectionString, max })`; both may be `undefined`.
- `@shivaedev/jobs`: `pgBossLayer` never installs or upgrades the queue tables, as `migrate: false` did. An app that left `migrate` out adds `pgBossSchema()` from `@shivaedev/jobs/server/schema.ts` to its migration `components`, and to those of `makePostgresTestLayer` in its tests. Without the tables, the start fails with `pg-boss is not installed`.

### Changed

- `@shivaedev/jobs`: A stop gives running jobs 65 seconds to finish, in place of 30, before it interrupts them. Give the host more time than that to stop, such as the 75 seconds of `workerService` from `@shivaedev/deploy/railway/workerService.ts`.
