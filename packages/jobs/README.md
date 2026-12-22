# @shivaedev/jobs

Work that runs after the request that asked for it, or at fixed times, kept in your PostgreSQL database. You describe a queue's payload once with a Schema, and its handler is an Effect that uses your app's services; [pg-boss](https://github.com/timgit/pg-boss) stores, retries and schedules the jobs.

```ts
import { Effect, Schema } from "effect";
import { defineQueue } from "@shivaedev/jobs/server/definition.ts";
import { makePgBoss } from "@shivaedev/jobs/server/service.ts";
import { Mail } from "#modules/mail/server/Mail.ts";

export const Jobs = makePgBoss("app/MailJobs");

export const SendWelcome = defineQueue({ name: "send-welcome", schema: Schema.Struct({ userId: Schema.Number }) });

export const sendWelcome = SendWelcome.handle(({ userId }) =>
	Effect.gen(function* () {
		const mail = yield* Mail;
		yield* mail.sendWelcome(userId);
	}),
);

export const signedUp = Effect.fn("Users.signedUp")(function* (userId: number) {
	const jobs = yield* Jobs;
	yield* jobs.enqueue(SendWelcome, { userId });
});
```

**A handler can run twice for one job**: after a failure, and after a process that died half-way. Write it so that the second run does no harm.

## Put work in a queue

`yield* jobs.enqueue(queue, payload)` stores the job, and a worker starts it at once. Inside a SQL transaction the job belongs to that transaction: it is stored when your rows are, and a rollback takes it back too. This needs the jobs and the app's `SqlClient` on the same database.

The result is `Option.some(id)`, or `Option.none()` when the queue refused the job because the same work is [already there](#do-the-same-work-only-once).

To start later, pass `startAfter` as seconds or a date:

```ts
yield* jobs.enqueue(SendWelcome, { userId }, { startAfter: 3600 });
```

A handler can enqueue too: yield `Jobs` in it, and list the queue it fills in the same `jobs` list as the handler.

## Run something at fixed times

```ts
import { defineSchedule } from "@shivaedev/jobs/server/defineSchedule.ts";

const RemoveDrafts = defineSchedule({ name: "remove-drafts", cron: "17 3 * * *" });

export const removeDrafts = RemoveDrafts.run(removeOldDrafts);
```

`removeOldDrafts` is any Effect. The time is UTC; pass `schedule: { tz: "Europe/Berlin" }` for another zone. A schedule runs at most once a minute.

A schedule runs wherever a worker lists it, so the worker you start on your own machine runs it as well.

## Connect the jobs to the app

A module lists its handlers and schedules with `jobModule`, and passes the result to its registration for [`@shivaedev/server`](https://github.com/ShivaeDev/platform/tree/main/packages/server#readme):

```ts
import { jobModule } from "@shivaedev/jobs/server/jobModule.ts";
import type { AppModule } from "@shivaedev/server/AppModule.ts";

const mailJobs = jobModule(Jobs.layer, { jobs: [sendWelcome, removeDrafts] });

export const mailRegistration = {
	ports: Jobs.layer({ jobs: [SendWelcome] }),
	queues: mailJobs.queues,
	services: Mail.layer,
	workers: mailJobs.workers,
} satisfies AppModule;
```

`workers` run in the worker process. `ports` gives the rest of the app `Jobs` to enqueue with: a queue listed without its handler can be filled there, and nothing in that process works it.

Each process needs one connection for all its modules, and the migrations need pg-boss's tables:

```ts
import { pgBossSchema } from "@shivaedev/jobs/server/schema.ts";
import { pgBossLayer } from "@shivaedev/jobs/server/service.ts";

export const jobsConnection = pgBossLayer({ connectionString: databaseUrl, migrate: false, stop: { timeout: 65_000 } });

export const jobsMigrations = { components: [pgBossSchema()] };
```

`migrate: false` leaves creating and upgrading those tables to your migrations. The starter shows the whole set-up: the [connection](https://github.com/ShivaeDev/platform/blob/main/examples/starter/src/server/jobsLayer.ts), the [worker process](https://github.com/ShivaeDev/platform/blob/main/examples/starter/src/server/applicationWorker.ts) and a [module with a job](https://github.com/ShivaeDev/platform/tree/main/examples/starter/src/modules/notes/server).

What happens when a worker stops or a new release takes over is in [Stop and replace a worker](https://github.com/ShivaeDev/platform/blob/main/packages/jobs/docs/stopping.md). Read it before you choose `stop.timeout` or run two releases side by side.

## Do the same work only once

**The same job never twice.** Name the payload fields that make a job the same:

```ts
const SendInvoice = defineQueue({
	name: "send-invoice",
	schema: Schema.Struct({ invoiceId: Schema.Number, requestedBy: Schema.String }),
	id: ["invoiceId"],
});
```

A second `enqueue` for the invoice answers `Option.none()`, even when `requestedBy` differs. This holds until pg-boss deletes the first job, seven days after it finished or failed for good. To send a failed one again before that, [retry it](https://github.com/ShivaeDev/platform/blob/main/packages/jobs/docs/looking-at-jobs.md#read-and-retry). For longer than seven days, keep a mark in your own table.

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

None of them promises an order. A job that waits for its retry lets the next one pass.

With `stately`, a job that passes this way has **one try only** and counts as failed after it. The older job keeps its tries, and because it reads the current state, it makes up for the newer one.

## When a job fails

A handler that fails, or gets a payload its Schema refuses, is tried again nine times, with a longer pause before each try. That takes about 13 minutes, so a provider that is down for a few minutes costs you nothing. Then the job stays `failed`, and a copy goes to the queue's dead-letter queue, named after it with `-dlq`.

The log has a warning for each try and an error only for the last one. So a mistake in your handler shows as an error about a quarter of an hour late.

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

An attempt has 15 minutes unless the queue sets `expireInSeconds`. After that the handler is interrupted and the job is tried again.

**A worker takes up to ten jobs at once and runs them one after another, and the time of all ten starts when they are taken.** Ten jobs of two minutes do not fit into fifteen. Give work that takes more than a few seconds a batch of one:

```ts
const ImportBook = defineQueue({
	name: "import-book",
	schema: Schema.Struct({ bookId: Schema.Number }),
	queue: { expireInSeconds: 300 },
	worker: { batchSize: 1, localConcurrency: 3 },
});
```

`localConcurrency` is how many batches run side by side in one process, one unless you set it.

The handler's second argument knows how much time is left, for a request that must not outlast the job:

```ts
export const importBook = ImportBook.handle(({ bookId }, job) =>
	Effect.gen(function* () {
		yield* download(bookId).pipe(Effect.timeout(yield* job.remainingBudget));
	}),
);
```

## Rename, remove or change a queue

Jobs stay in the database when you delete a queue from the code, and a removed schedule keeps filling its queue. List the old names, and the next worker to start deletes them **with every job still in them**:

```ts
const mailJobs = jobModule(Jobs.layer, {
	jobs: [sendWelcome],
	retired: ["remove-drafts", "remove-drafts-dlq"],
});
```

What you set under `queue` can change with a release and applies to jobs enqueued from then on. A setting you delete from the code keeps its last value in the database. The `policy` cannot change: startup fails with `PgBossQueueOptionsError`, so give the queue a new name and retire the old one.

A payload that changes shape meets jobs stored by the last release. Add new fields as optional, or use a new queue name.

## Keep a secret in a payload

```ts
const SendLogin = defineQueue({
	name: "send-login",
	schema: Schema.Struct({ link: Schema.Redacted(Schema.String), to: Schema.String }),
});

export const sendLogin = SendLogin.handle(({ link, to }) => mailLink(to, Redacted.value(link)));
```

Logs and the Jobs page then mask the link. **PostgreSQL stores it readable**, so anybody who can read the database or a backup can read it.

## See what the jobs do

The [Jobs page](https://github.com/ShivaeDev/platform/tree/main/packages/admin#built-in-jobs-page) of `@shivaedev/admin` shows what waits, runs and failed, and can retry a job or run a schedule now. Its browser code must not import `defineQueue`, so keep the name and Schema in a file of their own and use them on both sides:

```ts
// queue.ts
export const welcomeQueue = {
	name: "send-welcome",
	label: "Welcome emails",
	schema: Schema.Struct({ userId: Schema.Number }),
	subject: [{ field: "userId", label: "User" }],
} as const;

// server/jobs.ts
export const SendWelcome = defineQueue(welcomeQueue);
export const Jobs = makePgBoss("app/MailJobs", [welcomeQueue.name]);
```

`label` and `subject` are what the page shows for a queue and its jobs. Startup fails when the names given to `makePgBoss` and the names in a `jobs` list differ, so none is forgotten. A schedule that only the worker lists therefore needs a `makePgBoss` of its own.

To read the queues in your own code, for a health check or an alert, or to follow a job in your traces, see [Look at the jobs](https://github.com/ShivaeDev/platform/blob/main/packages/jobs/docs/looking-at-jobs.md).

## Test it

A story runs your real workers on its own database with [`makePgBossTesting`](https://github.com/ShivaeDev/platform/blob/main/packages/test-kits/docs/jobs.md): it waits until the queues are empty, moves the time forward and makes an enqueue fail.

## Install

```sh
pnpm add @shivaedev/jobs @effect/sql-pg effect
```

It needs Node.js 24 or later. `connectionString` opens connections of its own beside the app's SQL client, and reads `sslmode` in its own way: see [database connection security](https://github.com/ShivaeDev/platform/blob/main/docs/framework/quickstart.md#database-connection-security).
