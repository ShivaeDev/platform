import { Effect, Schema } from "effect";
import { SqlClient } from "effect/sql";
import { oldestKept, withDeleted } from "#deletedRows.ts";
import { readSql } from "#readSql.ts";

const KeptTable = Schema.Struct({ table: Schema.String });

export const eraseDeletedRows = Effect.fn("Sql.eraseDeletedRows")(function* () {
	const sql = yield* SqlClient.SqlClient;
	// The catalog knows every such table, also one whose repository this process never builds.
	const tables = yield* readSql(KeptTable)`
		select relation.oid::regclass::text as table from pg_class relation
		join pg_attribute deleted on deleted.attrelid = relation.oid and deleted.attname = 'deleted_at'
		where relation.relkind = 'r' and right(relation.relname, ${withDeleted("").length}) = ${withDeleted("")}`;
	const oldest = yield* oldestKept;
	for (const { table } of tables) {
		yield* sql`delete from ${sql.literal(table)} where deleted_at <= ${oldest}`;
	}
});
