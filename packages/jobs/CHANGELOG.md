# Changelog

## 0.69.11 - 2027-01-02

### Changed

- Update `@shivaedev/errors` from 0.26.5 to 0.26.6.
- Update `@shivaedev/sql` from 0.82.0 to 0.82.1.

## 0.69.10 - 2027-01-02

### Changed

- Update `@shivaedev/sql` from 0.81.3 to 0.82.0.

## 0.69.9 - 2027-01-01

### Changed

- Update `@shivaedev/sql` from 0.81.2 to 0.81.3.

## 0.69.8 - 2027-01-01

### Changed

- Update `@shivaedev/errors` from 0.26.4 to 0.26.5.
- Update `@shivaedev/sql` from 0.81.1 to 0.81.2.

## 0.69.7 - 2027-01-01

### Changed

- Update `@shivaedev/sql` from 0.81.0 to 0.81.1.

## 0.69.6 - 2027-01-01

### Changed

- Update `@shivaedev/sql` from 0.80.1 to 0.81.0.

## 0.69.5 - 2027-01-01

### Changed

- Update `@shivaedev/errors` from 0.26.3 to 0.26.4.
- Update `@shivaedev/sql` from 0.80.0 to 0.80.1.

## 0.69.4 - 2027-01-01

### Changed

- Update `@shivaedev/sql` from 0.79.1 to 0.80.0.

## 0.69.3 - 2027-01-01

### Changed

- Update `@shivaedev/sql` from 0.79.0 to 0.79.1.

## 0.69.2 - 2027-01-01

### Changed

- Update `@shivaedev/sql` from 0.78.3 to 0.79.0.

## 0.69.1 - 2026-12-31

### Changed

- Update `@shivaedev/errors` from 0.26.2 to 0.26.3.
- Update `@shivaedev/sql` from 0.78.2 to 0.78.3.

## 0.69.0 - 2026-12-31

### Changed

- pg-boss itself gives up on a job that fails with `PermanentFailure`. The job keeps its `retryLimit`, so the Jobs page shows "1 of 10" tries instead of "1 of 1", and a job retried by hand has its remaining tries.

### Breaking

- `QueueWorker` and `ScheduledWorker` are one type, `JobRegistration`: a `queue`, and `run`, which does one stored job. Write `JobRegistration` where you named either.
- The job that a handler gets has no `signal`. The handler is interrupted when its time is up or its job was given to another worker, so use the signal that `Effect.tryPromise` passes to your call.
- The client of `PgBoss` and `JobsClientFactory` has pg-boss's own types. Import them from `pg-boss`: `PgBoss` for `PgBossClient` and `EngineClient`, `ConstructorOptions` for `ClientOptions`, `FindJobsOptions` for `JobReadOptions`, `SendOptions` for `ClientSendOptions`, `Db` for `ClientDatabase`, `Schedule` for `EngineSchedule` and `JobWithMetadata` for `WorkerJob`. `Job` and `JobState` stay in `@shivaedev/jobs/server/job.ts`.

## 0.68.1 - 2026-12-31

### Changed

- Read all of an app's queues at once when it starts, and only create or change those that differ. With 15 jobs on a local database this takes 1 instead of 50 ms, and a worker does it twice. Farther from the database the difference grows with every round trip.

## 0.68.0 - 2026-12-31

### Added

- Say with `stalled` in `inspection.health` that a job of a queue has been ready for 15 minutes and no worker takes any.

### Fixed

- Say that a job hit its deadline, which read "This operation was aborted" before.
- Log a lost database connection as a warning, so a restart of PostgreSQL no longer mails "Error without a description".

### Breaking

- A queue stores its own jobs, and an app that enqueues into a queue nobody works no longer compiles. Delete every `makePgBoss` service. `jobs.enqueue(SendWelcome, payload)` becomes `SendWelcome.enqueue(payload)`, `jobs.retry(SendWelcome, id)` becomes `SendWelcome.retry(id)` and `jobs.runScheduleNow(RemoveDrafts)` becomes `RemoveDrafts.runNow`. A service that lists `requires: [Jobs]` lists the queue instead: `requires: [SendWelcome]`. Where a story starts the jobs by itself, `Jobs.layer({ jobs })` becomes `workerLayer(jobs).pipe(Layer.provideMerge(queueLayer(jobs)))`. A helper that takes any queue types it as `JobQueue` instead of `QueueDefinition`.

## 0.67.2 - 2026-12-31

### Changed

- Update `@shivaedev/errors` from 0.26.1 to 0.26.2.
- Update `@shivaedev/sql` from 0.77.2 to 0.78.0.

## 0.67.1 - 2026-12-31

### Changed

- Update `@shivaedev/sql` from 0.77.1 to 0.77.2.

## 0.67.0 - 2026-12-31

### Added

- A schedule whose time passed while no process of the app was running, or while the database was away, now runs once afterwards. Before, that run was lost, and a weekly schedule stayed out for a week. After a longer break, `pnpm dev` therefore starts the schedules it missed.

### Fixed

- A job whose worker process crashed starts again after one to two minutes. It used to wait for its whole time limit, which is 15 minutes unless the queue sets another. A handler that computes for a minute without a pause now runs a second time beside itself; move such work to a worker thread.
- A change is no longer missed when its job is refused because a job with the same key already waits. In a `stately` or `exclusive` queue, the waiting job could start before the transaction that asked for another one had committed, and then read the old rows. It now starts after that commit.

## 0.66.3 - 2026-12-31

### Changed

- Update `@shivaedev/errors` from 0.25.2 to 0.26.0.
- Update `@shivaedev/sql` from 0.76.0 to 0.77.0.

## 0.66.2 - 2026-12-25

### Changed

- Update `@shivaedev/sql` from 0.75.0 to 0.76.0.

## 0.66.1 - 2026-12-25

### Changed

- Update `@shivaedev/sql` from 0.74.0 to 0.75.0.

## 0.66.0 - 2026-12-25

### Fixed

- Every job has the full `expireInSeconds` of its queue. Before, up to ten jobs shared one deadline, so a slow job could use up the time of those behind it, and they counted as failed without having run.

### Breaking

- `enqueue` takes only `id` and `startAfter`. Set retries and `expireInSeconds` under the queue's `queue`, and delete `singletonKey`: a queue with a `policy` names its `key` instead, and jobs already waiting under the old key do not hold back new ones.
- A schedule's `schedule` takes only `tz`. Retries go under `queue`. A schedule that had a `key` keeps its old timetable in the database next to the new one, so give it a new name and list the old one and its `-dlq` in `retired`.
- `runScheduleNow` needs only the schedule's `name`, and `PgBossNotFoundError` has no `key`.
- `RetryOptions` is gone, use `QueueOptions`. `ScheduleOptions` comes from `@shivaedev/jobs/server/ScheduleOptions.ts`.
- A worker takes one job at a time instead of ten, and `batchSize` is gone. Delete it from `worker`, and delete `worker: { batchSize: 1 }` whole. To work through many quick jobs faster, raise `localConcurrency`.
- `PgBossClient` no longer lists `complete` and `fail`, and `JobTarget` is gone. A client you supply through `JobsClientFactory` can drop both methods.
- `PgBossInspection` has `unfinishedJobs(queues)` in place of `busy(queues)`: every job of these queues that is not completed or cancelled, with `due` for one that a worker can take now. `busy` was true when a job was `due` or its `state` was `"active"`.

## 0.65.0 - 2026-12-25

### Changed

- The types of the pg-boss client describe only what the package calls.

### Breaking

- Migrating a database that last ran a release before 0.61.0 no longer switches off the trigger `effect_job_changed`, which announces every job change to nobody. Migrate such a database once with 0.64.0 first.

## 0.64.0 - 2026-12-25

### Added

- The failure of a job carries `rootCause`, the message of the innermost cause, when an error wraps another. It is masked like `message`.

### Changed

- `deadLetteredCount` counts only the jobs whose original is gone and of which a copy is left, so a failed job counts once, in `failedCount`.

### Fixed

- The health of a queue counts the jobs as they are now, so a new failure and a successful retry show at once.

## 0.63.1 - 2026-12-25

### Changed

- Align published dependency requirements with the workspace.

## 0.63.0 - 2026-12-24

### Breaking

- The `pg-boss` peer moves from 12.42.1 to 12.42.2. Install `pg-boss@12.42.2`. Its schema stays at version 49, so no migration runs.

## 0.62.9 - 2026-12-24

### Changed

- Update `@shivaedev/errors` from 0.25.0 to 0.25.1.
- Update `@shivaedev/sql` from 0.72.0 to 0.72.1.

## 0.62.8 - 2026-12-24

### Changed

- Update `@shivaedev/sql` from 0.71.0 to 0.72.0.

## 0.62.7 - 2026-12-24

### Changed

- Update `@shivaedev/sql` from 0.70.1 to 0.71.0.

## 0.62.6 - 2026-12-24

### Changed

- Update `@shivaedev/errors` from 0.24.0 to 0.25.0.
- Update `@shivaedev/sql` from 0.70.0 to 0.70.1.

## 0.62.5 - 2026-12-23

### Changed

- Every line that a job's own code logs carries `job.queue` and `job.id`.

## 0.62.4 - 2026-12-23

### Changed

- Update `@shivaedev/sql` from 0.68.3 to 0.69.0.

## 0.62.3 - 2026-12-23

### Changed

- Update `@shivaedev/service` from 0.10.2 to 0.11.0.
- Update `@shivaedev/sql` from 0.68.2 to 0.68.3.

## 0.62.2 - 2026-12-23

### Changed

- Update `@shivaedev/sql` from 0.68.1 to 0.68.2.

## 0.62.1 - 2026-12-23

### Changed

- Update `@shivaedev/sql` from 0.68.0 to 0.68.1.

## 0.62.0 - 2026-12-23

### Added

- `jobModule` returns a `producer`, which gives the rest of the app the service to enqueue with, for every queue in its list and without their handlers. Write `ports: mailJobs.producer` in the registration instead of `ports: Jobs.layer({ jobs: [SendWelcome] })`.

