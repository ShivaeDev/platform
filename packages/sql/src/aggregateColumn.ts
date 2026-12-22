import { Effect, Schema } from "effect";
import { SqlClient } from "effect/sql";

const Expression = Schema.Tuple([Schema.Tuple([Schema.Literals(["count", "min", "max"]), Schema.String])]);

export const aggregateColumn = Effect.fnUntraced(function* (fieldAt: (key: string) => Effect.Effect<Schema.Constraint, Schema.SchemaError>) {
	const sql = yield* SqlClient.SqlClient;
	return Effect.fnUntraced(function* (name: string, expression: object) {
		const [[operation, key]] = yield* Schema.decodeUnknownEffect(Expression)(Object.entries(expression));
		const field = operation === "count" && key === "*" ? undefined : yield* fieldAt(key);
		const order = sql`${sql.literal(operation)}(${field === undefined ? sql`*` : sql`${sql(key)}`})`;
		return field === undefined || operation === "count"
			? { column: sql`cast(${order} as text) as ${sql(name)}`, order, schema: Schema.NumberFromString }
			: { column: sql`${order} as ${sql(name)}`, order, schema: Schema.NullOr(field) };
	});
});
