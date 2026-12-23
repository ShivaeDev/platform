---
"@shivaedev/jobs": minor
"@shivaedev/test-kits": patch
---

### Changed

- `@shivaedev/jobs`: Enqueueing, starting and finishing a job no longer runs a trigger that announces the change to nobody. The next migration turns the trigger off in your database and leaves it there, so that a host of the release before still starts.
- `@shivaedev/test-kits`: `runUntilIdle` and `timePasses` ask the database whether jobs are left, instead of listening for changes.

### Breaking

- `@shivaedev/jobs`: `PgBossInspection` has no `changes` operation. Ask `busy` or one of the other reads again after a moment.
- `@shivaedev/jobs`: `queueSignal`, `inspectionPlan`, `inspectionChannel` and `localInspectionChanges` are gone with their files, and a job client's database needs no `listen`. Delete what you built on them, and ask `busy` instead.
