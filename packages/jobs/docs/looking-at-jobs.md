# Look at the jobs

The admin [Jobs page](https://github.com/ShivaeDev/platform/tree/main/packages/admin#make-the-jobs-page-easy-to-read) does all of this already. This page is for reading queues in your own code.

## Read and retry

`PgBossInspection` reads the queues; provide its `layer` to the service that uses it. In an app whose [description has `jobs`](https://github.com/ShivaeDev/platform/tree/main/packages/server#run-your-jobs), the host brings the connection. A script of its own provides `pgBossLayer` from `@shivaedev/jobs/server/service.ts` too. The service from `makePgBoss` changes the queues.

```ts
import { Effect } from "effect";
import { decodeJobs } from "@shivaedev/jobs/server/decodeJobs.ts";
import { PgBossInspection } from "@shivaedev/jobs/server/inspection/service.ts";

export const retryFailedWelcomes = Effect.gen(function* () {
	const inspection = yield* PgBossInspection;
	const jobs = yield* Jobs;
	const failed = yield* inspection.failedJobs(SendWelcome, { limit: 20 }).pipe(Effect.flatMap(decodeJobs(SendWelcome)));
	for (const job of failed.jobs) {
		yield* Effect.logInfo("Retrying", { id: job.id, payload: job.data, why: job.output?.message });
		yield* jobs.retry(SendWelcome, job.id);
	}
	return failed.next;
});
```

| To know                              | Call                                                                                   |
| ------------------------------------ | -------------------------------------------------------------------------------------- |
| how many wait, run and failed, now   | `inspection.counts(queue)`                                                             |
| the same for many queues             | `inspection.health([queue, …])`                                                        |
| what runs, and how long it has left  | `inspection.activeJobs(queue, { limit })`                                              |
| what failed, and why                 | `inspection.failedJobs(queue, { limit })`                                              |
| what landed in the dead-letter queue | `inspection.deadLetteredJobs(queue, { limit })`, with the first job's id as `sourceId` |
| one job                              | `inspection.getJob(queue, id)`                                                         |

`health` counts a failed job once: `deadLetteredCount` has only the jobs that pg-boss has removed since, of which nothing but the copy in the dead-letter queue is left.

A list gives one page, newest first (`activeJobs`: longest running first); pass `Option.getOrUndefined(page.next)` as `cursor` for the following one. Payloads come wrapped in `Redacted`. `decodeJobs(queue)`, or `decodeJob(queue)` for one, unwraps them and masks what is secret. `data` is then an `Option`: `None` means that the stored payload no longer fits the queue's Schema. `storedJobs` gives them unmasked, so keep its result on the server.

`jobs.retry` takes the id of the failed job, not of its copy in the dead-letter queue. When the job then succeeds, the copy goes away by itself.

## Run a schedule by hand

```ts
yield* jobs.runScheduleNow(RemoveDrafts);
```

It runs once now, and the timetable stays as it is. To remove a queue or a schedule, list its name under [`retired`](https://github.com/ShivaeDev/platform/blob/main/packages/jobs/README.md#rename-remove-or-change-a-queue).

## Follow a job in traces

Every attempt is a trace of its own, named after the queue, with `job.id`, `job.queue` and `job.attempt`. It links to the span that enqueued the job, so you get from a request to its job and back. To give that span a name of its own, wrap the enqueue:

```ts
yield* jobs.enqueue(SendWelcome, { userId }).pipe(Effect.withSpan("Welcome.enqueue", { kind: "producer" }));
```

The log lines `Job attempt failed` and `Job attempt hit its 60s deadline` carry the same three values and `job.outcome`. A handler's failure is logged but not sent to an `ErrorReporter`; report it in the handler if you want that.
