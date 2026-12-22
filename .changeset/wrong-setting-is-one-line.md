---
"@shivaedev/jobs": minor
"@shivaedev/server": minor
---

### Added

- `@shivaedev/server`: A missing or malformed setting stops the host, the worker and the migration with one line in the log in place of a stack, such as `DATABASE_URL is not set` or `MAX_BODY_SIZE holds "10MB"; it needs a finite number`. The value of a secret stays out of the line. The start needs no change: `NodeRuntime.runMain` prints the new `WrongSetting` failure this way.
- `@shivaedev/jobs`: `pgBossLayer` reads `DATABASE_URL` when `connectionString` is left out, as `appHost`, `workerHost` and `appDatabase` already do. An app may delete its own `Config.Redacted("DATABASE_URL")` reads in `applicationHost.ts`, `applicationWorker.ts` and `migrateDatabase.ts`, so that the readable line also covers a missing database URL.

### Breaking

- `@shivaedev/server`: A setting that has the wrong form fails the start with `WrongSetting` from `@shivaedev/server/WrongSetting.ts`, where it failed with Effect's `ConfigError`. Code that catches `ConfigError` around a host catches `WrongSetting` too. A `DATABASE_URL` that is no URL and a `PORT` outside 0 to 65535 fail this way before anything uses them.
- `@shivaedev/jobs`: The Layer from `pgBossLayer` can also fail with `Config.ConfigError`. Add it where the app names that error type.
