import { Duration, Effect, Option, Redacted, Schema } from "effect";
import * as Statement from "effect/sql/Statement";
import { keysetPage } from "@shivaedev/sql/keysetPage.ts";
import { PgBossPayloadError } from "#server/error.ts";
import type { ActiveJob, JobPage, JobPageOptions } from "#server/health.ts";
import { queryRows } from "#server/inspection/adapters/queryRows.ts";
import { ListingCursor, ListingPageOptions } from "#server/inspection/listingCursor.ts";

const Rows = Schema.Array(
	Schema.Struct({
		cursorAt: Schema.String,
		deadline: Schema.DateTimeUtcFromDate,
		id: Schema.String,
		queue: Schema.String,
		retryCount: Schema.Number,
		startedOn: Schema.DateTimeUtcFromDate,
		timeLeftMillis: Schema.Number,
	}),
);

const DEADLINE = "(started_on + expire_seconds * interval '1 second')";

export const activeJobs = Effect.fn("PgBossInspection.activeJobs")(function* (queue: { readonly name: string }, options: JobPageOptions) {
	const { cursor: after, limit } = yield* Schema.decodeUnknownEffect(ListingPageOptions)(options);
	const page = yield* keysetPage({
		after,
		cursorFor: (row: (typeof Rows.Type)[number]) => [row.cursorAt, row.id] as const,
		limit,
		orderBy: [{ column: "started_on", direction: "asc", value: (cursor) => cursor[0] }],
		read: (query) =>
			// Time left is measured against job_now() in the same statement, because the worker and pg-boss's expiry read that clock.
			queryRows(
				"activeJobs",
				(schema) =>
					Statement.fragment([
						Statement.literal(`SELECT
					id,
					name AS queue,
					retry_count AS "retryCount",
					started_on AS "startedOn",
					${DEADLINE} AS deadline,
					(EXTRACT(EPOCH FROM ${DEADLINE} - ${schema}.job_now()) * 1000)::float8 AS "timeLeftMillis",
					to_json(started_on) #>> '{}' AS "cursorAt"
				FROM ${schema}.job
				WHERE name = `),
						Statement.parameter(queue.name),
						Statement.literal(" AND state = 'active' AND "),
						...query.seek.segments,
						Statement.literal(" ORDER BY "),
						...query.orderBy.segments,
						Statement.literal(" LIMIT "),
						Statement.parameter(query.limit),
					]),
				queue.name,
			).pipe(
				Effect.flatMap((rows) =>
					Schema.decodeUnknownEffect(Rows)(rows).pipe(
						Effect.mapError((error) => new PgBossPayloadError({ direction: "decode", original: Redacted.make(error), queue: queue.name })),
					),
				),
			),
		tieBreaker: { column: "id", direction: "asc", value: (cursor) => cursor[1] },
	});
	const jobs = page.rows.map(
		({ deadline, id, queue: name, retryCount, startedOn, timeLeftMillis }): ActiveJob => ({
			attempt: retryCount + 1,
			deadline,
			id,
			queue: name,
			startedOn,
			timeLeft: Duration.millis(timeLeftMillis),
		}),
	);
	const listed: JobPage<ActiveJob> = { jobs, next: Option.map(page.next, Schema.encodeSync(ListingCursor)) };
	return listed;
});
