import { Effect, Schema } from "effect";
import { readSql } from "@shivaedev/sql/readSql.ts";

const OwnedColumn = Schema.Struct({ column: Schema.String, table: Schema.String });

export class MissingIndexes extends Schema.TaggedError<MissingIndexes>()("MissingIndexes", { columns: Schema.Array(OwnedColumn) }) {
	override get message() {
		const lines = this.columns.map(({ column, table }) => `create index on ${table} (${column})`);
		return `No index finds the rows that belong to another row, so each list and each delete reads the whole table. Add a migration with:\n${lines.join("\n")}`;
	}
}

// Only keys that delete along: a key that is set to null, such as the person who last changed a row, is rarely searched for. The
// queue's tables are pg-boss's own, in whichever schema an app gives them.
export const requireIndexes = Effect.fn("TestKits.requireIndexes")(function* () {
	const columns = yield* readSql(OwnedColumn)`
		select fk.conrelid::regclass::text as "table", quote_ident(source_column.attname) as "column"
		from pg_catalog.pg_constraint fk
		join pg_catalog.pg_attribute source_column on source_column.attrelid = fk.conrelid and source_column.attnum = fk.conkey[1]
		where fk.contype = 'f' and fk.confdeltype = 'c' and not exists (select from pg_catalog.pg_class where relnamespace = fk.connamespace and relname = 'job_common')
			and not exists (select from pg_catalog.pg_index where indrelid = fk.conrelid and indkey[0] = any(fk.conkey))
		group by 1, 2
		order by 1, 2`;
	if (columns.length > 0) {
		return yield* new MissingIndexes({ columns });
	}
});