### Changed

- the steps of `pgBossSchema()` name their errors, `PgBossError`, `SqlError` and `SchemaError`, in place of `unknown`.
- a job whose queue does not exist is refused with the name of the queue and where to list it, instead of `Error PGBOSS_QUEUE_NOT_FOUND`.

### Breaking

- `makePgBoss` takes no list of queue names. Replace `makePgBoss("app/MailJobs", [SendWelcome.name])` with `makePgBoss("app/MailJobs")`. `PgBossQueueNamesError` is gone.

## 0.61.0 - 2026-12-23

### Changed

- a worker asks the database one question less for every job.
- when the jobs of a service and the queue names in its `makePgBoss` differ, the start error names the service and says which name to add, and where. `PgBossQueueNamesError` has a new field `service`.
- Enqueueing, starting and finishing a job no longer runs a trigger that announces the change to nobody. The next migration turns the trigger off in your database and leaves it there, so that a host of the release before still starts.

### Fixed

- the line that workers log when they pause no longer blames another release when the database is away. It reads `Workers paused: another release owns the database, or the database is away`.

### Breaking

- `jobs.deleteQueue` and `jobs.unschedule` are gone. List the old queue or schedule name under `retired` in `jobModule`, and the next worker to start removes it.
- `jobs.refreshQueueStats` is gone. pg-boss refreshes the numbers of `inspection.health` by itself; use `inspection.counts` for exact ones.
- a handler's second argument no longer has `deferralCount` and `remainingBudget`. Set `expireInSeconds` on the queue, and the attempt is interrupted at its end.
- `inspection.deferred` is gone. `inspection.storedJobs` returns the waiting jobs with their `startAfter`.
- `PgBossNotFoundError` has no `operation`, because only `runScheduleNow` raises it, and its `key` is always there.
- the internal modules `server/lifecycle.ts`, `server/clientErrors.ts`, `server/acquireClient.ts` and the adapters behind the operations above are no longer importable. Provide `pgBossLayer`.
- `PgBossInspection` has no `changes` operation. Ask `busy` or one of the other reads again after a moment.
- `queueSignal`, `inspectionPlan`, `inspectionChannel` and `localInspectionChanges` are gone with their files, and a job client's database needs no `listen`. Delete what you built on them, and ask `busy` instead.

## 0.60.0 - 2026-12-23

### Changed

- A stop gives running jobs 65 seconds to finish, in place of 30, before it interrupts them. `webService` and `workerService` from `@shivaedev/deploy` give the process 75. Another host needs more than 65 too.
- The schema component leaves the upgrade and its index builds to pg-boss and opens a connection of its own for them.
- a connection that PostgreSQL ends is an error line in the log, as every other error of the pg-boss client is; before, it was a debug line.

### Fixed

- The lines that a worker logs about itself, such as `Worker ready to take jobs`, hide a secret in the log annotations it started under. Before, only the lines of a job did, unless the host masked its logs as the app host does.

### Breaking

- `pgBossLayer` takes only `connectionString`, `max` and `schema`. Delete `migrate` and `stop` from every call. An app whose `jobsLayer.ts` only passed these on deletes that file and calls `pgBossLayer({ connectionString, max })`; both may be `undefined`.
- `pgBossLayer` never installs or upgrades the queue tables, as `migrate: false` did. An app that left `migrate` out adds `pgBossSchema()` from `@shivaedev/jobs/server/schema.ts` to its migration `components`, and to those of `makePostgresTestLayer` in its tests. Without the tables, the start fails with `pg-boss is not installed`.
- `pgBossSchema` needs `PgClient` from `@effect/sql-pg/PgClient` and no longer runs on another `SqlClient`. `appDatabase`, `postgresLayer` and `makePostgresTestLayer` already provide it.
- `defineQueue` and `defineSchedule` have no `label`. Delete it: the Jobs page writes the name of the queue in words.

## 0.59.0 - 2026-12-22

### Added

- `pgBossLayer` reads `DATABASE_URL` when `connectionString` is left out, as `appHost`, `workerHost` and `appDatabase` already do. An app may delete its own `Config.Redacted("DATABASE_URL")` reads in `applicationHost.ts`, `applicationWorker.ts` and `migrateDatabase.ts`, so that the readable line also covers a missing database URL.

### Changed

- a job is tried ten times instead of four when its queue or schedule sets no `retryLimit`. The waits still start at one to two seconds and double, so a job now survives an outage of about ten minutes; before, it was lost after 7 to 14 seconds. An existing queue takes the new default at its next start, for jobs enqueued after it. A job that always fails reaches the dead-letter queue after 8 to 17 minutes. A queue that sets `retryDelay` without `retryLimit` multiplies these waits by its delay, so set both there. Fail with `PermanentFailure` when another attempt cannot help.
- an attempt that fails or reaches its deadline is logged as a warning while the job has retries left, and as an error only when it was the last one or failed with `PermanentFailure`. An alert on error lines now fires once for each job that needs someone, and no longer on the first failed attempt.
- `PgBossPayloadError` has a message that names the queue. A job that fails because its payload does not fit stores this message.

### Fixed

- A job whose stored failure cannot be read no longer hides the other jobs of its listing, and an operator can retry it. Its failure reads as `UnreadableFailure`.
- One job whose payload no longer fits its queue no longer hides the other jobs that `decodeJobs` reads.

### Breaking

- `readJobFailure(output)` takes only the output and returns `JobFailure | null`. Delete the queue argument and the `yield*`.
- `decodeJob` and `decodeJobs` return `data` as an `Option`, and no longer fail with `PgBossPayloadError`. Read the payload with `Option.match(job.data, …)`; `None` means that the stored payload no longer fits the queue's Schema.
- The service from `makePgBoss` now only acts, and `PgBossInspection` reads. For `activeJobs`, `counts`, `deadLetteredJobs`, `failedJobs`, `getJob` and `health`, write `yield* PgBossInspection` in place of `yield* Jobs` and provide `PgBossInspection.layer` with your `pgBossLayer`. Replace `jobs.inspection()` the same way.
- Import `PgBossInspection` from `@shivaedev/jobs/server/inspection/service.ts`. Replace the type `PgBossInspectionService` with `Context.Service.Shape<typeof PgBossInspection>`.
- `getJob`, `failedJobs` and `deadLetteredJobs` return the stored payload as a `Redacted` value. For decoded, masked `data`, add `.pipe(Effect.flatMap(decodeJob(queue)))` to `getJob` and `.pipe(Effect.flatMap(decodeJobs(queue)))` to the listings, both from `@shivaedev/jobs/server/decodeJobs.ts`.
- `PgBossInspection.jobs(queue)` is gone. Use `storedJobs(queue)`, or `jobs(queue)` of the testing controller in a test.
- `health` takes the queues to read. Replace `health()` with `health([QueueA, QueueB])`.
- `schedules()` lists every schedule. Delete its name and key arguments and filter the result.
- `runScheduleNow` from `@shivaedev/jobs/server/adapters/runScheduleNow.ts` takes only the schedule and yields `PgBoss`.
- Read spans are named `PgBossInspection.*`, not `PgBossInspectionReads.*`.
- The Layer from `pgBossLayer` can also fail with `Config.ConfigError`. Add it where the app names that error type.

## 0.58.0 - 2026-12-22

### Breaking

- `queue` takes only `policy`, `expireInSeconds`, `retryLimit`, `retryDelay`, `retryBackoff` and `retryDelayMax`.
  - Delete `heartbeatSeconds`, `warningQueueSize`, `deleteAfterSeconds` and `retentionSeconds`. `expireInSeconds` alone bounds an attempt. `JobContext` no longer has `heartbeatSeconds`.
  - Delete `maxDeferrals`. Every job may defer ten times.
  - Delete `partition`. The schema upgrade no longer covers partitioned queues, so before you upgrade, give such a queue a new name and list the old name in `retired`.
- `queue.policy` no longer accepts `short` or `key_strict_fifo`. Write `stately` instead, which also holds one waiting job per key and runs one job per key at a time. It does not run a key's jobs in strict order. PostgreSQL keeps the policy of a queue that exists, so give the queue a new name and list the old name in `retired`.
- `worker` takes only `batchSize` and `localConcurrency`. Delete every other option: a worker fetches again at once after a full batch and polls every two seconds. Import the `WorkerOptions` type from `@shivaedev/jobs/server/WorkerOptions.ts`.
- `enqueue` no longer takes `priority`, `group`, `deadLetter`, `singletonSeconds` or `singletonNextSlot`. Delete them. To drop duplicates, give the queue a `key` and a policy such as `singleton`; nothing replaces the time slot of `singletonSeconds`.
- A schedule no longer takes `missed`. Delete it.
- `pgBossLayer` takes only `connectionString`, `max`, `migrate`, `schema` and `stop: { timeout }`, and `connectionString` is required. Delete every other option. Delete `graceful: true` from `stop`: a stop always lets running jobs finish until the timeout.
- `PgBossClient` declares every function as required. A client from `JobsClientFactory` that lacks one no longer compiles, so implement it.

## 0.57.0 - 2026-12-22

### Breaking

- `PgBossInspection` moves from `server/inspection.ts` to `server/PgBossInspection.ts`. It loses `snapshot`, `queue` and `schemaVersion`, and the types `SnapshotQueue` and `UnfinishedJob`. Only the test controls read them. Use `jobs(queue)` for stored jobs and `health(queues)` for counts.
- `changes` of `PgBossInspection` takes no queue and signals a change in any queue. Read the queue that you watch again after each signal.

## 0.56.0 - 2026-12-22

### Changed

- A queued job starts at once in every app, also when another process enqueued it, and so does a delayed job, deferral or retry that comes due. A worker used to find it at its next poll, up to two seconds later. That poll stays as a safety net. Existing queues switch over when the first process with this version starts. Each process with a `pgBossLayer` holds one more PostgreSQL connection for this, also one that only enqueues.

### Breaking

