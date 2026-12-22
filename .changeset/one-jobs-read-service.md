---
"@shivaedev/jobs": minor
"@shivaedev/admin": minor
"@shivaedev/test-kits": patch
---

### Breaking

- `@shivaedev/jobs`: The service from `makePgBoss` now only acts, and `PgBossInspection` reads. For `activeJobs`, `counts`, `deadLetteredJobs`, `failedJobs`, `getJob` and `health`, write `yield* PgBossInspection` in place of `yield* Jobs` and provide `PgBossInspection.layer` with your `pgBossLayer`. Replace `jobs.inspection()` the same way.
- `@shivaedev/jobs`: Import `PgBossInspection` from `@shivaedev/jobs/server/inspection/service.ts`. Replace the type `PgBossInspectionService` with `Context.Service.Shape<typeof PgBossInspection>`.
- `@shivaedev/jobs`: `getJob`, `failedJobs` and `deadLetteredJobs` return the stored payload as a `Redacted` value. For decoded, masked `data`, add `.pipe(Effect.flatMap(decodeJob(queue)))` to `getJob` and `.pipe(Effect.flatMap(decodeJobs(queue)))` to the listings, both from `@shivaedev/jobs/server/decodeJobs.ts`.
- `@shivaedev/jobs`: `PgBossInspection.jobs(queue)` is gone. Use `storedJobs(queue)`, or `jobs(queue)` of the testing controller in a test.
- `@shivaedev/jobs`: `health` takes the queues to read. Replace `health()` with `health([QueueA, QueueB])`.
- `@shivaedev/jobs`: `schedules()` lists every schedule. Delete its name and key arguments and filter the result.
- `@shivaedev/jobs`: `runScheduleNow` from `@shivaedev/jobs/server/adapters/runScheduleNow.ts` takes only the schedule and yields `PgBoss`.
- `@shivaedev/jobs`: Read spans are named `PgBossInspection.*`, not `PgBossInspectionReads.*`.
- `@shivaedev/admin`: `pgBossQueues` also requires the `PgBoss` client. Where a Layer provides `pgBossLayer(...)` to the jobs service with `Layer.provide`, write `Layer.provideMerge`.

### Changed

- `@shivaedev/admin`: The retry command no longer decodes the job's payload, so an operator can retry a failed job whose payload does not match the queue's Schema.
- `@shivaedev/test-kits`: The testing controller reads jobs through the new read service.
