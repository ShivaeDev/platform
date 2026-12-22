import { Effect, Option, Redacted, Schema } from "effect";
import * as Statement from "effect/sql/Statement";
import { keysetPage } from "@shivaedev/sql/keysetPage.ts";
import { PgBossPayloadError } from "#server/error.ts";
import { deadLetterQueueName, type JobPageOptions } from "#server/health.ts";
import { queryRows } from "#server/inspection/adapters/queryRows.ts";
import { ListingCursor, ListingPageOptions } from "#server/inspection/listingCursor.ts";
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

const Rows = Schema.Array(Row);

export const listJobs = Effect.fnUntraced(function* (listing: "deadLetteredJobs" | "failedJobs", queue: string, options: JobPageOptions) {
	const { cursor: after, limit } = yield* Schema.decodeUnknownEffect(ListingPageOptions)(options);
	const page = yield* keysetPage({
		after,
		cursorFor: (row: typeof Row.Type) => [row.cursorAt, row.id] as const,
		limit,
		orderBy: [{ column: "created_on", direction: "desc", value: (cursor) => cursor[0] }],
		read: (query) =>
			queryRows(
				listing,
				(schema) =>
					Statement.fragment([
						Statement.literal(`SELECT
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
					source_output AS "sourceOutput",
					to_json(created_on) #>> '{}' AS "cursorAt"
				FROM ${schema}.job
				WHERE name = `),
						Statement.parameter(listing === "failedJobs" ? queue : deadLetterQueueName(queue)),
						Statement.literal(listing === "failedJobs" ? " AND state = 'failed' AND " : " AND "),
						...query.seek.segments,
						Statement.literal(" ORDER BY "),
						...query.orderBy.segments,
						Statement.literal(" LIMIT "),
						Statement.parameter(query.limit),
					]),
				queue,
			).pipe(
				Effect.flatMap((rows) =>
					Schema.decodeUnknownEffect(Rows)(rows).pipe(
						Effect.mapError((error) => new PgBossPayloadError({ direction: "decode", original: Redacted.make(error), queue })),
					),
				),
			),
		tieBreaker: { column: "id", direction: "desc", value: (cursor) => cursor[1] },
	});
	const jobs = yield* Effect.forEach(
		page.rows,
		Effect.fnUntraced(function* ({ cursorAt: _, data, ...row }) {
			const output = yield* readJobFailure(queue, row.output);
			const sourceOutput = yield* readJobFailure(queue, row.sourceOutput);
			return { ...row, attempt: Option.isSome(row.startedOn) ? row.retryCount + 1 : 0, data: Redacted.make(data), output, sourceOutput };
		}),
	);
	return { jobs, next: Option.map(page.next, Schema.encodeSync(ListingCursor)) };
});
