import { Effect, Schema } from "effect";
import * as Statement from "effect/sql/Statement";
import { toPgBossError } from "#server/error.ts";
import type { QueueCounts } from "#server/health.ts";
import { queryRows } from "#server/inspection/adapters/queryRows.ts";

const Rows = Schema.Tuple([
	Schema.Struct({ activeCount: Schema.Number, failedCount: Schema.Number, queuedCount: Schema.Number, totalCount: Schema.Number }),
]);

export const counts = Effect.fn("PgBossInspection.counts")(function* ({ name }: { readonly name: string }) {
	const rows = yield* queryRows(
		"counts",
		(schema) =>
			Statement.fragment([
				Statement.literal(`SELECT
					count(*) FILTER (WHERE state = 'active')::int AS "activeCount",
					count(*) FILTER (WHERE state = 'failed')::int AS "failedCount",
					count(*) FILTER (WHERE state IN ('created', 'retry'))::int AS "queuedCount",
					count(*)::int AS "totalCount"
				FROM ${schema}.job WHERE name = `),
				Statement.parameter(name),
			]),
		name,
	);
	const [counted] = yield* Schema.decodeUnknownEffect(Rows)(rows).pipe(Effect.mapError((error) => toPgBossError("counts", error, name)));
	const result: QueueCounts = counted;
	return result;
});
