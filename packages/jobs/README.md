# @shivaedev/jobs

Work that runs after the request that asked for it, or at fixed times, kept in your PostgreSQL database. You describe a queue's payload once with a Schema, and its handler is an Effect that uses your app's services; [pg-boss](https://github.com/timgit/pg-boss) stores, retries and schedules the jobs.

```ts
import { Effect, Schema } from "effect";
import { defineQueue } from "@shivaedev/jobs/server/definition.ts";
import { Mail } from "#modules/mail/server/Mail.ts";

export const SendWelcome = defineQueue({ name: "send-welcome", schema: Schema.Struct({ userId: Schema.Number }) });

export const sendWelcome = SendWelcome.handle(({ userId }) =>
	Effect.gen(function* () {
		const mail = yield* Mail;
		yield* mail.sendWelcome(userId);
	}),
);

// In the command that signs somebody up:
yield* SendWelcome.enqueue({ userId });
```

**A handler can run twice for one job**: after a failure, and after a process that died half-way. Write it so that the second run does no harm.

To send a mail, use [`@shivaedev/email`](https://github.com/ShivaeDev/platform/tree/main/packages/email#readme), which brings a queue of its own.

## Put work in a queue

`yield* SendWelcome.enqueue(payload)` stores the job, and a worker starts it at once. Inside a SQL transaction the job belongs to that transaction: it is stored when your rows are, and a rollback takes it back too.

The result is `Option.some(id)`, or `Option.none()` when the queue refused the job because the same work is [already there](#do-the-same-work-only-once).

To start later, pass `startAfter` as seconds or a date, as in `enqueue({ userId }, { startAfter: 3600 })`. Nothing calls such a job off when the plan changes, so the handler looks again whether the work is still wanted.

To reach the person a job is about, put their id in the payload and ask `UserDirectory` from `@shivaedev/identity/server/UserDirectory.ts` for their name and address when it runs. The worker of an app with a sign-in has that service.

## Run something at fixed times

```ts
import { defineSchedule } from "@shivaedev/jobs/server/defineSchedule.ts";

const RemoveDrafts = defineSchedule({ name: "remove-drafts", cron: "17 3 * * *" });

export const removeDrafts = RemoveDrafts.run(removeOldDrafts);
```

`removeOldDrafts` is any Effect. The time is UTC; pass `schedule: { tz: "Europe/Berlin" }` for another zone.

**A time that passed while the app was down is made up for.** The schedule then runs once as soon as a worker is back. Work that makes no sense hours later, such as a wake-up call, checks the time itself.

A schedule also runs on the worker that you start on your own machine.

## Connect the jobs to the app

A module lists its handlers and schedules under `jobs` in its registration for [`@shivaedev/server`](https://github.com/ShivaeDev/platform/tree/main/packages/server#put-your-modules-in):

```ts
import type { AppModule } from "@shivaedev/server/AppModule.ts";

export const mailRegistration = {
	jobs: [sendWelcome, removeDrafts],
	services: Mail.layer,
} satisfies AppModule;
```

That one list does everything: the worker process runs the handlers, and the whole app can enqueue. The [app's description](https://github.com/ShivaeDev/platform/tree/main/packages/server#run-your-jobs) says in which process the jobs run.

**A deployment interrupts a job that needs more than about a minute,** and runs it again later. [Stop and replace a worker](https://github.com/ShivaeDev/platform/blob/main/packages/jobs/docs/stopping.md) says how long your hosting has to wait, and what happens while two releases run.

## Do the same work only once

**The same job never twice.** Name the payload fields that make a job the same:

```ts
const SendInvoice = defineQueue({
	name: "send-invoice",
	schema: Schema.Struct({ invoiceId: Schema.Number, requestedBy: Schema.String }),
	id: ["invoiceId"],
});
```

A second `enqueue` for the invoice answers `Option.none()`, even when `requestedBy` differs. **This holds for seven days** after the first job finished or failed for good. For longer, keep a mark in your own table. To send a failed one again before that, [retry it](https://github.com/ShivaeDev/platform/blob/main/packages/jobs/docs/looking-at-jobs.md#read-and-retry).

**One at a time for each thing.** Name the thing with `key` and choose a `policy`:

```ts
const RefreshAccount = defineQueue({
	name: "refresh-account",
	schema: Schema.Struct({ accountId: Schema.Number }),
	key: ["accountId"],
	queue: { policy: "stately" },
});
```

| `policy`      | For each key, there can be                                                                           |
| ------------- | ---------------------------------------------------------------------------------------------------- |
| `"stately"`   | one running and one waiting. Use it for "refresh this": a change during a run leads to one more run. |
| `"exclusive"` | one, waiting or running.                                                                             |
| `"singleton"` | one running and any number waiting. Use it when every job counts but two must not overlap.           |

With `stately` and `exclusive`, a refused job is gone and the waiting one keeps its own payload. So put only the thing's id in the payload, and let the handler read the current state.

None of them promises an order: a job that waits for its retry can be overtaken by the next one.

## When a job fails

A handler that fails is tried again nine times, with a longer pause before each try. That takes about 13 minutes, so a provider that is down for a few minutes costs you nothing. Then the job stays `failed` until somebody retries it.

**Only the last try is logged as an error,** the others as warnings. So a mistake in your handler shows on the Errors page about a quarter of an hour late.

Give a queue its own numbers when it has to outlast a longer outage, or when late is worse than never:

```ts
const SendReceipt = defineQueue({
	name: "send-receipt",
	schema: Schema.Struct({ orderId: Schema.Number }),
	queue: { retryLimit: 6, retryDelay: 30 },
});
```

`retryDelay` is the first pause in seconds. Each pause is about twice as long as the last one, so these six tries span at least half an hour. Set both: `retryDelay: 30` alone spreads nine tries over hours.

Fail with one of these to choose something else:

```ts
import { PermanentFailure } from "@shivaedev/jobs/server/PermanentFailure.ts";
import { RetryAt } from "@shivaedev/jobs/server/definition.ts";

const refused = Effect.fail(new PermanentFailure({ reason: "The address does not exist" }));
const later = Effect.fail(new RetryAt({ at: quotaResetsAt, reason: "Provider quota" }));
```

- `PermanentFailure` gives up at once, because another try cannot help.
- `RetryAt` runs the job again at the time you give, for a provider that says when to come back. It uses up no retry and is not logged as a failure. A job may do this ten times; from then on it counts as a normal failure.

## Give long work its own limits

**After 15 minutes a handler is interrupted** and its job is tried again. Set `queue: { expireInSeconds }` for work that needs longer, or that should give up sooner.

A worker process handles the jobs of a queue one after another, so one slow job holds up the rest. `worker: { localConcurrency: 3 }` lets three run side by side.

## Rename, remove or change a queue

Jobs stay in the database when you delete a queue from the code, and a removed schedule keeps filling its queue. List the old names, and the next worker to start deletes them **with every job still in them**:

```ts
export const mailRegistration = {
	jobs: [sendWelcome],
	retiredJobs: ["remove-drafts", "remove-drafts-dlq"],
	services: Mail.layer,
} satisfies AppModule;
```

The name with `-dlq` is the queue's dead-letter queue, which has a copy of each failed job.

What you set under `queue` can change with a release and applies to jobs enqueued from then on. **A setting that you delete from the code stays in the database,** except for `retryLimit` and `retryBackoff`, so write the value you want instead. The `policy` cannot change: give the queue a new name and retire the old one.

A payload that changes shape meets jobs stored by the last release. Add new fields as optional, or use a new queue name.

## Keep a secret in a payload

Wrap it in the Schema, as in `link: Schema.Redacted(Schema.String)`. Logs and the Jobs page then mask it. **PostgreSQL stores it readable**, so anybody who can read the database or a backup can read it.

## See what the jobs do

The [Jobs page](https://github.com/ShivaeDev/platform/tree/main/packages/admin#make-the-jobs-page-easy-to-read) of `@shivaedev/admin` shows what waits, runs and failed, and can retry a job or run a schedule now. Name the fields that tell one job from another as `subject` in the queue, or its rows all look the same.

To read the queues in your own code, for a health check or an alert, see [Look at the jobs](https://github.com/ShivaeDev/platform/blob/main/packages/jobs/docs/looking-at-jobs.md).

## Test it

A story on the [running app](https://github.com/ShivaeDev/platform/tree/main/packages/test-kits#the-running-app) lets the real jobs run and moves the time forward. A kit without that host takes [`makePgBossTesting`](https://github.com/ShivaeDev/platform/blob/main/packages/test-kits/docs/jobs.md).

## Install

```sh
pnpm add @shivaedev/jobs @effect/sql-pg effect
```
