import { Effect, Schema } from "effect";
import { SqlClient } from "effect/sql";

type Values = Readonly<Record<string, unknown>>;

export const valuesOf = Schema.decodeUnknownEffect(Schema.Record(Schema.String, Schema.Unknown));

// A key of one column is its bare value, and a key of several is an object with a value for each.
export function keyOf([column = "", ...others]: readonly string[], row: Values): unknown {
	return others.length === 0 ? row[column] : Object.fromEntries([column, ...others].map((name) => [name, row[name]]));
}

export function keyValues([column = "", ...others]: readonly string[], key: unknown): unknown {
	return others.length === 0 ? { [column]: key } : key;
}

export const rowWithKey = Effect.map(
	SqlClient.SqlClient,
	(sql) => (idColumns: readonly string[], values: Values) =>
		sql.and(idColumns.map((column) => (values[column] === null ? sql`${sql(column)} is null` : sql`${sql(column)} = ${values[column]}`))),
);