- `queue.notify` and the `useListenNotify` option of `pgBossLayer` are gone, because both are always on. Delete `notify: true` from your queues and `useListenNotify: true` from `pgBossLayer`.
- `worker.notifyPollingIntervalSeconds` is gone, because `worker.pollingIntervalSeconds` now sets the one poll, two seconds by default. Delete it, or rename it to `pollingIntervalSeconds` if you need another interval than two seconds.

## 0.55.0 - 2026-12-22

### Changed

- `burstWhenBatchFull`, which is on by default, now also drains a backlog at `batchSize: 1`, so a worker that takes one job at a time no longer waits for its poll between jobs. A batch size of two is no longer needed for that.
- Shutdown waits at most two seconds for the closed connections to disconnect from PostgreSQL. It used to wait without a limit.

### Breaking

- The `pg-boss` peer moves from 12.40.1 to 12.42.1. Install `pg-boss@12.42.1`. Its schema moves from version 48 to 49: the first deploy runs one migration, which adds an index to the job tables, and a host in check mode reports the pg-boss component as pending until it runs. A process of the previous release that restarts after that migration refuses to start with `migrate: false`, so finish the deploy instead of restarting old processes.
- pg-boss itself now wakes a worker when a deferred or retried job comes due, so the adapter's own wake is gone. This works on queues with `queue: { notify: true }` and a client with `useListenNotify: true`. On any other queue a retry or deferral now starts at the worker's next poll, two seconds apart by default; turn both options on where a long polling interval must not delay a retry.
- `@shivaedev/jobs/server/adapters/defaultClientFactory.ts` is gone. Replace `defaultClientFactory(options)` with `new PgBoss(options)` from `pg-boss`.

## 0.54.0 - 2026-12-21

### Added

- a queue handler that fails with `PermanentFailure({ reason })` from `server/PermanentFailure.ts` fails its job on the first attempt, without its remaining retries. The job stays listed as failed with the reason, and `retry` runs it again.

## 0.53.1 - 2026-12-13

### Changed

- Update `@shivaedev/errors` from 0.21.0 to 0.21.1.
- Update `@shivaedev/sql` from 0.63.0 to 0.63.1.

## 0.53.0 - 2026-12-09

### Breaking

- The `pg-boss` peer moves from 12.40.0 to 12.40.1. Install `pg-boss@12.40.1`. Its schema stays at version 48, so no migration runs.

## 0.52.1 - 2026-12-08

### Changed

- Update `@shivaedev/errors` from 0.19.0 to 0.20.0.

## 0.52.0 - 2026-12-08

### Breaking

- `workerDiagnostics` is removed. Job registration now masks every worker log line, including attempt logs and retry wakes, so remove calls to it; to mask your own logger, use `redactingLogger` from `@shivaedev/errors/adapters/redactingLogger.ts`.

## 0.51.0 - 2026-12-08

### Breaking

- `EnqueueOptions` from `server/enqueueOptions.ts` no longer has `db`, so neither does `ScheduleOptions`. `enqueue` already joins the active SQL transaction: delete the option and enqueue inside `transact` to commit the job with the application's writes.
- `PgBossOptions` from `server/service.ts` no longer has `clientCacheKey`, and `pgBossLayer` no longer fails with `PgBossClientOptionsError`. Provide one `pgBossLayer` to every jobs Layer of the application's Layer graph; native Layer memoization gives them one client. Delete the key.
- `PgBossClientOptionsError` is removed from `server/error.ts`. Delete code that catches it.
- `installPgBossSchema` is removed from `server/schema.ts`. Put `pgBossSchema({ schema })` in the `components` of the application's migrations, or of `makePostgresTestLayer`'s migrations for test templates.
- `Jobs.layer` no longer accepts `onError`: pg-boss client errors are logged as `{ event: "pg_boss_error", message }` with secrets redacted. Delete the option and read the log instead. `PgBossLayerOptions` and `PgBossDefinition["layer"]` from `server/service.ts` drop their error-handler requirements type parameter; write `PgBossLayerOptions<Registrations>`.
- `jobModule` from `server/jobModule.ts` drops its third type parameter, the error-handler requirements. Calls that infer it need no edit.
- `AcquireClientOptions` from `server/lifecycle.ts` no longer has `clientCacheKey`, `AcquiredClient` no longer has `cacheKey` or `reused`, and `ClientEngine.acquire` no longer fails with `PgBossClientOptionsError`. The `PgBoss` service from `server/PgBoss.ts` carries `client`, `schema` and `stop`; drop `reused` where you provide it.
- `server/adapters/lifecycle.ts` is renamed `server/adapters/clientEngine.ts`, and it no longer exports `StartingClient`. Import `clientEngine` from the new path.
- `server/adapters/clientErrors.ts` moves to `server/clientErrors.ts`, and `subscribeClientErrors` is removed: `observeClientErrors` sends every client error to its one listener.
- `server/adapters/clientCache.ts`, `server/adapters/clientErrorReporter.ts` and `server/clientErrorSubscription.ts` are removed with the client cache and `onError`.
- `registerJobs` from `server/adapters/register.ts` and `registerReleasedJobs` from `server/adapters/registerReleasedJobs.ts` drop their `replaceWorkers` argument, and `pgBossDefinitionLayer` from `server/adapters/pgBossDefinitionLayer.ts` drops its error-handler requirements type parameter.
- `PgBossClient["send"]` from `server/adapters/client.ts` takes the new `ClientSendOptions`, `EnqueueOptions` plus the per-call `db`, which `ClientUpdateOptions` now extends; `transactionDb` from `server/adapters/transactionDb.ts` is typed `ClientDatabase | undefined`.

## 0.50.0 - 2026-12-08

### Breaking

- `ScheduleOptions` no longer takes `precision`. Delete `schedule: { precision: "second" }`; pg-boss sends at most one job a minute for a schedule, even when its cron expression has a seconds field.

## 0.49.2 - 2026-12-07

### Changed

- Update `@shivaedev/sql` from 0.60.1 to 0.61.0.

## 0.49.1 - 2026-12-07

### Changed

- Update `@shivaedev/sql` from 0.60.0 to 0.60.1.

## 0.49.0 - 2026-12-07

### Fixed

- The previous release did not reach npm, so this release publishes its changes.

### Breaking

- `queueSignal` from `@shivaedev/jobs/server/queueSignal.ts` is now an Effect that builds the signal on a replaying `PubSub`, instead of a function that returns one. Replace `queueSignal()` with `yield* queueSignal`, and call `changedUnsafe()` where you called `changed()`: it still publishes synchronously, so it can run inside a library callback. `revision` and `waitForChange` are unchanged.

## 0.48.2 - 2026-12-07

### Changed

- Update `@shivaedev/sql` from 0.59.0 to 0.59.1.

## 0.48.1 - 2026-12-07

### Changed

- Update `@shivaedev/sql` from 0.58.0 to 0.59.0.

## 0.48.0 - 2026-12-07

### Added

- `defineQueue` accepts `key` for the `short`, `stately`, `exclusive` and `key_strict_fifo` policies, so `enqueue` derives pg-boss's `singletonKey` from payload fields for every policy that scopes jobs by it. A `short`, `stately` or `exclusive` queue without a key still accepts a `singletonKey` send option.
- `id` and `key` parts accept `DateTime.Utc` and `DateTime.Zoned` fields. Each contributes its instant in ISO 8601 UTC, so equal instants give the same job id and singleton key whatever their zone.
- A schedule definition accepts pg-boss's `precision` in its `schedule` options. With `schedule: { precision: "second" }`, pg-boss sends a job for every second that the cron expression's seconds field names, such as every five seconds for `*/5 * * * * *`. Without it, a schedule still sends at most one job a minute.

### Breaking

- A `key_strict_fifo` queue must declare `key`, because pg-boss rejects its jobs without a `singletonKey`. Migrate by moving the field you passed as `singletonKey` in send options into the definition, such as `key: ["accountId"]`, and dropping the send option. A `key` part encodes its value as `[["accountId","string","…"]]`, so jobs already waiting under a hand-written key do not share it with new ones.
- `DefineScheduleOptions` moved from `@shivaedev/jobs/server/definition.ts` to `@shivaedev/jobs/server/defineSchedule.ts`, beside `defineSchedule`. Import the type from its new module.

## 0.47.0 - 2026-12-07

### Breaking

- The `pg-boss` peer moves from 12.38.2 to 12.40.0. Install `pg-boss@12.40.0`. Its schema moves from version 46 to 48: the first deploy runs pg-boss's two migrations, which add a column each to its `schedule` and `queue` tables, and a host in check mode reports the pg-boss component as pending until they run. pg-boss now sends scheduled jobs without its `send-it` worker. `pgBossLayer` no longer accepts `cronWorkerIntervalSeconds`, which does nothing since pg-boss 12.40; remove it from the options. `getQueue` and `getQueues` results gain `paused` and `pausedOn`, so a hand-built `QueueResult` in an application's tests sets `paused: false` and `pausedOn: null`.

## 0.46.2 - 2026-12-07

### Changed

- Update `@shivaedev/sql` from 0.57.0 to 0.58.0.

## 0.46.1 - 2026-12-06

### Changed

- Update `@shivaedev/errors` from 0.15.0 to 0.15.1.
- Update `@shivaedev/service` from 0.9.2 to 0.9.3.
- Update `@shivaedev/sql` from 0.56.0 to 0.57.0.

## 0.46.0 - 2026-11-22

### Added

- a jobs Layer logs `Worker ready to take jobs` once its workers fetch: at startup without `WorkerRelease`, and the first time its release owns the database with it. Pausing and resuming for a release logs no second line, a Layer with only queue definitions logs none, and Layers that share one client log it once between them: it is logged once per client, whichever host builds the Layer.
- `activeJobs(queue, { limit, cursor? })` on the jobs service and `PgBossInspection` lists a queue's running jobs, oldest start first and paged like `failedJobs`. Each `ActiveJob` from `@shivaedev/jobs/server/health.ts` carries `id`, `queue`, `attempt`, `startedOn`, `deadline` (its start plus `expireInSeconds`) and `timeLeft`, a `Duration` measured against PostgreSQL's clock in the same query and negative once the deadline has passed. It reads no payload.

