# Look at the jobs

The admin [Jobs page](https://github.com/ShivaeDev/platform/tree/main/packages/admin#make-the-jobs-page-easy-to-read) does all of this already. This page is for reading queues in your own code.

## Read and retry

`PgBossInspection` counts and lists the jobs of a queue. Provide its `layer` to the service that uses it. In an app whose [description has `jobs`](https://github.com/ShivaeDev/platform/tree/main/packages/server#run-your-jobs), the host brings the connection. A script of its own provides `pgBossLayer` from `@shivaedev/jobs/server/service.ts` too.

```ts
import { Effect } from "effect";
import { decodeJobs } from "@shivaedev/jobs/server/decodeJobs.ts";
import { PgBossInspection } from "@shivaedev/jobs/server/inspection/service.ts";

export const retryFailedWelcomes = Effect.gen(function* () {
	const inspection = yield* PgBossInspection;
	const failed = yield* inspection.failedJobs(SendWelcome, { limit: 20 }).pipe(Effect.flatMap(decodeJobs(SendWelcome)));
	for (const job of failed.jobs) {
		yield* Effect.logInfo("Retrying", { id: job.id, payload: job.data, why: job.output?.message });
		yield* SendWelcome.retry(job.id);
	}
	return failed.next;
});
```

This is one page, newest first. Pass `Option.getOrUndefined(failed.next)` as `cursor` for the following one.

Payloads come wrapped in `Redacted`. `decodeJobs` unwraps them and masks what is secret, and a payload that no longer fits the queue's Schema is `None`. `inspection.storedJobs` gives them unmasked, so keep its result on the server.

`retry` takes the id of the failed job. A job from `deadLetteredJobs` is a copy with an id of its own, and the one to retry is its `sourceId`.

## Run a schedule by hand

`yield* RemoveDrafts.runNow` runs it once now, and the timetable stays as it is.

## Follow a job in traces

Every attempt is a trace of its own, named after the queue, with `job.id`, `job.queue` and `job.attempt`. It links to the span that enqueued the job, so you get from a request to its job and back. The log lines of a failed attempt carry the same three values.
