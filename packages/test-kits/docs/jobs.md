# Jobs

For someone whose story enqueues work, waits for a schedule or watches a job fail.

`makePgBossTesting` from `@shivaedev/test-kits/jobs/testing.ts` lets a story run the app's own workers on the story's PostgreSQL database. Build one in the kit's `create` for each runtime that has a `pgBossLayer`, and give that runtime its `clientFactory`. The story's database gets the queue tables from `components: [pgBossSchema()]` in the migrations of `makePostgresTestLayer`:

```ts
import { Context, Effect, Layer } from "effect";
import { TestClock } from "effect/testing";
import { JobsClientFactory } from "@shivaedev/jobs/server/JobsClientFactory.ts";
import { pgBossLayer } from "@shivaedev/jobs/server/service.ts";
import { makePgBossTesting, testRetryPolicy } from "@shivaedev/test-kits/jobs/testing.ts";

const clock = yield* TestClock.testClockWith(Effect.succeed);
const testing = makePgBossTesting({ clock, retryPolicy: testRetryPolicy });
const context = yield* Layer.build(
	Jobs.layer({ jobs: [SendEmail.handle(deliver), Cleanup.run(cleanup)] }).pipe(
		Layer.provide(pgBossLayer({ connectionString: databaseUrl })),
		Layer.provide(Layer.succeed(JobsClientFactory, testing.clientFactory)),
	),
);
const jobs = Context.get(context, Jobs);
```

`retryPolicy: testRetryPolicy` retries a failed job at once instead of after its backoff. Leave `clock` out when another runtime enqueues too, as the starter's host does for its separate worker: those jobs are dated in real time, which a worker on the story's clock has not reached. For a job that starts later, such as an email after a minute, give that worker the `clock` after all: [`timePasses`](#time-passed) moves it past the job's time.

## The work ran

After the story's act, `runUntilIdle()` lets the workers run until no job is left that is due, retries included. Then read what the app shows. Name queues to wait for those alone, for a story that holds a job in another queue:

```ts
yield* jobs.enqueue(SendEmail, { userId: 42 });
yield* testing.runUntilIdle();
yield* testing.runUntilIdle([SendEmail]);
```

When a job crashed since the wait before, the wait fails with `JobsCrashed`, also when the job will be tried again. The story then shows the job's own error, instead of an email that never arrived. A job that puts itself off with `RetryAt` did not crash.

A story about the crash says that it expects one, with the same `answered` that reads a refusal. A trait uses `Effect.flip`, which also fails when the job does not crash. `deliver` stands for your kit's verb around `runUntilIdle()`:

```ts
import { answered } from "@shivaedev/test-story/server/answers.ts";

yield* outcomes([["the delivery", () => answered(deliver()), "failed with jobs crashed"]]);

const crashed = yield* Effect.flip(testing.runUntilIdle());
// crashed.jobs is [{ queue: "send-email", id: "<id>", failure: "smtp down", state: "retry" }]; state is "failed" after the last attempt
```

`trigger(Cleanup)` enqueues one run of a schedule now, so follow it with `runUntilIdle()`. `schedules()` lists the registered schedules with their cron and time zone.

## Time passed

`timePasses("1 day")` moves the story's clock for the app and its queues together, and returns once everything that came due has run: delayed jobs, retries and `RetryAt` deferrals. It fails with `JobsCrashed` like `runUntilIdle()`, after the time has passed. It needs `clock`, and it first waits for running work, so release a held handler before it. To show a job that hangs past its `expireInSeconds`, move the story's `TestClock` past that time instead and then call `runUntilIdle()`, which runs its next attempt.

## Sending failed

`failNextSend(SendEmail)` makes the next `enqueue` on that queue fail with a `PgBossError`.

## Read the queue itself

A kit that must read the queue itself uses `jobs(queue, { id })`, which returns stored jobs with their payload decoded.