### Breaking

- `PgBossService` and `PgBossInspectionService` from `@shivaedev/jobs/server/service.ts` and `@shivaedev/jobs/server/inspection.ts` now require `activeJobs`. An object that implements either type itself, such as a test fake, adds `activeJobs: (queue: { name }, options: JobPageOptions) => Effect<JobPage<ActiveJob>, PgBossError | PgBossPayloadError | SchemaError>`. Services built by `makePgBoss` and `PgBossInspection.layer` already provide it.

## 0.45.1 - 2026-11-21

### Changed

- Update `@shivaedev/errors` from 0.14.1 to 0.15.0.

## 0.45.0 - 2026-11-21

### Added

- A worker logs each job attempt that fails or reaches its deadline as one error-level line, so an application no longer wraps its handlers to see failed or timed-out jobs. A failed attempt, including a payload that fails to decode, logs `Job attempt failed` with its failure as the cause, passed through the errors package's diagnostic redaction. An attempt that times out logs `Job attempt hit its <expireInSeconds>s deadline`: an attempt stopped at its deadline, whichever of the worker's deadline and pg-boss's batch timeout fires first, a claimed job whose window had already passed, and each job its batch leaves to pg-boss's expiry once pg-boss ends its claim after its window has passed on PostgreSQL's clock. Each line carries the `job.queue`, `job.id` and `job.attempt` annotations of the job span and `job.outcome`, which is `failed` or `deadline`, and an attempt logs at most one. A success, a `RetryAt` deferral, an abort of the job's signal before its window has passed and an interruption by shutdown or a drain timeout log no such line. Applications that already log failures in a handler wrapper can delete that wrapper or expect a second line.

## 0.44.1 - 2026-11-21

### Changed

- Update `@shivaedev/sql` from 0.54.0 to 0.55.0.

## 0.44.0 - 2026-11-21

### Breaking

- import from `@shivaedev/jobs/server/clientErrorSubscription.ts` instead of `@shivaedev/jobs/server/adapters/clientErrorSubscription.ts`, which moved out of `adapters/`.
- import from `@shivaedev/jobs/server/inspectionLayer.ts` instead of `@shivaedev/jobs/server/adapters/inspectionLayer.ts`, which moved out of `adapters/`.
- import from `@shivaedev/jobs/server/inspectionPlan.ts` instead of `@shivaedev/jobs/server/adapters/inspectionPlan.ts`, which moved out of `adapters/`.
- import from `@shivaedev/jobs/server/localInspectionChanges.ts` instead of `@shivaedev/jobs/server/adapters/localInspectionChanges.ts`, which moved out of `adapters/`.
- import from `@shivaedev/jobs/server/operationsLayer.ts` instead of `@shivaedev/jobs/server/adapters/operationsLayer.ts`, which moved out of `adapters/`.
- import from `@shivaedev/jobs/server/pgBossSchemaStatus.ts` instead of `@shivaedev/jobs/server/adapters/pgBossSchemaStatus.ts`, which moved out of `adapters/`.
- import from `@shivaedev/jobs/server/queueSignal.ts` instead of `@shivaedev/jobs/server/adapters/queueSignal.ts`, which moved out of `adapters/`.

## 0.43.2 - 2026-11-20

### Changed

- Update `@shivaedev/errors` from 0.14.0 to 0.14.1.
- Update `@shivaedev/sql` from 0.52.0 to 0.53.0.

## 0.43.1 - 2026-11-20

### Changed

- Update `@shivaedev/errors` from 0.13.1 to 0.14.0.
- Update `@shivaedev/sql` from 0.51.0 to 0.52.0.

## 0.43.0 - 2026-11-20

### Added

- `JobsClientFactory` from `@shivaedev/jobs/server/JobsClientFactory.ts` is the Context service that `pgBossLayer` constructs its pg-boss client with. Its default is `defaultClientFactory`, so production code provides nothing; a test provides `Layer.succeed(JobsClientFactory, testing.clientFactory)` once where a runtime's jobs Layers are built.

### Changed

- Require Effect 4.1.4 and its matching platform packages.

### Breaking

- `pgBossLayer` no longer accepts a `clientFactory` option, and `PgBossOptions` no longer has that field. Move the factory into a Layer: change `pgBossLayer({ clientFactory: testing.clientFactory, connectionString })` to `pgBossLayer({ connectionString }).pipe(Layer.provide(Layer.succeed(JobsClientFactory, testing.clientFactory)))`, or provide that Layer around the application Layer that builds `pgBossLayer`. An application that kept its own client-factory service, such as the starter's former `app/JobsClientFactory` in `src/server/JobsClientFactory.ts`, deletes it, imports `JobsClientFactory` from `@shivaedev/jobs/server/JobsClientFactory.ts` in its tests, and builds `pgBossLayer` without reading the factory itself; its `replacements` Layer must reach the Layer that builds `pgBossLayer`.

## 0.42.5 - 2026-11-19

### Changed

- Update `@shivaedev/errors` from 0.12.0 to 0.13.0.
- Update `@shivaedev/sql` from 0.49.0 to 0.50.0.

## 0.42.4 - 2026-11-18

### Changed

- Update `@shivaedev/sql` from 0.48.0 to 0.49.0.

## 0.42.3 - 2026-11-18

### Changed

- Update `@shivaedev/sql` from 0.47.0 to 0.48.0.

## 0.42.2 - 2026-11-11

### Changed

- `PgBossError` and `PgBossPayloadError` state `isRetryable` as `false`, so they are infrastructure failures that no operation declares.

## 0.42.1 - 2026-11-08

### Changed

- Update `@shivaedev/errors` from 0.10.1 to 0.11.0.

## 0.42.0 - 2026-11-08

### Changed

- invalid `maxDeferrals` declarations now fail with the same message when a jobs Layer is built, rather than while `defineQueue` or `defineSchedule` is called.

### Breaking

- the pg-boss client types, retry wake helper and client error observer moved from `server/client.ts`, `server/retryWake.ts` and `server/clientErrors.ts` into `server/adapters/`. Update internal adapter imports accordingly; callers typing a custom client factory can derive its type from `PgBossOptions["clientFactory"]` in `server/service.ts`.

## 0.41.4 - 2026-11-07

### Changed

- Update `@shivaedev/sql` from 0.46.2 to 0.46.3.

## 0.41.3 - 2026-11-07

### Changed

- Update `@shivaedev/service` from 0.8.1 to 0.8.2.
- Update `@shivaedev/sql` from 0.46.1 to 0.46.2.

## 0.41.2 - 2026-11-07

### Changed

- Update `@shivaedev/errors` from 0.10.0 to 0.10.1.
- Update `@shivaedev/service` from 0.8.0 to 0.8.1.
- Update `@shivaedev/sql` from 0.46.0 to 0.46.1.

## 0.41.1 - 2026-11-07

### Changed

- Update `@shivaedev/sql` from 0.45.0 to 0.46.0.

## 0.41.0 - 2026-11-06

### Added

- Run a registered schedule immediately through `runScheduleNow` using its normal queue and handler while preserving its timetable.

## 0.40.1 - 2026-11-06

### Changed

- Update `@shivaedev/sql` from 0.43.0 to 0.44.0.

## 0.40.0 - 2026-11-05

### Changed

- Provide job storage and inspection services through the existing jobs and inspection Layers. Operations yield their dependencies and emit service operation spans while preserving caller payload context and SQL transaction participation.

### Breaking

- Replace direct imports of `PgBossOperations`, `PgBossInitialization`, `initializeJobs`, `initializeInspection`, `makeService`, `enqueueFor`, `jobControl`, `jobListings` and `server/operations/*` with `makePgBoss` from `server/service.ts` and its Layer-bound methods. Use `jobs.inspection()` or the existing `PgBossInspection.layer` for typed inspection instead of the client-taking `inspection`, `inspectionReads`, `inspectionJobs` and `inspectionSnapshot` adapter helpers, which now expose storage reads. The low-level storage service now lives at `server/services/operations/service.ts` and accepts encoded data; its shape is not the typed jobs facade.
- Import registration and definition Layer bridges from `server/adapters/register.ts`, `server/adapters/registerReleasedJobs.ts` and `server/adapters/pgBossDefinitionLayer.ts`. Registration reads its Effect context and scope from the environment; remove those arguments and provide worker services and `PgBoss` in the environment. `registerWorker` also reads its scope from the environment. `runQueueWorker` yields `PgBoss`; remove its client and schema arguments. Move direct `ensureQueue`, `countsFor` and `healthFor` imports to `server/adapters/`. `runSchemaPlan` is now an Effect that yields `SchemaConnection`; provide the reserved SQL connection through that service instead of passing a connection and runner.

## 0.39.0 - 2026-11-05

### Breaking

- Require Effect 4.1.0 and its matching companion packages. Move `effect`, `@effect/platform-node`, `@effect/platform-node-shared`, `@effect/sql-pg`, `@effect/sql-sqlite-node`, `@effect/atom-react` and `@effect/vitest` to exactly 4.1.0 together.

## 0.38.0 - 2026-11-05

### Breaking

- Replace `server/internal/` with `server/` in module imports.

## 0.37.1 - 2026-11-05

### Changed

- Update `@shivaedev/sql` from 0.40.0 to 0.41.0.

## 0.37.0 - 2026-11-04

### Breaking

- Requires the catalog-compatible `@effect/sql-pg` peer to compile shared keyset fragments through the existing pg-boss connection. Consumers must install `@effect/sql-pg` alongside `@shivaedev/jobs`, `pg-boss` and `effect`.

## 0.36.0 - 2026-11-04

### Added

- Advance inspection change revisions immediately after local deferral settlement, before workers continue their batch.

### Changed

- Require Effect 4.0.7 and its matching companion packages. Install the 4.0.7 Effect stack together.

### Breaking

