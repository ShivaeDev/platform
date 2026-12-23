---
"@shivaedev/jobs": minor
"@shivaedev/test-kits": patch
---

### Breaking

- `@shivaedev/jobs`: `jobs.deleteQueue` and `jobs.unschedule` are gone. List the old queue or schedule name under `retired` in `jobModule`, and the next worker to start removes it.
- `@shivaedev/jobs`: `jobs.refreshQueueStats` is gone. pg-boss refreshes the numbers of `inspection.health` by itself; use `inspection.counts` for exact ones.
- `@shivaedev/jobs`: a handler's second argument no longer has `deferralCount` and `remainingBudget`. Set `expireInSeconds` on the queue, and the attempt is interrupted at its end.
- `@shivaedev/jobs`: `inspection.deferred` is gone. `inspection.storedJobs` returns the waiting jobs with their `startAfter`.
- `@shivaedev/jobs`: `PgBossNotFoundError` has no `operation`, because only `runScheduleNow` raises it, and its `key` is always there.
- `@shivaedev/jobs`: the internal modules `server/lifecycle.ts`, `server/clientErrors.ts`, `server/acquireClient.ts` and the adapters behind the operations above are no longer importable. Provide `pgBossLayer`.

### Changed

- `@shivaedev/jobs`: a worker asks the database one question less for every job.
- `@shivaedev/test-kits`: `clientFactory` of `makePgBossTesting` returns pg-boss's client with `supervise` and `unschedule`, so a story can refresh the statistics or lose a schedule.
