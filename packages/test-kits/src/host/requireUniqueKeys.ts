import { Effect, Equal, Schema } from "effect";
import { withDeleted } from "@shivaedev/sql/deletedRows.ts";
import { type RepositoryModel, RepositoryModels } from "@shivaedev/sql/RepositoryModels.ts";
import { readSql } from "@shivaedev/sql/readSql.ts";

const UniqueColumns = Schema.Struct({ columns: Schema.Array(Schema.String), nullable: Schema.Boolean, table: Schema.String });

export class TablesDisagree extends Schema.TaggedError<TablesDisagree>()("TablesDisagree", { found: Schema.Array(Schema.String) }) {
	override get message() {
		return `Repositories and their tables disagree:\n${this.found.join("\n")}`;
	}
}

function listed(columns: readonly string[]) {
	return `(${columns.join(", ")})`;
}

const WRITE_THE_KEY = "Write the primary key of the table as idColumn.";
const KEY_IS_A_SECRET = "When that key is a secret, give the table an id in a migration.";

function unprepared(table: string, indexes: readonly (typeof UniqueColumns.Type)[]) {
	const suffix = withDeleted("");
	if (indexes.some((index) => index.table === withDeleted(table))) {
		return `${table}: a migration keeps its deleted rows, but this repository deletes them for good. Add keepsDeleted: true.`;
	}
	return table.endsWith(suffix)
		? `${table}: the repository keeps deleted rows, but no migration prepared the table. Add one with keepDeleted("${table.slice(0, -suffix.length)}").`
		: `${table}: the database has no such table, or it has no primary key. Repair the name, or add the key in a migration. Read a view with readSql.`;
}

function disagreement({ names: { row, same }, table }: RepositoryModel, indexes: readonly (typeof UniqueColumns.Type)[]) {
	const own = indexes.filter((index) => index.table === table);
	if (own.length === 0) {
		return [unprepared(table, indexes)];
	}
	const has = `Unique are ${own.map(({ columns }) => listed(columns)).join(", ")}.`;
	const keys = own.filter(({ columns }) => columns.every((column) => row.includes(column)));
	if (keys.every(({ nullable }) => nullable)) {
		const repair = keys.length === 0 ? `${WRITE_THE_KEY} ${KEY_IS_A_SECRET}` : "That key may be empty: make its columns not null in a migration.";
		return [`${table}: several rows can have the same ${listed(row)}. ${has} ${repair}`];
	}
	if (same === undefined || own.some(({ columns }) => columns.length === same.length && columns.every((column) => same.includes(column)))) {
		return [];
	}
	const repair = same.every((column) => row.includes(column))
		? WRITE_THE_KEY
		: "Repair conflictColumns, or add a unique constraint on exactly these columns.";
	return [`${table}: an insert cannot meet the stored row by ${listed(same)}. ${has} ${repair}`];
}

// The owner, the version or the key that one repository knows says nothing to the other, which would change foreign rows or announce them under another key.
function describedTwice(models: readonly RepositoryModel[]) {
	return [...Map.groupBy(models, ({ table }) => table)].flatMap(([table, [first, ...others]]) =>
		others.every(({ model, names }) => model === first?.model && Equal.equals(names, first.names))
			? []
			: [
					`${table}: two repositories describe it in two ways, and the owner, version or key of one says nothing to the other. Keep the one that marks whose the rows are, import it, and read fewer columns with select.`,
				],
	);
}

// A key that the database does not keep unique changes several rows at once, and a write that meets a stored row fails at its first use.
export const requireUniqueKeys = Effect.fn("TestKits.requireUniqueKeys")(function* () {
	const indexes = yield* readSql(UniqueColumns)`
		select array_to_string(parse_ident(found.indrelid::regclass::text), '.') as "table",
			array_agg(part.attname::text order by part.attnum) as columns,
			not found.indnullsnotdistinct and bool_or(not part.attnotnull) as nullable
		from pg_catalog.pg_index found
		join pg_catalog.pg_attribute part
			on part.attrelid = found.indrelid and part.attnum = any((found.indkey::int2[])[:found.indnkeyatts - 1])
		where found.indisunique and found.indpred is null and found.indexprs is null and found.indrelid >= 16384
		group by found.indexrelid, found.indrelid, found.indnullsnotdistinct`;
	const models = yield* (yield* RepositoryModels).every;
	const found = new Set([...describedTwice(models), ...models.flatMap((model) => disagreement(model, indexes))]);
	if (found.size > 0) {
		return yield* new TablesDisagree({ found: [...found] });
	}
});