- Move `makePgBossTesting`, `testRetryPolicy`, `linkedWorkerSpans` and their types from `@shivaedev/jobs/server/testing.ts` to `@shivaedev/test-kits/jobs/testing.ts`. Import `PgBossTestingError` and `PgBossWaitError` from `@shivaedev/test-kits/jobs/error.ts` instead of jobs’ error module. Add test-kits as a development dependency; jobs no longer exports testing infrastructure.

## 0.35.1 - 2026-11-04

### Changed

- Update `@shivaedev/sql` from 0.37.0 to 0.38.0.

## 0.35.0 - 2026-11-04

### Breaking

- TypeScript source exports now use `@shivaedev/source` instead of `source`. Replace `source` with `@shivaedev/source` in Node `--conditions`, TypeScript `customConditions`, and Vite/Vitest `resolve.conditions`. Bare `source` selects built JavaScript; no compatibility alias is provided.

## 0.34.0 - 2026-11-04

### Breaking

- Testing controller wait budgets now use the caller's Effect clock. Stories on TestClock must fork waits and advance their clock to test a timeout; applications using the default clock keep wall-time budgets.

## 0.33.0 - 2026-11-03

### Added

- Testing controllers accept a native Effect TestClock and expose `timePasses` to advance PostgreSQL job time, wake due RetryAt jobs and wait for their settlement.

### Fixed

- Advance the testing controller's revision when a job's deferral commits, before the next job in its batch runs, without waiting for PostgreSQL notifications.

## 0.32.0 - 2026-11-03

### Added

- Expose `PgBossInspection` for stored jobs, deferrals, expiry, queue diagnostics and scoped PostgreSQL queue-change signals. Jobs runtimes also expose the service through `inspection()`.
- Refresh cached queue statistics through `testing.refreshQueueStats(queue?)` before reading health.
- Read and await jobs with null payloads through `testing.jobs({ name, schema: Schema.Null })` and `testing.untilJob`.
- Queues accept `id: ["field", ...]` to derive deterministic UUIDs from the queue name and typed scalar payload parts. Repeated parts deduplicate while pg-boss retains the job. Enqueueing rejects conflicting IDs owned by a queue definition.

### Changed

- The testing controller reads through inspection and waits on committed queue changes, including work done by another client, without production testing hooks or private settlement spies.

### Fixed

- Apply testing expiry controls to triggered schedule runs.

### Breaking

- Import `SnapshotQueue` and `UnfinishedJob` from `@shivaedev/jobs/server/inspection.ts` instead of `server/testing.ts`.
- Remove `__test__enableSpies` from client options. Replace `EngineClient.getSpy` waits with inspection `changes()`. Replace `getJobById(name, id)` with `storedJobs({ name }, { id })`, taking the first result; missing jobs return an empty array.
- `testing.trigger(schedule)` returns the run ID, or null when pg-boss suppresses the send, instead of void. Consumers that require an `Effect<void>` should apply `Effect.asVoid` to the result.
- Replace singleton `key: (payload) => string` callbacks with `key: ["field", ...]`, naming required string, number, boolean or null fields in the decoded payload schema. Use `key: []` for a queue-wide singleton key. To preserve application-specific normalization, put the normalized value in a payload field and name it as a part. Derived singleton key strings use typed tuples; drain existing singleton work before switching producers and workers together so old and new keys do not run concurrently.

## 0.31.0 - 2026-11-03

### Added

- Expose `readJobFailure` to read direct or wrapped pg-boss failures as sanitized `JobFailure | null` values, failing with `PgBossPayloadError` for invalid stored output.
- `linkedWorkerSpans(sender, spans)` in jobs testing returns recorded pg-boss worker spans linked to the sender's trace and span IDs, including retry attempts.
- Add `unschedule`, `deleteQueue` and `refreshQueueStats` to the jobs service so applications can administer queues through their owned client. Missing queues and schedule registrations fail with `PgBossNotFoundError`; engine failures retain the operation in `PgBossError`.
- Queues and schedules accept display labels, and queues declare subject columns whose fields come from the decoded payload schema.
- `jobModule` derives a module's queue declarations and worker Layer from its registrations.

### Fixed

- Share the failure readout across job details, failed listings and dead-letter source failures, preserving native timeout messages and tags while redacting secrets and removing diagnostic fields.
- Keep testing expiry failures in the Effect error channel as `PgBossTestingError`, with the original failure and queue retained.
- The pg-boss schema readiness check reports missing deferral tables, cleanup indexes, functions and triggers even when the pg-boss version is current. Its pending detail names the missing artifacts.
- Release the jobs engine client when acquisition is interrupted, including pending shared-client acquisitions. Keep the client alive until its final owning Scope closes.
- Log a tagged shutdown error when cleanup after a failed startup also fails, while preserving the startup error for callers.
- Preserve job module queue payload schemas and their Effect service requirements when composing queue inventories.

### Breaking

- Public declarations use jobs-owned types, including adapter and testing signatures. Replace pg-boss `WorkOptions`, `SendOptions`, `ScheduleOptions`, `ConstructorOptions`, `StopOptions`, `FindJobsOptions` and `JobWithMetadata` annotations with `WorkerOptions` from `@shivaedev/jobs/server/workerOptions.ts`, `EnqueueOptions` and `ScheduleOptions` from `@shivaedev/jobs/server/enqueueOptions.ts`, `ClientOptions` and `StopOptions` from `@shivaedev/jobs/server/clientOptions.ts`, `JobReadOptions` from `@shivaedev/jobs/server/client.ts`, and `Job` from `@shivaedev/jobs/server/job.ts`. `JobState` is declared in `@shivaedev/jobs/server/job.ts`; job reads explicitly allow null `startedOn` and `output` values, which callers must handle before dereferencing. Database adapters use `ClientDatabase` from `@shivaedev/jobs/server/ClientDatabase.ts`; decode their unknown row values before use.
- Move `QueueOptions` and `QueuePolicy` imports from `@shivaedev/jobs/server/definition.ts` to `@shivaedev/jobs/server/queueOptions.ts`. The previous module no longer exports those names. Move `batchHandler` imports from `@shivaedev/jobs/server/internal/batchHandler.ts` to its engine adapter at `@shivaedev/jobs/server/adapters/batchHandler.ts`.
- `defaultClientFactory` returns the jobs-owned `EngineClient` contract from `@shivaedev/jobs/server/engineClient.ts`. Code needing additional engine methods must own a pg-boss client in its custom factory. Constructor OpenTelemetry options support `enabled` and `propagateContext`; configure custom OpenTelemetry providers on the client inside that factory.
- Import `defaultClientFactory` from `@shivaedev/jobs/server/adapters/defaultClientFactory.ts` instead of `@shivaedev/jobs/server/defaultClientFactory.ts`. Its signature and the public jobs types are unchanged.

## 0.30.0 - 2026-11-02

### Fixed

- Wake idle workers when `RetryAt` deferrals become due, without waiting for the polling backstop. Retry and deferral wakes account for differences between the runtime and PostgreSQL clocks.

### Breaking

- Job registrations require complete queue definitions, queue workers or scheduled workers. Reusable collections retain service requirements in the jobs Layer instead of erasing them. Replace tag-only registrations with `defineQueue`, `.handle` or `.run` results. Replace broad `JobRegistration[]` annotations with `satisfies readonly JobRegistration[]` or `readonly JobRegistration<Services>[]`, naming the union of handler, payload-decoding and scheduled-effect services.
- `waitForIdle` discovers all registered job queues, including producer-only definitions, and waits for ready and active work across clients. Consumers that previously ignored ready jobs without local workers must run a worker for those jobs or leave them scheduled for the future before settling.
- `UnfinishedJob.state` includes `deferred`. Handle this state when reading `snapshot(queues)`: a future `RetryAt` deferral reads as `deferred`, while a due deferral or a retry after a failure reads as `retry`.
- Queue and scheduled workers now fail Layer acquisition with a registration `PgBossError` when `worker.perJobResults` or `worker.transactional` is `true`. Omit these options or set them to `false`; the adapter owns per-job settlement and does not pass a pg-boss transaction client to handlers. Consumers needing pg-boss's result-array or transactional callback contracts must register those workers through pg-boss directly.

## 0.29.2 - 2026-11-02

### Fixed

- Bound worker shutdown drain by `stop.timeout` (30 seconds by default). Workers drain concurrently, interrupt in-flight Effects at the timeout and log a warning for each registration that times out. Work that finishes within the timeout completes normally.
- Tie `onError` callbacks to the jobs Layer's lifetime. Closing the Layer interrupts pending callbacks and waits for them to end before release completes; callbacks that finish before shutdown behave as before.
- Redact scheduled worker logs using the same diagnostic policy as queue workers. Job details sanitize stored failure output and source failure output through the same schema as job listings, including native pg-boss timeout records.
- Fail the scope coordinating a worker release with the original cause when heartbeat or ownership polling retries are exhausted, and stop registered jobs workers before removing the release lease. Application-host workers can no longer keep fetching after their release coordinator fails.

## 0.29.1 - 2026-11-01

### Changed

- Update `@shivaedev/sql` from 0.30.0 to 0.31.0.

## 0.29.0 - 2026-11-01

### Added

- Expose `retryCount` and `deferralCount` on queue handlers' `JobContext` so `RetryAt` backoff can grow without application storage.
- Add `makePgBossTesting().runDueNow(queue)` to make delayed sends, native retries and deferrals due now and wake local workers. `waitForIdle` excludes future jobs.

### Breaking

- Queue handlers read Platform's durable deferral counter before each attempt, including handlers that never defer. If a deployment uses `migrate: false` with only pg-boss's native schema installed, run `installPgBossSchema` or apply the `pgBossSchema` migration component before starting its workers.

## 0.28.3 - 2026-11-01

### Changed

- Update `@shivaedev/sql` from 0.29.0 to 0.30.0.

## 0.28.2 - 2026-10-31

### Changed

- Update `@shivaedev/sql` from 0.28.0 to 0.29.0.

## 0.28.1 - 2026-10-31

