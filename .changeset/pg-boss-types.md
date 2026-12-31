---
"@shivaedev/jobs": minor
---

### Breaking

- `@shivaedev/jobs`: The client of `PgBoss` and `JobsClientFactory` has pg-boss's own types. Import them from `pg-boss`: `PgBoss` for `PgBossClient` and `EngineClient`, `ConstructorOptions` for `ClientOptions`, `FindJobsOptions` for `JobReadOptions`, `SendOptions` for `ClientSendOptions`, `Db` for `ClientDatabase`, `Schedule` for `EngineSchedule` and `JobWithMetadata` for `WorkerJob`. `Job` and `JobState` stay in `@shivaedev/jobs/server/job.ts`.

### Changed

- `@shivaedev/jobs`: pg-boss itself gives up on a job that fails with `PermanentFailure`. The job keeps its `retryLimit`, so the Jobs page shows "1 of 10" tries instead of "1 of 1", and a job retried by hand has its remaining tries.
