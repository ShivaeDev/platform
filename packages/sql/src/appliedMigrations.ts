import { Effect, Schema } from "effect";
import { SqlClient } from "effect/sql";

const Applied = Schema.Array(Schema.Struct({ id: Schema.Int, name: Schema.String }));

// The name of every migration that has run, by its number.
export const appliedMigrations = Effect.fnUntraced(function* (table: string) {
	const sql = yield* SqlClient.SqlClient;
	const rows = yield* sql`select migration_id as id, name from ${sql(table)}`.withoutTransform;
	const applied = yield* Schema.decodeUnknownEffect(Applied)(rows);
	return new Map(applied.map(({ id, name }) => [id, name]));
});