### Changed

- Update `@shivaedev/errors` from 0.3.0 to 0.4.0.

## 0.28.0 - 2026-10-31

### Added

- Expose native PostgreSQL `connectionTTL`, `idleTimeout` and `minConnections` through the SQL layer and application host, and `idleTimeoutMillis` and `maxLifetimeSeconds` through the jobs layer.

### Fixed

- Application and jobs pools recycle connections after ten minutes and close idle connections after one minute by default, returning backend memory after heavy queries. Application change listeners renew their reserved connection and resynchronize subscribers across renewal.

## 0.27.0 - 2026-10-31

### Added

- Jobs Layers accept `retired` queue names, deleting their queues and schedules before registering current workers once the database release is active. Dead-letter queues remain unless explicitly retired. Custom clients can expose native `deleteQueue` and `unschedule` capabilities.
- Jobs health accepts explicit queue names. Jobs admin pages use their declared names for health and accept a browser-safe `{ name }` entry for schedules registered only by a worker, with null payloads for their runs.

## 0.26.0 - 2026-10-31

### Added

- Jobs dead-letter entries and admin Jobs RPC responses carry `sourceQueue`, the name of the original queue.
- The testing controller's `untilJob(queue, id, state)` waits on the controller's change signal until a job reaches a state and returns it with its data decoded through the queue's Schema.
- The testing controller's `fetchesPass(queue, n)` completes once `n` worker fetches on the queue that began after the wait have finished, so a story can show a job stayed untaken without sleeping.
- Both waits give up after `within` (default 20 seconds of wall time, unaffected by a `TestClock`) with `PgBossWaitError`, whose message names what the wait expected and what it last saw.
- Jobs encode and decode durable payloads through Effect's JSON codec, so native `Schema.Redacted` fields reach workers with their real values.

### Changed

- The testing controller's `waitForChange` also wakes after each worker fetch that claims nothing, so a kit waiting on it re-reads once per poll.
- Generated starters import schedule definitions and the default queue client factory from their defining modules.

### Fixed

- Report ambient runtime workarounds in core code: runners over Clock, Config and Random, unsafe clock reads, cryptographic randomness, performance time, process state and scheduling. Entry points, tool configs, adapters and test-support retain their boundary role for these checks.
- Run pg-boss callbacks through adapters that capture the worker Layer's Effect context, preserving application services in job handlers.
- Keep a claimed job running until its translated expiry deadline when the host timer wakes early, including deadlines with fractional milliseconds from PostgreSQL.
- Successful jobs clear their dead-letter copies in the completion transaction. Copies of unretried jobs and failed retries remain listed. Schema installation also clears copies whose retained source already completed.
- Job inspection and worker logs mask native `Redacted` values and fields recognized by the errors package's sensitive-key policy. The admin Jobs page carries masked inspection data over RPC without re-encoding it through the payload schema.
- Report exported type aliases of imports, value aliases with `typeof` annotations or local const chains, object facades and unchanged forwarding functions, with repairs naming their defining modules. Keep wrappers that transform inputs, add steps, supply defaults or declare overloads.

### Breaking

- Repositories upgrading Quality must repair the newly reported ambient access or record existing adoption debt with `quality baseline write --rule biome/plugin`, then lower it as repairs land.
- `createApp` reads secret bytes from Effect's Crypto service. Applications embedding this Effect must provide `Crypto.Crypto`, for example with `NodeServices.layer` or `NodeCrypto.layer` from `@effect/platform-node`. The create-app command already provides it.
- The pg-boss testing-expiration bridge moved from `@shivaedev/jobs/server/internal/testingExpirations.ts` to `@shivaedev/jobs/server/adapters/testingExpirations.ts`. Consumers importing that internal path must import the adapter path instead.
- Consumers constructing `DeadLetteredJob` values or admin dead-letter responses must supply `sourceQueue`. Applications using `migrate: false` must run `installPgBossSchema` during upgrade to install the completion trigger.
- Jobs `getJob`, `failedJobs` and `deadLetteredJobs`, and admin Jobs RPC results, now return masked `data: unknown` instead of a typed worker payload. Consumers must treat this as diagnostic data and narrow it before reading fields; obtain operational payloads in queue handlers. Admin RPC no longer applies the queue's payload encoding or requires its encoding services for results.
- Quality: the gate now rejects imported second names even when they use type aliases, value annotations, object facades or forwarding functions. Import from the defining module and remove the second name; existing facade debt can be recorded at adoption. Import `USAGE` from `cli/messages.ts` instead of `cli/args.ts`.
- Jobs: import `defaultClientFactory` from `@shivaedev/jobs/server/defaultClientFactory.ts` instead of `server/client.ts`. Import `defineSchedule` from `@shivaedev/jobs/server/defineSchedule.ts` instead of `server/definition.ts`. The removed `server/internal/nativeClient.ts` and `server/internal/scheduleDefinition.ts` exports migrate to those same modules as `defaultClientFactory` and `defineSchedule`. The default factory now exposes its native pg-boss return type; type custom factory mocks against `PgBossClient` or `PgBossClientFactory` from `server/client.ts`.
- React: import `resumeSignal`, `ResumeOptions`, `ResumeSource` and `ResumeWindow` from `@shivaedev/contract/resume.ts`; `@shivaedev/react/resumeSignal.ts` is removed.
- Work Board: import `Identity` from `path/Identity.ts`, view state helpers from `browser/views/state.ts`, `isMarkdown` from `path/isMarkdown.ts`, and `processes` from `server/processOwnership.ts`. The forwarding `server/views/state.ts` and `server/integration/processes.ts` modules are removed. Replace the removed `attention` facade with imports of `managedRequestReceipt` from `server/attention/managedRequestReceipt.ts`, `attentionProjection` from `server/attention/projection.ts`, and `RequestReceipt` from `attention/RequestReceipt.ts`. Replace the removed `publication` facade with direct imports from `server/responses/publicationDirectory.ts`. Import `Changes` from `server/files/changes.ts`, `MarkdownFile` from `server/files/list.ts`, `Snapshot` from `server/search/snapshot.ts`, metadata document/model/diagnostic/parsed types from `integration/metadata.ts`, `InboxProjection` from `browser/views/schema.ts` instead of `AttentionProjection`, `SourceFailure` from `diagnostics/source.ts`, and `WorkspaceOptions` from `server/workspace.ts` instead of the integration facades. Metadata types are also removed from `server/metadata/model.ts` and `server/metadata/parse.ts`; import them from `integration/metadata.ts`.
- Work Fleet: import `WAIT_EXIT`, `WaitState`, `WaitOutcome` and `settled` from `host/waitOutcome.ts` instead of `host/wait.ts`; import `fleetRecords` from `fleetRecords.ts` instead of `operations.ts`.

## 0.25.0 - 2026-10-31

### Fixed

- Measure claimed-job expiry, remaining budgets and interrupted-batch settlement waits against PostgreSQL time, independent of the runtime clock's date.
- Include the original failure's tag and redacted message in settle errors.

### Breaking

- Worker clients must expose `getDb()` so jobs can read their PostgreSQL clock once per batch. Custom client factories must supply it; producer-only clients are unchanged.
- `jobContext(job, deadline)` now requires a deadline in runtime Clock milliseconds. Callers constructing contexts must first measure the remaining expiry against the database clock, then add that duration to the runtime Clock time.

## 0.24.0 - 2026-10-31

### Added

- `makePgBoss(identifier, queueNames)` accepts names from a browser-safe module shared with queue definitions and client filters. Each jobs Layer checks that its queue and schedule registrations match the declaration, and fails boot with `PgBossQueueNamesError` listing missing and unexpected names.

### Changed

- Generated applications validate server queue registrations against the shared browser-safe declarations used by the admin Jobs page.

### Fixed

- `RemoteHttpError` carries a readable message naming the status, method, host and path without query strings, headers or bodies.
- Failed jobs record the error message or a summary of its fields with sensitive values redacted, beside the error tag.

### Breaking

- Jobs Layers include `PgBossQueueNamesError` in their typed startup errors. Consumers with explicit error unions must add this error or handle its tag. Existing services that omit the optional name declaration keep their registration behavior.

## 0.23.2 - 2026-10-30

### Changed

- Release with updated workspace dependencies.

## 0.23.1 - 2026-10-30

### Changed

- Release with updated workspace dependencies.

## 0.23.0 - 2026-10-30

### Added

- Export modules under `internal/` in `contract` and `react` and `server/internal/` in `jobs` through the existing `.ts` wildcard, so consumers can import those modules directly by their file paths.
- Jobs services share one scoped pg-boss client through the Effect environment. Registration, worker and producer Layers use the same connection and pool settings.
- Service definitions accept marked generic methods alongside declared dependencies. Generic signatures retain their caller requirements unchanged; initialization can capture declared dependencies as private state.

### Fixed

- Retry wake-up reads run within the worker scope and log redacted failures without failing other jobs in the batch or spending their retries.
- Default pg-boss client error logs redact secrets in messages through `@shivaedev/errors`.
- Keep job batches, handler timeouts, retry wakeups and client error callbacks in the Layer's captured Effect environment, preserving worker logging context, Clock and scoped interruption while allowing native graceful stop to drain active handlers.
- Retry queue creation deadlocks with an Effect Schedule, and report RetryAt settlement failures as typed PgBossError failures.
- Decode schema inspection and index recovery rows before using them.

### Breaking

