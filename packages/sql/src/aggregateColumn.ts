import { Effect, Schema } from "effect";
import { SqlClient } from "effect/sql";

const Expression = Schema.Tuple([Schema.Tuple([Schema.Literals(["count", "min", "max"]), Schema.String])]);

export const aggregateColumn = Effect.fnUntraced(function* (fieldAt: (key: string) => Effect.Effect<Schema.Constraint, Schema.SchemaError>) {
	const sql = yield* SqlClient.SqlClient;
	return Effect.fnUntraced(function* (name: string, expression: object) {
		const [[operation, key]] = yield* Schema.decodeUnknownEffect(Expression)(Object.entries(expression));
		const field = operation === "count" && key === "*" ? undefined : yield* fieldAt(key);
		const value = sql`${sql.literal(operation)}(${field === undefined ? sql`*` : sql`${sql(key)}`})`;
		// The driver hands a bigint over as text, and a double as the number that a count is.
		return field === undefined || operation === "count"
			? { column: sql`cast(${value} as double precision) as ${sql(name)}`, schema: Schema.Number }
			: { column: sql`${value} as ${sql(name)}`, schema: Schema.NullOr(field) };
	});
});
