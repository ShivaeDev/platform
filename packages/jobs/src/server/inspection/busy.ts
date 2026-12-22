import { Effect, Schema } from "effect";
import * as Statement from "effect/sql/Statement";
import { toPgBossError } from "#server/error.ts";
import { queryRows } from "#server/inspection/adapters/queryRows.ts";

const Rows = Schema.Tuple([Schema.Struct({ busy: Schema.Boolean })]);

export const busy = Effect.fn("PgBossInspection.busy")(function* (queues: readonly { readonly name: string }[]) {
	const rows = yield* queryRows("inspect", (schema) =>
		Statement.fragment([
			Statement.literal(`/* jobs inspection busy */ SELECT EXISTS (
				SELECT 1 FROM ${schema}.job WHERE name = ANY(`),
			Statement.parameter(queues.map(({ name }) => name)),
			Statement.literal(`::text[]) AND (
					(state < 'active' AND NOT blocked AND start_after <= ${schema}.job_now()) OR state = 'active'
				)
			) AS busy`),
		]),
	);
	const [row] = yield* Schema.decodeUnknownEffect(Rows)(rows).pipe(Effect.mapError((error) => toPgBossError("inspect", error)));
	return row.busy;
});