- Jobs handler failures persist only `JobFailure` (`_tag` and a redacted `message`); failed and dead-letter listings and admin job responses expose that shape or `null`. Consumers can import the shared `JobFailure` Schema from `@shivaedev/jobs/JobFailure.ts` and must read these fields instead of arbitrary error properties, stacks or causes. Older and native pg-boss failures without a tag decode with `_tag: "Error"`, and their messages are redacted when read; outputs without a string message fail decoding.
- Jobs listings reject invalid page limits and cursors with `SchemaError`; consumers must handle it alongside `PgBossError` and `PgBossPayloadError`. Admin listings report these inputs as `BadRequest`; clients must handle that rejection instead of `JobsUnavailable`.
- Custom `PgBossClient` implementations must honor pg-boss's `offWork(name, { id, wait })` options. Scoped workers now unregister their own registration and drain its active batch before releasing handler services, including when Layers share a cached client. Forward these options to native pg-boss; the default client needs no migration.
- Move connection, pool, client factory, cache key and stop options from each `Jobs.layer` call into one `pgBossLayer` from `@shivaedev/jobs/server/service.ts`. Supply `connectionString` as `Redacted<string>` and provide that Layer to the merged jobs services. Keep only `jobs` and `onError` in `Jobs.layer`.
- Call `jobs.health()` instead of yielding `jobs.health`. Custom jobs service implementations must expose health as a method. Admin's built-in jobs handlers call the method automatically. Jobs services passed to webhook routes and enqueue helpers must also implement the new method shape.

## 0.22.1 - 2026-10-30

### Changed

- Require Effect 4.0.6 and align the Effect companion package peers and generated starter catalog to the same exact release. Install the 4.0.6 Effect stack together.

### Fixed

- Register hosted RPC cache-control handling through Effect 4.0.6's request-scoped pre-response API so responses keep `private, no-store`.
- Accept native RPC's `application/x-ndjson` media type while preserving `application/ndjson` callers at the transport guard.
- Keep subscriptions open after their HTTP request body completes; closing the socket still cancels them.

## 0.22.0 - 2026-10-28

### Added

- Register schedule definitions beside queues on the admin Jobs page, with null payloads in failed runs, dead-letter listings and job lookups. Pages with no queues can register handlers and serve health.
- Read stored jobs with null payload schemas through the jobs service without changing queue payload validation.
- Show an empty state in the starter Jobs view when no queues or schedules are registered.

## 0.21.0 - 2026-10-27

### Added

- List registered schedules with `makePgBossTesting().schedules()` and enqueue an immediate run of a registered schedule with `trigger(schedule)`.

### Fixed

- Retry wakes wait until the persisted backoff deadline even when a host timer fires early.

### Breaking

- Enqueue inside a provided SQL client's transaction now commits and rolls back with that transaction through pg-boss's per-call database adapter. To retain independent enqueueing, call enqueue after the application transaction returns and handle its failure separately. Outside a transaction, behavior is unchanged.

## 0.20.0 - 2026-10-27

### Breaking

- Rename `@shivaedev/effect-pg-boss` to `@shivaedev/jobs`. Change dependency declarations and imports from `@shivaedev/effect-pg-boss/...` to `@shivaedev/jobs/...`; module paths inside the package are unchanged.

## 0.19.0 - 2026-10-25

### Added

- `@shivaedev/admin` provides a query-only Jobs page with explicitly registered queues, payload codecs, health, counts, paginated failed and dead-lettered jobs, and job lookup through the protected admin RPC group. Jobs failures remain declared and do not prevent other pages from serving requests.
- `@shivaedev/effect-pg-boss` job reads accept a queue's name and payload Schema without requiring its worker configuration.

## 0.18.2 - 2026-10-25

### Changed

- Release with updated workspace dependencies.

## 0.18.1 - 2026-10-25

### Changed

- Release with updated workspace dependencies.

## 0.18.0 - 2026-10-25

### Added

- effect-sql records the database release after successful migrations and coordinates worker drain with typed PostgreSQL heartbeat rows.
- effect-pg-boss pauses fetching while the database belongs to another release, finishes active jobs, and resumes when its release owns the database again.
- Platform migration options accept an optional `release` for deployment migration and worker readiness.
- Generated workers step aside for a newer release and drain on SIGTERM, with queue expiry, stop timeout and Railway draining configured together.

## 0.17.0 - 2026-10-25

### Added

- `expireIn(queue, duration)` on the testing controller gives subsequently sent jobs a time budget using an Effect duration.

### Fixed

- A job interrupted at its deadline no longer stops its worker from fetching its retry. Interrupted batches return successfully after pg-boss settles their claims. Settlement reads back off and stop one second after the latest fetched deadline; if settlement cannot be observed, the callback fails with a logged `PgBossError` (`operation: "settle"`).

## 0.16.4 - 2026-10-25

### Changed

- Release with updated workspace dependencies.

## 0.16.3 - 2026-10-25

### Changed

- Release with updated workspace dependencies.

## 0.16.2 - 2026-10-25

### Changed

- Release with updated workspace dependencies.

## 0.16.1 - 2026-10-25

### Changed

- Release with updated workspace dependencies.

## 0.16.0 - 2026-10-25

### Added

- Migration options accept schema components beside the numbered loader. Components apply after the ledger commits and report pending work through the same readiness check and host wait loop.
- `pgBossSchema` registers pg-boss installation and upgrades as a schema component, reporting the schema's installed and required versions.

### Changed

- Generated apps migrate pg-boss through their migration list and start producers and workers with schema migration disabled.
- Shared client keys reject different pg-boss constructor settings with `PgBossClientOptionsError`, which names the key and differing options before another client is constructed. Equal settings still share one reference-counted client.

### Fixed

- Migration-step controllers capture schema-component services when constructed, keeping subsequent migration calls free of external service requirements.

## 0.15.3 - 2026-10-24

### Changed

- Require Effect and its companion packages at exactly 4.0.5. Generated applications use the same versions.

## 0.15.2 - 2026-10-21

### Changed

- Require pg-boss 12.38.0 and generate applications with the matching @pg-boss/dashboard 1.12.0.

### Fixed

- Support schema 46 in the PostgreSQL expiry test controls, preserving native supervision and dead lettering.

## 0.15.1 - 2026-10-20

### Fixed

- Wait for PostgreSQL transports to disconnect when the default or testing jobs client closes, so its owning scope finishes cleanup before an isolated application database is dropped.

## 0.15.0 - 2026-10-19

### Added

- The testing controller reads the unfinished jobs of several queues in one consistent snapshot with `snapshot(queues)`: created, retry, active and failed jobs with their queue, state, start-after time and decoded data, leaving completed jobs out and undecoded.
- The testing controller's `waitForIdle` completes when its local workers hold no job in flight and none of their queues has a job ready to fetch. Jobs that start later do not hold it open, and it reads nothing while a fetched batch is still running, so a story kit settles with one read per idle.

### Fixed

- `waitForChange` no longer resumes at once when a waiter that a change resumed waits again in the same step; it waits for the next change.

## 0.14.0 - 2026-10-19

### Added

- The jobs service lists a queue's failed jobs with `failedJobs(queue, { limit, cursor })` and the jobs in its dead-letter queue with `deadLetteredJobs(queue, { limit, cursor })`, newest first in pages with an opaque cursor. Each entry carries the job's ID, queue, state, attempt and retry counts, UTC times, the output pg-boss stored, and `data` decoded by the queue's Schema; invalid stored data fails with `PgBossPayloadError`. Dead-letter entries add the original job's ID and error. A failed entry's ID can be passed to `retry`.

## 0.13.0 - 2026-10-19

### Added

- Quality's `manifests/exports-shape` rule checks exports at the package root and in workspace members by default. Modules use one file-preserving TypeScript wildcard with matching source, types and runtime targets; root entries, exact non-code assets, package metadata and null blocks are allowed.

### Breaking

- Quality's Biome preset moves from `@shivaedev/quality/biome` to `@shivaedev/quality/biome/preset.json`. Change the `extends` entry in your Biome config to the new path; the old alias is removed. TypeScript preset paths are unchanged.
- `@shivaedev/effect-pg-boss`, `@shivaedev/effect-test-sql`, `@shivaedev/local-postgres` and `@shivaedev/test-story` expose server modules at their file paths. Add `/server/` after the package name in imports, for example `@shivaedev/test-story/server/storyKit.ts`. The shortened paths are removed; internal server modules remain blocked.
- Work Board moves `@shivaedev/work-board/client/client.ts` to `@shivaedev/work-board/browserClient.ts`; change browser-client imports to that file path. `@shivaedev/work-board/client/document/View.ts` is removed: consume document queries with your own renderer, or use the bundled Board browser UI. The client bundle stays private and the old export overrides are removed.

## 0.12.0 - 2026-10-18

### Added

- Export `QueuePolicy` as the pinned pg-boss policy literals. Singleton queue definitions require `key: (payload) => string`, evaluated from the decoded payload when enqueueing. Related tagged-union job kinds can share one entity key: PostgreSQL allows one active job per key, other keys can run in parallel, and jobs waiting to retry or sent to the dead-letter queue leave the key available. Singleton does not guarantee ordering; applications keep handlers idempotent and guard writes against stale sources.

### Breaking

- `defineQueue` rejects unknown policy strings and requires `key` for `queue.policy: "singleton"`. Move per-job `singletonKey` options into the queue definition's key callback and remove them from `enqueue` calls for singleton queues. Ordinary queues retain native send options. Let `enqueue` infer its type arguments, or supply the queue-definition type as its third type argument in explicit generic calls.

## 0.11.0 - 2026-10-18

### Added

- Fail a queue or scheduled handler with `RetryAt({ at, reason })` from `definition.ts` to defer the same job until a UTC time without spending a retry, changing its payload or singleton key, or calling `onError`. A deferred attempt ends its span OK with a `job.deferred` event. The exported `QueueOptions` type adds `maxDeferrals`, and queue and schedule definitions expose its resolved value. `queue.maxDeferrals` defaults to 10 per job; subsequent deferrals fail normally. Deferred jobs use the polling backstop, including with `notify: true`.
- Inspect waiting deferrals with the testing controller's `deferred(queue)`, returning `{ at, reason }[]`, and pull them forward with `runDeferredNow(queue)`. Both integrate with the controller's revision and change notification controls.
- Deferral counts survive native expiry and heartbeat failures. Automatic migrations and `installPgBossSchema` install the adapter's durable counter table alongside the pg-boss schema.
- Stately jobs sharing a singleton key can defer together without colliding or spending retries, and resume one at a time. Waiting deferrals use the `effect-stately-deferred` policy in native job metadata; an adapter-installed database trigger restores `stately` when claimed.

