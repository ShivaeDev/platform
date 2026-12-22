---
"@shivaedev/test-kits": minor
"@shivaedev/jobs": minor
"@shivaedev/quality": patch
---

### Breaking

- `@shivaedev/test-kits`: `makePgBossTesting` keeps the controls a story needs: `runUntilIdle` for work that ran, `timePasses` for time that passed, `failNextSend` for a send that failed, `trigger` and `schedules` for schedules, and the `jobs` readout. The other controls are gone:
  - `untilJob`: call `runUntilIdle()` and read what the app shows, or the stored job with `jobs(queue, { id })`.
  - `runDueNow` and `runDeferredNow`: give the controller a `clock` and call `timePasses` with the delay the app asked for.
  - `deferred`, `revision` and `waitForChange`: show the wait with `timePasses`, once just short of the time and once past it.
  - `expireIn` and `expireAfter`: let the handler hang, move the story's `TestClock` past the queue's `expireInSeconds` and call `runUntilIdle()`, which runs the next attempt.
  - `snapshot`: read what the app shows, or `jobs(queue)`.
  - `refreshQueueStats`: call `refreshQueueStats` of the jobs service.
  - `fetchesPass`, `checkBatchWindow`, `schemaVersion` and `checkSchemaVersion`: delete the call.
- `@shivaedev/test-kits`: `makePgBossTesting(...).trigger` answers the `Option` of a job id that the jobs service answers.
- `@shivaedev/test-kits`: `PgBossTestingError` and `PgBossTestingWaitOptions` are gone. The controls fail with the errors of `@shivaedev/jobs/server/error.ts`, and `runUntilIdle` and `timePasses` also with `PgBossWaitError`.
- `@shivaedev/jobs`: `PgBossInspection` moves from `server/inspection.ts` to `server/PgBossInspection.ts`. It loses `snapshot`, `queue` and `schemaVersion`, and the types `SnapshotQueue` and `UnfinishedJob`. Only the test controls read them. Use `jobs(queue)` for stored jobs and `health(queues)` for counts.

### Changed

- `@shivaedev/quality`: `tests/queue-readouts` reports only the `jobs` readout of a jobs test controller, because `snapshot` is gone.

### Fixed

- `@shivaedev/test-kits`: A jobs test controller with a `clock` runs the jobs that the app enqueues inside its own SQL transaction. They were dated in real time, which the story's clock had not reached, so `runUntilIdle` left them out.
