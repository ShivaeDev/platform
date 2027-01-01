# Jobs

For someone whose story enqueues work, waits for a schedule or watches a job fail. [`startedHost` and `startedWorker`](https://github.com/ShivaeDev/platform/tree/main/packages/test-kits#the-running-app) give a whole app everything below as `jobs`. They already work in the story's time and try a failed job again at once instead of after its backoff.

## The work ran

After the story's act, `runUntilIdle()` lets the workers run until no job is left that is due, retries included. Then read what the app shows. Name queues to wait for those alone, for a story that holds a job in another queue: `worker.jobs.runUntilIdle([SendEmail])`.

The wait fails with `JobsCrashed` and the job's own error when a job has failed for good or still waits for another try. A crash whose next try worked within the same wait is not reported. A story about the crash says that it expects one, with the same `answered` that reads a refusal. `deliver` stands for your kit's verb around `runUntilIdle()`:

```ts
import { answered } from "@shivaedev/test-story/server/answers.ts";

yield* outcomes([["the delivery", () => answered(deliver()), "failed with jobs crashed"]]);
```

A trait uses `Effect.flip(worker.jobs.runUntilIdle())`, which also fails when the job does not crash.

`trigger(Cleanup)` enqueues one run of a schedule now, so follow it with `runUntilIdle()`. `failNextSend(SendEmail)` makes the next `enqueue` on that queue fail with a `PgBossError`.

## Time passed

`host.timePasses("1 day")` moves the time of the app and its queues together, and returns once everything that came due has run: delayed jobs, retries and `RetryAt` deferrals. It first waits for running work, so release a held handler before it. **It runs only the jobs of its own process.** For those of a worker, such as every schedule in a new app, call `worker.timePasses("1 day")`.

To show a job that hangs past its `expireInSeconds`, move the story's `TestClock` past that time instead and then call `runUntilIdle()`, which runs its next attempt.

## Without the app host

A package that runs jobs on its own makes the same controls with `makePgBossTesting`, one for each runtime that has a `pgBossLayer`. The story's database needs the queue tables, from `components: [pgBossSchema()]` in the migrations of [`makePostgresTestLayer`](https://github.com/ShivaeDev/platform/blob/main/packages/test-sql/docs/setup.md):

```ts
import { Effect, Layer } from "effect";
import { TestClock } from "effect/testing";
import { JobsClientFactory } from "@shivaedev/jobs/server/JobsClientFactory.ts";
import { queueLayer } from "@shivaedev/jobs/server/queueLayer.ts";
import { pgBossLayer } from "@shivaedev/jobs/server/service.ts";
import { workerLayer } from "@shivaedev/jobs/server/workerLayer.ts";
import { makePgBossTesting, testRetryPolicy } from "@shivaedev/test-kits/jobs/testing.ts";

const clock = yield* TestClock.testClockWith(Effect.succeed);
const testing = makePgBossTesting({ clock, retryPolicy: testRetryPolicy });
const jobs = [SendEmail.handle(deliver), Cleanup.run(cleanup)];
const context = yield* Layer.build(
	workerLayer(jobs).pipe(
		Layer.provideMerge(queueLayer(jobs)),
		Layer.provide(pgBossLayer({ connectionString: databaseUrl })),
		Layer.provide(Layer.succeed(JobsClientFactory, testing.clientFactory)),
	),
);
```

**Give the `clock` to every runtime of the story.** A job is dated in the time of the runtime that sends it, and a worker on another clock takes it too early or never.