## 0.10.1 - 2026-10-18

### Fixed

- Wake workers when a failed job's retry delay ends instead of waiting for the polling backstop, including idle siblings when another worker in a concurrent registration is busy. Pending wakes are canceled when the worker Layer's scope closes. Custom clients can supply the optional `PgBossClient.notifyWorker` method to enable retry wakes and `PgBossClient.getWipData` to wake every native worker in the registration.

## 0.10.0 - 2026-10-18

### Added

- `installPgBossSchema(options?: PgBossSchemaOptions)` in `schema.ts` installs or upgrades the pg-boss schema through an Effect SQL client without starting workers or schedules. Use it in a test template fixture or release step, then start jobs Layers with `migrate: false`. Failures use `PgBossError` with the new `"install"` operation. Retrying a failed concurrent upgrade rebuilds missing and invalid managed indexes even when the schema version has already committed.

## 0.9.0 - 2026-10-18

### Added

- Export `testing.ts` with `makePgBossTesting`, `testRetryPolicy`, `PgBossTesting` and `PgBossTestingOptions`, plus `PgBossTestingError` from `error.ts`. Story kits can read Schema-decoded jobs, fail the next send, expire a selected attempt, set immediate retries, check batch budgets and schema versions, and wait for local queue changes or worker idleness without application SQL or timer polling.
- Expiry rules stay with each successfully sent job, and native terminal worker timeouts wake queue-change waiters even when a handler promise stays pending.

## 0.8.1 - 2026-10-18

### Changed

- `PgBossError` has a message that names the operation, the queue and the original error's class and code, such as a PostgreSQL SQLSTATE, without the redacted original message. A registration failure names the queue it was preparing.

### Fixed

- Registration creates a queue again, up to six times with a short backoff, when PostgreSQL rolls the creation back as a deadlock victim (SQLSTATE `40P01`). A partitioned queue created while other queues in the schema have traffic no longer fails Layer acquisition.
- Observe pg-boss connection errors throughout startup and shutdown, and log administrator-terminated connections at debug while preserving query failures and application error callbacks.
- Keep observing idle errors from closing sockets after shutdown, when shutdown fails, and when `stop({ close: false })` leaves the pool open.

## 0.8.0 - 2026-10-17

### Added

- `JobContext.remainingBudget` is an `Effect.Effect<Duration.Duration>` that reads the time left until the fetched job's expiry deadline, clamped to zero.

### Fixed

- Bound queue and scheduled handlers by each job's pg-boss `startedOn` plus `expireInSeconds`, including time spent waiting in a batch. Skip jobs whose window has passed and interrupt running Effects at their deadline, leaving interrupted and unstarted jobs for pg-boss expiry and retry. Worker registration requests start-time metadata even when `includeMetadata: false` is supplied.

## 0.7.1 - 2026-10-17

### Added

- Custom `PgBossClient` factories can supply optional native `complete` and `fail` methods. Queue and schedule worker registration requires both capabilities and fails with a registration `PgBossError` when either is absent; producer-only clients do not need them.

### Fixed

- Settle each queue and scheduled job separately through pg-boss, recording typed failures and defects on only the failed job. In 0.7.0, one failing handler failed and retried the whole fetched batch, spending unrelated jobs’ retries and rerunning successful handlers. Batches still drain with `burstWhenBatchFull`. Interruption leaves unprocessed jobs to pg-boss expiry.

## 0.7.0 - 2026-10-17

### Changed

- Queue and schedule workers default to native pg-boss `batchSize: 10` and `burstWhenBatchFull: true`, draining full batches immediately instead of waiting for the notification polling backstop. Native worker options still override the defaults, including batch size and local concurrency. Handlers run sequentially within each batch; pg-boss retries a rejected batch together.

### Fixed

- `PgBossDefinition.layer` supplies its own jobs service to queue handlers and scheduled effects through the scoped Effect context. Handlers can enqueue follow-ups to worker or producer-only queues using that same client. Only the owning identifier is removed from the Layer's input requirements; other services remain typed. Startup creates every declared queue before starting consumers.

## 0.6.1 - 2026-10-17

### Fixed

- Run each queue and scheduled job attempt inside a root consumer span named for its queue, with job identity, attempt and retry-count attributes and handler failures. Handler steps share that job trace.
- Persist the enqueueing Effect span context in pg-boss job data and link the job span to it. Handlers and `getJob` still decode the original payload Schema; direct pg-boss data readers see an envelope for traced sends.

## 0.6.0 - 2026-10-17

### Added

- `PgBossService.counts(queue)` returns live `QueueCounts` without waiting for the pg-boss monitor; `health` keeps using cached counts.
- `PgBossService.getJob(queue, id)` returns optional job metadata with Schema-decoded payloads and decoding service requirements. `PgBossService.retry(queue, id)` reprocesses failed or retry-waiting jobs under their original ID.
- `PgBossQueueOptionsError` identifies immutable queue option conflicts during Layer acquisition. Custom `PgBossClient` factories can provide optional native `findJobs`, `retry`, `update`, `getDb` and `updateQueue` capabilities for the new operations.

### Fixed

- Queue and schedule definitions accept pg-boss's full `Queue` options except the owned name and dead-letter setup, including notification delivery, policy, partitioning, heartbeat and backlog warnings.
- Startup reconciles declared mutable queue settings through `updateQueue`, including expiry and retry limits, so they reach existing queues after restart.

## 0.5.0 - 2026-10-13

### Added

- `Jobs.layer({ jobs: [Queue] })` registers a queue definition for producers without starting a worker. Its queue appears in health results and uses the same retry and dead-letter settings as a worker registration.

### Breaking

- Requires stable Effect 4.0.4 in place of 4.0.0-rc.112. Effect 4.0.4 moves the former `effect/unstable/*` modules to `effect/*` and renames constructors such as `Config.string` to `Config.String`.

## 0.4.0 - 2026-10-12

### Changed

- Explain the jobs boundary in a package north star, agent guidance, usage guide and roadmap, and publish the guide and `docs/` with the package.
- Build package JavaScript, declarations and source maps with TypeScript 7.

### Fixed

- Preserve the literal identifier of each `makePgBoss(identifier)` in its service and Layer types, so a Layer for another jobs definition leaves the required service unprovided at compile time. This is breaking only for code that names the shared `PgBossIdentifier` type; use the definition's literal identifier instead.

## 0.3.0 - 2026-10-04

### Changed

- Breaking: no root entry and no module that re-exports another. `exports` maps one `"./*.ts"` pattern to every module outside `internal/` (`src` under the `source` condition, `dist` otherwise), and `"./internal/*": null` keeps `internal/` modules private, so you import the module that defines a name, and a bundler sees only the modules you use. Where each name now lives:
  - `@shivaedev/effect-pg-boss`: `@shivaedev/effect-pg-boss/client.ts` (`PgBossClient`, `PgBossClientFactory`), `@shivaedev/effect-pg-boss/definition.ts` (`DefineQueueOptions`, `DefineScheduleOptions`, `defineQueue`, `defineSchedule`, `JobContext`, `JobPayloadSchema`, `JobRegistration`, `QueueDefinition`, `QueueWorker`, `ScheduleDefinition`, `ScheduledWorker`), `@shivaedev/effect-pg-boss/error.ts` (`PgBossError`, `PgBossOperation`, `PgBossPayloadError`), `@shivaedev/effect-pg-boss/health.ts` (`deadLetterQueueName`, `JobsHealth`, `QueueHealth`), `@shivaedev/effect-pg-boss/service.ts` (`makePgBoss`, `PgBossDefinition`, `PgBossLayerOptions`, `PgBossService`)
- `PgBossClient` and `PgBossClientFactory` live in `client.ts`, moved out of `internal/` because they are public.

## 0.2.1 - 2026-10-04

### Changed

- Imports that leave their folder go through `#` aliases declared in the `imports` field of `package.json`: `#*.ts` resolves to `src` under the `source` condition and to `dist` otherwise, and `#test/*` names a test file. The published modules and declarations name the package's own files through these aliases.

- Validate packed consumers and executable bins through the shared workspace gate.

- Replace JSDoc blocks with a short reason comment, so the package passes the comment rules of `@shivaedev/quality`.

- Build with the `@shivaedev/quality` tsconfig presets, which target ESNext and allow only erasable TypeScript syntax.

- Type-check with TypeScript 7 only. TypeScript 6 still builds the package.

- Lint and format with the `@shivaedev/quality` Biome preset through `quality lint` at the repository root, which replaces the package's `check` script.

- Run tests through the `@shivaedev/quality` Vitest projects, which take a test's environment from its file name. Type tests are named `*.typecheck.test.ts`.

- Keep `package.json` in sort-package-json key order, checked by `quality lint`.

## 0.2.0 - 2026-09-26

### Changed

- **Breaking:** Replace `developmentCacheKey` with `clientCacheKey`. The Layer
  no longer reads `NODE_ENV`; passing a key always enables client reuse, so pass
  it only in the environments that should share a client. `undefined` disables
  reuse.
- Type the `PgBossClient.work` handler with `Job<unknown>` instead of a
  caller-chosen payload type; each queue's schema decodes the payload.

## 0.1.3 - 2026-09-04

### Changed

- Require Effect 4.0.0-rc.112, so applications tracking the current release
  candidate install without unmet peer warnings.

## 0.1.2 - 2026-08-12

### Changed

- Require Effect 4.0.0-rc.108. The 4.0 release candidate starts the stable line,
  so consumers pick up the compatibility promise the betas did not carry.

## 0.1.1 - 2026-08-12

### Changed

- Require Effect 4.0.0-beta.107, so applications can depend on packages such as
  `@effect/platform-node` that are only published against the current beta line.

## 0.1.0 - 2026-08-03

### Added

- Add Effect services for typed pg-boss queues, Schema-decoded workers,
  scheduled jobs, retry and dead-letter setup, enqueueing, health checks, and
  scoped client lifecycle management.
