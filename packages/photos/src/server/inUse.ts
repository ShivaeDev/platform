import { Effect, Schema } from "effect";
import { SqlClient } from "effect/sql";
import { readSql } from "@shivaedev/sql/readSql.ts";

const Reference = Schema.Struct({ column: Schema.String, table: Schema.String });

// Whether a row of the app points at the photo. The app's foreign keys say it, so nobody has to count or tell when an entry goes.
export const inUse = Effect.gen(function* () {
	const sql = yield* SqlClient.SqlClient;
	const references = yield* readSql(Reference)`
		select fk.conrelid::regclass::text as "table", quote_ident(source.attname) as "column"
		from pg_catalog.pg_constraint fk
		join pg_catalog.pg_attribute source on source.attrelid = fk.conrelid and source.attnum = fk.conkey[1]
		where fk.contype = 'f' and fk.confrelid = 'photos'::regclass and cardinality(fk.conkey) = 1`;
	const uses = references.map(({ column, table }) => sql.literal(`exists (select from ${table} entry where entry.${column} = photos.id)`));
	return sql.or([sql.literal("false"), ...uses]);
});
