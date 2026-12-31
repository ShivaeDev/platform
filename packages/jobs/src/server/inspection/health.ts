import { Effect, Schema } from "effect";
import * as Statement from "effect/sql/Statement";
import { toPgBossError } from "#server/error.ts";
import type { JobsHealth } from "#server/health.ts";
import { queryRows } from "#server/inspection/adapters/queryRows.ts";

const Rows = Schema.Array(
	Schema.Struct({
		activeCount: Schema.Number,
		deadLetteredCount: Schema.Number,
		failedCount: Schema.Number,
		name: Schema.String,
		queuedCount: Schema.Number,
		readyCount: Schema.Number,
		stalled: Schema.Boolean,
	}),
);

// A worker takes a ready job within seconds. A long line of jobs keeps one waiting too, but then others run or finish meanwhile.
const UNTAKEN = "interval '15 minutes'";

// A copy in the dead-letter queue outlives its failed job, and only then does it stand for a job that nothing else counts.
export const health = Effect.fn("PgBossInspection.health")(function* (queues: readonly { readonly name: string }[]) {
	const rows = yield* queryRows("health", (schema) =>
		Statement.fragment([
			Statement.literal(`SELECT queue.name,
				count(*) FILTER (WHERE job.name = queue.name AND job.state = 'active')::int AS "activeCount",
				count(DISTINCT coalesce(job.source_id, job.id)) FILTER (WHERE job.name <> queue.name AND job.state < 'active' AND NOT EXISTS (
					SELECT 1 FROM ${schema}.job AS source
					WHERE source.name = queue.name AND source.id = job.source_id AND source.created_on = job.source_created_on
				))::int AS "deadLetteredCount",
				count(*) FILTER (WHERE job.name = queue.name AND job.state = 'failed')::int AS "failedCount",
				count(*) FILTER (WHERE job.name = queue.name AND job.state < 'active')::int AS "queuedCount",
				count(*) FILTER (
					WHERE job.name = queue.name AND job.state < 'active' AND NOT job.blocked AND job.start_after <= ${schema}.job_now()
				)::int AS "readyCount",
				CASE WHEN min(job.start_after) FILTER (WHERE job.name = queue.name AND job.state < 'active' AND NOT job.blocked)
						< ${schema}.job_now() - ${UNTAKEN}
					AND count(*) FILTER (
						WHERE job.name = queue.name AND job.state = 'active' AND job.started_on + job.expire_seconds * interval '1 second' > ${schema}.job_now()
					) = 0
				THEN NOT EXISTS (
					SELECT 1 FROM ${schema}.job AS done WHERE done.name = queue.name AND done.completed_on > ${schema}.job_now() - ${UNTAKEN}
				) ELSE false END AS "stalled"
			FROM unnest(`),
			Statement.parameter(queues.map(({ name }) => name)),
			Statement.literal(`::text[]) WITH ORDINALITY AS queue(name, position)
			LEFT JOIN ${schema}.job ON job.name IN (queue.name, queue.name || '-dlq') AND job.state NOT IN ('completed', 'cancelled')
			GROUP BY queue.position, queue.name ORDER BY queue.position`),
		]),
	);
	const jobs = yield* Schema.decodeUnknownEffect(Rows)(rows).pipe(Effect.mapError((error) => toPgBossError("health", error)));
	const report: JobsHealth = {
		activeTotal: jobs.reduce((sum, job) => sum + job.activeCount, 0),
		deadLetteredTotal: jobs.reduce((sum, job) => sum + job.deadLetteredCount, 0),
		failedTotal: jobs.reduce((sum, job) => sum + job.failedCount, 0),
		jobs,
		queuedTotal: jobs.reduce((sum, job) => sum + job.queuedCount, 0),
		readyTotal: jobs.reduce((sum, job) => sum + job.readyCount, 0),
	};
	return report;
});
