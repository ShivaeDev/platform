import { Effect, Option, Redacted, Schema } from "effect";
import { deadLetterQueueName, type JobPageOptions } from "#server/health.ts";
import { jobPage } from "#server/inspection/jobPage.ts";
import { readJobFailure } from "#server/readJobFailure.ts";

const Row = Schema.Struct({
	completedOn: Schema.OptionFromNullOr(Schema.DateTimeUtcFromDate),
	createdOn: Schema.DateTimeUtcFromDate,
	cursorAt: Schema.String,
	data: Schema.Unknown,
	id: Schema.String,
	output: Schema.Unknown,
	queue: Schema.String,
	retryCount: Schema.Number,
	retryLimit: Schema.Number,
	sourceId: Schema.OptionFromNullOr(Schema.String),
	sourceOutput: Schema.Unknown,
	startedOn: Schema.OptionFromNullOr(Schema.DateTimeUtcFromDate),
	state: Schema.Literals(["created", "retry", "active", "completed", "cancelled", "failed"]),
});

const COLUMNS = `
	id,
	name AS queue,
	state,
	retry_count AS "retryCount",
	retry_limit AS "retryLimit",
	created_on AS "createdOn",
	started_on AS "startedOn",
	completed_on AS "completedOn",
	output,
	data,
	source_id AS "sourceId",
	source_output AS "sourceOutput"`;

export const listJobs = Effect.fnUntraced(function* (operation: "deadLetteredJobs" | "failedJobs", queue: string, options: JobPageOptions) {
	const { next, rows } = yield* jobPage(
		{
			columns: () => COLUMNS,
			direction: "desc",
			operation,
			orderBy: "created_on",
			queue,
			row: Row,
			...(operation === "failedJobs" ? { state: "failed" } : { storedIn: deadLetterQueueName(queue) }),
		},
		options,
	);
	const jobs = rows.map(({ cursorAt: _, data, ...row }) => ({
		...row,
		attempt: Option.isSome(row.startedOn) ? row.retryCount + 1 : 0,
		data: Redacted.make(data),
		output: readJobFailure(row.output),
		sourceOutput: readJobFailure(row.sourceOutput),
	}));
	return { jobs, next };
});
