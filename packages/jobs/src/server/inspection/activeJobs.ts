import { Duration, Effect, Schema } from "effect";
import type { ActiveJob, JobPage, JobPageOptions } from "#server/health.ts";
import { jobPage } from "#server/inspection/jobPage.ts";

const Row = Schema.Struct({
	cursorAt: Schema.String,
	deadline: Schema.DateTimeUtcFromDate,
	id: Schema.String,
	queue: Schema.String,
	retryCount: Schema.Number,
	startedOn: Schema.DateTimeUtcFromDate,
	timeLeftMillis: Schema.Number,
});

const DEADLINE = "(started_on + expire_seconds * interval '1 second')";

export const activeJobs = Effect.fn("PgBossInspection.activeJobs")(function* (queue: { readonly name: string }, options: JobPageOptions) {
	const { next, rows } = yield* jobPage(
		{
			// Time left is measured against job_now() in the same statement, because the worker and pg-boss's expiry read that clock.
			columns: (schema) => `
				id,
				name AS queue,
				retry_count AS "retryCount",
				started_on AS "startedOn",
				${DEADLINE} AS deadline,
				(EXTRACT(EPOCH FROM ${DEADLINE} - ${schema}.job_now()) * 1000)::float8 AS "timeLeftMillis"`,
			direction: "asc",
			operation: "activeJobs",
			orderBy: "started_on",
			queue: queue.name,
			row: Row,
			state: "active",
		},
		options,
	);
	const jobs = rows.map(
		({ deadline, id, queue: name, retryCount, startedOn, timeLeftMillis }): ActiveJob => ({
			attempt: retryCount + 1,
			deadline,
			id,
			queue: name,
			startedOn,
			timeLeft: Duration.millis(timeLeftMillis),
		}),
	);
	const listed: JobPage<ActiveJob> = { jobs, next };
	return listed;
});
