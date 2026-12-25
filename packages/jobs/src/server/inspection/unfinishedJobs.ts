import { Effect, Schema } from "effect";
import * as Statement from "effect/sql/Statement";
import { toPgBossError } from "#server/error.ts";
import { queryRows } from "#server/inspection/adapters/queryRows.ts";

const Rows = Schema.Array(
	Schema.Struct({
		due: Schema.Boolean,
		id: Schema.String,
		output: Schema.Unknown,
		queue: Schema.String,
		retryCount: Schema.Number,
		state: Schema.Literals(["active", "created", "failed", "retry"]),
	}),
);

export const unfinishedJobs = Effect.fn("PgBossInspection.unfinishedJobs")(function* (queues: readonly { readonly name: string }[]) {
	const rows = yield* queryRows("inspect", (schema) =>
		Statement.fragment([
			Statement.literal(`/* jobs inspection unfinished */ SELECT id, name AS queue, state::text AS state, retry_count AS "retryCount", output,
				state < 'active' AND NOT blocked AND start_after <= ${schema}.job_now() AS due
			FROM ${schema}.job WHERE state NOT IN ('completed', 'cancelled') AND name = ANY(`),
			Statement.parameter(queues.map(({ name }) => name)),
			Statement.literal("::text[]) ORDER BY name, created_on, id"),
		]),
	);
	return yield* Schema.decodeUnknownEffect(Rows)(rows).pipe(Effect.mapError((error) => toPgBossError("inspect", error)));
});
