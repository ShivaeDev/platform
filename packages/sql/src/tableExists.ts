import { Effect, Schema } from "effect";
import { SqlClient } from "effect/sql";
import type { Fragment } from "effect/sql/Statement";

const Found = Schema.Tuple([Schema.Struct({ found: Schema.Boolean })]);

export const tableExists = Effect.fnUntraced(function* (table: Fragment) {
	const sql = yield* SqlClient.SqlClient;
	const [{ found }] = yield* sql`select to_regclass(${sql`${table}`.compile()[0]}) is not null as found`.withoutTransform.pipe(
		Effect.flatMap(Schema.decodeUnknownEffect(Found)),
	);
	return found;
});
