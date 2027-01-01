import { Effect, Schema } from "effect";
import { RepositoryModels } from "@shivaedev/sql/RepositoryModels.ts";
import { readSql } from "@shivaedev/sql/readSql.ts";

const PersonColumn = Schema.Struct({ column: Schema.String, table: Schema.String });

export class TablesWithoutOwner extends Schema.TaggedError<TablesWithoutOwner>()("TablesWithoutOwner", { columns: Schema.Array(PersonColumn) }) {
	override get message() {
		const columns = this.columns.map(({ column, table }) => `${table}.${column}`).join("\n");
		return `These columns have the name that owns the rows of another table, but here nobody owns them, so a deleted account leaves its rows behind:\n${columns}\nMark the column with owner in the model and give the repository's layer to a module. When the row has to stay for others, give the column a foreign key with on delete set null.`;
	}
}

// The check of foreign keys finds a forgotten table only where the migration wrote one.
export const requireOwners = Effect.fn("TestKits.requireOwners")(function* () {
	const owned = yield* (yield* RepositoryModels).owned;
	const tables = new Set(owned.map(({ table }) => table));
	const names = new Set(owned.map(({ owner }) => owner.column));
	// A table with one row for each person may call the person id, as every other table calls its own rows.
	names.delete("id");
	const loose = yield* readSql(PersonColumn)`
		select array_to_string(parse_ident(part.attrelid::regclass::text), '.') as "table", part.attname::text as "column"
		from pg_catalog.pg_attribute part
		join pg_catalog.pg_class relation on relation.oid = part.attrelid and relation.relkind in ('r', 'p') and not relation.relispartition
		where part.attnum > 0 and not part.attisdropped and relation.oid >= 16384
			and not exists (select from pg_catalog.pg_constraint held where held.contype = 'f' and held.conrelid = relation.oid and part.attnum = any(held.conkey))
		order by 1, 2`;
	const columns = loose.filter(({ column, table }) => names.has(column) && !tables.has(table));
	if (columns.length > 0) {
		return yield* new TablesWithoutOwner({ columns });
	}
});
