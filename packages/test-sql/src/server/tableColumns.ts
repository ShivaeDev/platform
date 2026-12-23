import { Effect, Schema } from "effect";
import { readSql } from "@shivaedev/sql/readSql.ts";

const Column = Schema.Struct({ name: Schema.String, type: Schema.String });

export const tableColumns = Effect.fn("PostgresTest.tableColumns")(function* (table: string) {
	return yield* readSql(Column)`
		select attname as name, format_type(atttypid, atttypmod) as type
		from pg_attribute
		where attrelid = ${table}::regclass and attnum > 0 and not attisdropped
		order by attname`;
});
